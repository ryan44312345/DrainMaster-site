import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import * as nodemailer from 'nodemailer';
import { parseConnectionUrl } from 'nodemailer/lib/shared';
import * as argon2 from 'argon2';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const safeUser = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  avatarUrl: true,
  bannerUrl: true,
  role: true,
} as const;
const hashOptions = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyHash!: string;
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    this.dummyHash = await argon2.hash(randomBytes(32), hashOptions);
  }

  async register(dto: RegisterDto) {
    const passwordHash = await argon2.hash(dto.password, hashOptions);
    try {
      return await this.prisma.user.create({
        data: { name: dto.name, email: dto.email, passwordHash },
        select: safeUser,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Nao foi possivel cadastrar com os dados informados.');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (user?.disabled) throw new UnauthorizedException('Conta desativada.');
    if (user?.lockedUntil && user.lockedUntil > new Date())
      throw new UnauthorizedException('Conta temporariamente bloqueada. Aguarde 15 minutos.');
    const valid = await argon2.verify(user?.passwordHash ?? this.dummyHash, dto.password);
    if (!user || !valid) {
      if (user)
        await this.prisma.$transaction(async (tx) => {
          await tx.user.updateMany({
            where: { id: user.id, lockedUntil: { lte: new Date() } },
            data: { failedLogins: 0, lockedUntil: null },
          });
          const current = await tx.user.update({
            where: { id: user.id },
            data: { failedLogins: { increment: 1 } },
          });
          if (current.failedLogins >= 5)
            await tx.user.update({
              where: { id: user.id },
              data: { lockedUntil: new Date(Date.now() + 900000) },
            });
        });
      throw new UnauthorizedException('E-mail ou senha invalidos.');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null },
    });
    return {
      access_token: await this.jwt.signAsync({ sub: user.id, ver: user.tokenVersion }),
      token_type: 'Bearer',
      expires_in: this.config.getOrThrow<number>('JWT_TTL_SECONDS'),
    };
  }

  // Renova uma sessão ainda válida; logout e troca de senha continuam invalidando pelo tokenVersion.
  async refresh(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, tokenVersion: true, disabled: true } });
    if (!user || user.disabled) throw new UnauthorizedException();
    return {
      access_token: await this.jwt.signAsync({ sub: user.id, ver: user.tokenVersion }),
      token_type: 'Bearer',
      expires_in: this.config.getOrThrow<number>('JWT_TTL_SECONDS'),
    };
  }

  async me(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: safeUser });
    if (!user) throw new UnauthorizedException();
    return user;
  }
  async logout(id: string) {
    await this.prisma.user.update({ where: { id }, data: { tokenVersion: { increment: 1 } } });
    return { message: 'Sessoes encerradas.' };
  }
  async checkPassword(id: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || !(await argon2.verify(user.passwordHash, password)))
      throw new UnauthorizedException('Senha atual incorreta.');
  }
  async changePassword(id: string, current: string, password: string) {
    await this.checkPassword(id, current);
    await this.prisma.user.update({
      where: { id },
      data: {
        passwordHash: await argon2.hash(password, hashOptions),
        tokenVersion: { increment: 1 },
        resetHash: null,
        resetExpires: null,
      },
    });
    return { message: 'Senha alterada. Entre novamente.' };
  }
  async forgot(email: string) {
    const smtp = this.config.get<string>('SMTP_URL');
    const from = this.config.get<string>('MAIL_FROM');
    if (!smtp || !from) throw new ServiceUnavailableException('Envio de e-mail nao configurado.');
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = randomBytes(32).toString('hex');
      const resetHash = createHash('sha256').update(token).digest('hex');
      await this.prisma.user.update({
        where: { id: user.id },
        data: { resetHash, resetExpires: new Date(Date.now() + 900000) },
      });
      try {
        // Set options on the transport: createTransport's second argument contains
        // message defaults and does not configure connection timeouts.
        const transport = nodemailer.createTransport({
          ...parseConnectionUrl(smtp),
          connectionTimeout: 5000,
          greetingTimeout: 5000,
          socketTimeout: 5000,
        });
        await transport.sendMail({
          from,
          to: email,
          subject: 'Redefinir senha - DrainMaster',
          text: `Redefina sua senha em ate 15 minutos: ${this.config.getOrThrow('FRONTEND_ORIGIN')}/recuperar-senha#token=${token}`,
        });
      } catch {
        await this.prisma.user.updateMany({
          where: { id: user.id, resetHash },
          data: { resetHash: null, resetExpires: null },
        });
        throw new ServiceUnavailableException('Nao foi possivel enviar o e-mail.');
      }
    }
    return { message: 'Se houver uma conta com esse e-mail, voce recebera um link temporario.' };
  }
  async reset(token: string, password: string) {
    const result = await this.prisma.user.updateMany({
      where: {
        resetHash: createHash('sha256').update(token).digest('hex'),
        resetExpires: { gt: new Date() },
      },
      data: {
        passwordHash: await argon2.hash(password, hashOptions),
        resetHash: null,
        resetExpires: null,
        failedLogins: 0,
        lockedUntil: null,
        tokenVersion: { increment: 1 },
      },
    });
    if (!result.count) throw new UnauthorizedException('Link invalido ou expirado.');
    return { message: 'Senha redefinida. Entre novamente.' };
  }
}
