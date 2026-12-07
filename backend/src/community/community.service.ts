import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CommentDto, FeedDto, GroupDto, PostDto } from './dto/community.dto';

const IMAGE_TYPES: Record<string, (b: Buffer) => boolean> = {
  'image/png': b => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/webp': b => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  'image/gif': b => ['GIF87a', 'GIF89a'].includes(b.toString('ascii', 0, 6)),
};
export const IMAGE_MAX_BYTES = 3 * 1024 * 1024;
const inviteCode = () => randomBytes(18).toString('base64url');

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
const publicPost = ({ votes, _count, ...post }: PostRow) => ({ ...post, imageUrl: post.imageId ? `/api/community/images/${post.imageId}` : null, myVote: votes[0]?.value || 0, commentCount: _count.comments });
const publicComment = ({ votes, ...comment }: CommentRow) => ({ ...comment, ...(comment.deleted ? { author: null, authorId: null, body: 'Comentário removido.' } : {}), myVote: votes[0]?.value || 0 });

@Injectable()
export class CommunityService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(query: FeedDto, userId?: string) {
    if (query.group) await this.member(query.group, userId);
    const where: Prisma.CommunityPostWhereInput = {
      groupId: query.group || null,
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
    if (!post || (post.groupId && !await this.isMember(post.groupId, userId))) throw new NotFoundException('Discussão não encontrada.');
    return publicPost(post);
  }

