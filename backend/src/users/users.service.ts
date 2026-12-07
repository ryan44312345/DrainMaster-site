import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { Prisma } from '../generated/prisma/client';

const safeUser = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  avatarUrl: true,
  bannerUrl: true,
  role: true,
} as const;
@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}
  async profile(id: string, data: { name: string; avatarUrl?: string; bannerUrl?: string }) {
    return this.prisma.user.update({ where: { id }, data, select: safeUser });
  }
  async remove(id: string, password: string) {
    await this.auth.checkPassword(id, password);
    await this.prisma.$transaction(async tx => {
      // Cascading vote deletion must also remove its contribution to cached scores.
      const [posts, comments] = await Promise.all([
        tx.communityPostVote.findMany({ where: { userId: id } }),
        tx.communityCommentVote.findMany({ where: { userId: id } }),
      ]);
      for (const vote of posts) await tx.communityPost.updateMany({ where: { id: vote.postId }, data: { score: { decrement: vote.value } } });
      for (const vote of comments) await tx.communityComment.updateMany({ where: { id: vote.commentId }, data: { score: { decrement: vote.value } } });
      await tx.user.delete({ where: { id } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return { message: 'Conta excluida.' };
  }
}
