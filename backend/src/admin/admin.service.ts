import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ModerateUserDto } from './dto/moderation.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}
  async report() {
    const [users, saves] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.gameProgress.count(),
    ]);
    return { users, saves };
  }
  async users() {
    return this.prisma.user.findMany({
      select: { id: true, name: true, email: true, disabled: true },
      take: 100,
      orderBy: { createdAt: 'desc' },
    });
  }
  async moderate(adminId: string, playerId: string, dto: ModerateUserDto) {
    if (playerId === adminId) throw new ForbiddenException();
    await this.prisma.user.updateMany({
      where: { id: playerId, role: 'PLAYER' },
      data: { disabled: dto.disabled, tokenVersion: { increment: 1 } },
    });
    return { message: 'Moderacao aplicada.' };
  }
}