  async comments(postId: string, page = 1, userId?: string) {
    await this.detail(postId, userId);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.communityComment.findMany({ where: { postId }, include: commentInclude(userId), orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * 50, take: 50 }),
      this.prisma.communityComment.count({ where: { postId } }),
    ]);
    return { items: items.map(publicComment), total, page, hasMore: page * 50 < total };
  }

  private async ownImage(imageId: string | null | undefined, userId: string) {
    if (!imageId) return;
    const image = await this.prisma.communityImage.findUnique({ where: { id: imageId }, select: { uploaderId: true } });
    if (image?.uploaderId !== userId) throw new BadRequestException('Envie a imagem novamente.');
  }

  async create(userId: string, dto: PostDto) {
    if (dto.groupId) await this.member(dto.groupId, userId);
    await this.ownImage(dto.imageId, userId);
    const post = await this.prisma.communityPost.create({ data: { topic: dto.topic, title: dto.title, body: dto.body, imageId: dto.imageId || null, groupId: dto.groupId || null, authorId: userId }, include: postInclude(userId) });
    return publicPost(post);
  }

  async edit(id: string, userId: string, dto: PostDto) {
    const post = await this.detail(id, userId);
    if (post.authorId !== userId) throw new ForbiddenException('Somente o autor pode editar esta discussão.');
    await this.ownImage(dto.imageId, userId);
    const data = { topic: dto.topic, title: dto.title, body: dto.body, ...(dto.imageId !== undefined ? { imageId: dto.imageId } : {}) };
    return publicPost(await this.prisma.communityPost.update({ where: { id }, data, include: postInclude(userId) }));
  }

  private async ownerOrAdmin(authorId: string, userId: string) {
    if (authorId === userId) return;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (user?.role !== 'ADMIN') throw new ForbiddenException('Você não pode remover este conteúdo.');
  }

  async removePost(id: string, userId: string) {
    const post = await this.detail(id, userId);
    await this.ownerOrAdmin(post.authorId, userId);
    await this.prisma.communityPost.delete({ where: { id } });
    return { message: 'Discussão removida.' };
  }

  async comment(postId: string, userId: string, dto: CommentDto) {
    await this.detail(postId, userId);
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
    await this.detail(comment.postId, userId);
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

  async votePost(postId: string, userId: string, value: number) {
    await this.detail(postId, userId);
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

  async voteComment(commentId: string, userId: string, value: number) {
    const target = await this.prisma.communityComment.findUnique({ where: { id: commentId }, select: { postId: true } });
    if (!target) throw new NotFoundException('Comentário não disponível.');
    await this.detail(target.postId, userId);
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

  // ---- Imagens ----
  async uploadImage(userId: string, mime: string | undefined, data: unknown) {
    if (!Buffer.isBuffer(data) || !data.length) throw new BadRequestException('Envie uma imagem PNG, JPEG, WebP ou GIF.');
    if (data.length > IMAGE_MAX_BYTES) throw new BadRequestException('A imagem deve ter até 3 MB.');
    const type = (mime || '').split(';')[0].trim().toLowerCase();
    if (!IMAGE_TYPES[type]?.(data)) throw new BadRequestException('Envie uma imagem PNG, JPEG, WebP ou GIF.');
    const image = await this.prisma.communityImage.create({ data: { uploaderId: userId, mime: type, data: new Uint8Array(data) }, select: { id: true } });
    return { id: image.id, url: `/api/community/images/${image.id}` };
  }

  async image(id: string) {
    const image = await this.prisma.communityImage.findUnique({ where: { id }, select: { mime: true, data: true } });
    if (!image) throw new NotFoundException('Imagem não encontrada.');
    return image;
  }

  // ---- Grupos privados ----
  private async isMember(groupId: string, userId?: string) {
    if (!userId) return false;
    return Boolean(await this.prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId, userId } }, select: { userId: true } }));
  }

  private async member(groupId: string, userId?: string) {
    if (!await this.isMember(groupId, userId)) throw new NotFoundException('Grupo não encontrado ou você não participa dele.');
  }

  async groups(userId: string) {
    const groups = await this.prisma.communityGroup.findMany({
      where: { members: { some: { userId } } }, orderBy: { createdAt: 'desc' },
      include: { _count: { select: { members: true, messages: { where: { deleted: false } } } } },
    });
    return groups.map(({ _count, inviteCode: _code, ...group }) => ({ ...group, memberCount: _count.members, messageCount: _count.messages }));
  }

  async group(id: string, userId: string) {
    await this.member(id, userId);
    const group = await this.prisma.communityGroup.findUniqueOrThrow({ where: { id }, include: {
      members: { orderBy: { joinedAt: 'asc' }, select: { joinedAt: true, user: { select: author } } },
    } });
    return { ...group, members: group.members.map(({ user, joinedAt }) => ({ ...user, joinedAt })) };
  }

  async createGroup(userId: string, dto: GroupDto) {
    if (await this.prisma.communityGroup.count({ where: { ownerId: userId } }) >= 10) throw new BadRequestException('Você pode criar até 10 grupos.');
    const group = await this.prisma.communityGroup.create({ data: {
      name: dto.name, description: dto.description || '', ownerId: userId, inviteCode: inviteCode(),
      members: { create: { userId } },
    }, select: { id: true } });
    return this.group(group.id, userId);
  }

  async joinGroup(userId: string, code: string) {
    const group = await this.prisma.communityGroup.findUnique({ where: { inviteCode: code }, select: { id: true, _count: { select: { members: true } } } });
    if (!group) throw new NotFoundException('Convite inválido ou substituído.');
    if (!await this.isMember(group.id, userId)) {
      if (group._count.members >= 50) throw new BadRequestException('Este grupo já tem 50 participantes.');
      await this.prisma.communityGroupMember.create({ data: { groupId: group.id, userId } });
    }
    return this.group(group.id, userId);
  }

  async resetInvite(id: string, userId: string) {
    const group = await this.prisma.communityGroup.findUnique({ where: { id }, select: { ownerId: true } });
    if (!group || group.ownerId !== userId) throw new ForbiddenException('Somente quem criou o grupo pode trocar o convite.');
    await this.prisma.communityGroup.update({ where: { id }, data: { inviteCode: inviteCode() } });
    return this.group(id, userId);
  }

  async leaveGroup(id: string, userId: string) {
    await this.member(id, userId);
    const group = await this.prisma.communityGroup.findUniqueOrThrow({ where: { id }, select: { ownerId: true } });
    if (group.ownerId === userId) {
      await this.prisma.communityGroup.delete({ where: { id } });
      return { message: 'Grupo apagado.' };
    }
    await this.prisma.communityGroupMember.delete({ where: { groupId_userId: { groupId: id, userId } } });
    return { message: 'Você saiu do grupo.' };
  }
}
