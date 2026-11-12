import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';

const safeUser = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  avatarUrl: true,
  role: true,
} as const;
@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}
  async profile(id: string, data: { name: string; avatarUrl?: string }) {
    return this.prisma.user.update({ where: { id }, data, select: safeUser });
  }
  async remove(id: string, password: string) {
    await this.auth.checkPassword(id, password);
    await this.prisma.user.delete({ where: { id } });
    return { message: 'Conta excluida.' };
  }
}
