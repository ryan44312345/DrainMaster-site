import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CommentDto, FeedDto, PostDto } from './dto/community.dto';

const author = { id: true, name: true, avatarUrl: true } as const;
const postInclude = (userId?: string) => ({
  author: { select: author },
  votes: { where: { userId: userId || '' }, select: { value: true } },
  _count: { select: { comments: { where: { deleted: false } } } },
}) as const;
const commentInclude = (userId?: string) => ({
  author: { select: author }, votes: { where: { userId: userId || '' }, select: { value: true } },
}) as const;
type PostRow = Prisma.CommunityPostGetPayload<{ include: ReturnType<typeof postInclude> }>;
type CommentRow = Prisma.CommunityCommentGetPayload<{ include: ReturnType<typeof commentInclude> }>;
const publicPost = ({ votes, _count, ...post }: PostRow) => ({ ...post, myVote: votes[0]?.value || 0, commentCount: _count.comments });
const publicComment = ({ votes, ...comment }: CommentRow) => ({ ...comment, ...(comment.deleted ? { author: null, authorId: null, body: 'Comentário removido.' } : {}), myVote: votes[0]?.value || 0 });

@Injectable()
export class CommunityService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(query: FeedDto, userId?: string) {
    const where: Prisma.CommunityPostWhereInput = {
      ...(query.topic ? { topic: query.topic } : {}),
      ...(query.q ? { OR: [{ title: { contains: query.q } }, { body: { contains: query.q } }] } : {}),
      ...(query.sort === 'unanswered' ? { comments: { none: { deleted: false } } } : {}),
    };
    const page = query.page || 1;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.communityPost.findMany({ where, include: postInclude(userId),
        orderBy: query.sort === 'top' ? [{ score: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }] : [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 20, take: 20 }),
      this.prisma.communityPost.count({ where }),
    ]);
    return { items: items.map(publicPost), total, page, hasMore: page * 20 < total };
  }

  async detail(id: string, userId?: string) {
    const post = await this.prisma.communityPost.findUnique({ where: { id }, include: postInclude(userId) });
    if (!post) throw new NotFoundException('Discussão não encontrada.');
    return publicPost(post);
  }

  async comments(postId: string, page = 1, userId?: string) {
    if (!await this.prisma.communityPost.findUnique({ where: { id: postId }, select: { id: true } })) throw new NotFoundException('Discussão não encontrada.');
    const [items, total] = await this.prisma.$transaction([
      this.prisma.communityComment.findMany({ where: { postId }, include: commentInclude(userId), orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * 50, take: 50 }),
      this.prisma.communityComment.count({ where: { postId } }),
    ]);
    return { items: items.map(publicComment), total, page, hasMore: page * 50 < total };
  }

  async create(userId: string, dto: PostDto) {
    const post = await this.prisma.communityPost.create({ data: { ...dto, authorId: userId }, include: postInclude(userId) });
    return publicPost(post);
  }

  async edit(id: string, userId: string, dto: PostDto) {
    const post = await this.detail(id);
    if (post.authorId !== userId) throw new ForbiddenException('Somente o autor pode editar esta discussão.');
    return publicPost(await this.prisma.communityPost.update({ where: { id }, data: dto, include: postInclude(userId) }));
  }

  private async ownerOrAdmin(authorId: string, userId: string) {
    if (authorId === userId) return;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (user?.role !== 'ADMIN') throw new ForbiddenException('Você não pode remover este conteúdo.');
  }

  async removePost(id: string, userId: string) {
    const post = await this.detail(id);
    await this.ownerOrAdmin(post.authorId, userId);
    await this.prisma.communityPost.delete({ where: { id } });
    return { message: 'Discussão removida.' };
  }

  async comment(postId: string, userId: string, dto: CommentDto) {
    await this.detail(postId);
    if (dto.parentId) {
      let parentId: string | null = dto.parentId;
      let depth = 0;
      while (parentId) {
        const parent: { postId: string; parentId: string | null; deleted: boolean } | null = await this.prisma.communityComment.findUnique({ where: { id: parentId }, select: { postId: true, parentId: true, deleted: true } });
        if (!parent || parent.postId !== postId || (depth === 0 && parent.deleted)) throw new BadRequestException('A resposta deve pertencer a um comentário disponível nesta discussão.');
        if (++depth >= 8) throw new BadRequestException('Limite de respostas encadeadas atingido. Comente diretamente na discussão.');
        parentId = parent.parentId;
      }
    }
    return publicComment(await this.prisma.communityComment.create({ data: { postId, authorId: userId, body: dto.body, parentId: dto.parentId }, include: commentInclude(userId) }));
  }

  async removeComment(id: string, userId: string) {
    const comment = await this.prisma.communityComment.findUnique({ where: { id } });
    if (!comment) throw new NotFoundException('Comentário não encontrado.');
    await this.ownerOrAdmin(comment.authorId, userId);
    await this.prisma.$transaction([
      this.prisma.communityCommentVote.deleteMany({ where: { commentId: id } }),
      this.prisma.communityComment.update({ where: { id }, data: { deleted: true, body: '', score: 0 } }),
    ]);
    return { message: 'Comentário removido. As respostas foram preservadas.' };
  }

  private async serial<T>(action: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 4; attempt++) {
      try { return await this.prisma.$transaction(action, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }); }
      catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034', 'P2002'].includes(error.code) && attempt < 3) continue;
        if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2025', 'P2003'].includes(error.code)) throw new NotFoundException('O conteúdo não está mais disponível.');
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') throw new ConflictException('O voto foi atualizado em outra solicitação. Tente novamente.');
        throw error;
      }
    }
    throw new ConflictException();
  }

  votePost(postId: string, userId: string, value: number) {
    return this.serial(async tx => {
      if (!await tx.communityPost.findUnique({ where: { id: postId }, select: { id: true } })) throw new NotFoundException('Discussão não encontrada.');
      const key = { userId_postId: { userId, postId } };
      const old = await tx.communityPostVote.findUnique({ where: key });
      if (value === 0) await tx.communityPostVote.deleteMany({ where: { userId, postId } });
      else await tx.communityPostVote.upsert({ where: key, create: { userId, postId, value }, update: { value } });
      const post = await tx.communityPost.update({ where: { id: postId }, data: { score: { increment: value - (old?.value || 0) } }, select: { score: true } });
      return { score: post.score, myVote: value };
    });
  }

  voteComment(commentId: string, userId: string, value: number) {
    return this.serial(async tx => {
      const comment = await tx.communityComment.findUnique({ where: { id: commentId }, select: { deleted: true } });
      if (!comment || comment.deleted) throw new NotFoundException('Comentário não disponível.');
      const key = { userId_commentId: { userId, commentId } };
      const old = await tx.communityCommentVote.findUnique({ where: key });
      if (value === 0) await tx.communityCommentVote.deleteMany({ where: { userId, commentId } });
      else await tx.communityCommentVote.upsert({ where: key, create: { userId, commentId, value }, update: { value } });
      const updated = await tx.communityComment.update({ where: { id: commentId }, data: { score: { increment: value - (old?.value || 0) } }, select: { score: true } });
      return { score: updated.score, myVote: value };
    });
  }
}
