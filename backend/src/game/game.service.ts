import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SaveProgressDto } from './dto/save-progress.dto';

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

  async progress(userId: string) {
    return (await this.prisma.gameProgress.findUnique({ where: { userId } })) ?? { state: null };
  }

  save(userId: string, dto: SaveProgressDto) {
    return this.prisma.gameProgress.upsert({
      where: { userId },
      create: { userId, state: dto.state },
      update: { state: dto.state },
    });
  }
}
