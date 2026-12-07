import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MessageDto, MessagesQueryDto, PAGE } from './chat.dto';

const include = { author: { select: { id: true, name: true, avatarUrl: true } } } as const;
type Row = Prisma.ChatMessageGetPayload<{ include: typeof include }>;
const publicMessage = (m: Row) => m.deleted
  ? { seq: m.seq, groupId: m.groupId, authorId: m.authorId, author: m.author, body: '', imageUrl: null, deleted: true, createdAt: m.createdAt }
  : { seq: m.seq, groupId: m.groupId, authorId: m.authorId, author: m.author, body: m.body, imageUrl: m.imageId ? `/api/community/images/${m.imageId}` : null, deleted: false, createdAt: m.createdAt };

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  private async canRead(groupId: string | undefined | null, userId?: string) {
    if (!groupId) return;
    const member = userId && await this.prisma.communityGroupMember.findUnique({ where: { groupId_userId: { groupId, userId } }, select: { userId: true } });
    if (!member) throw new NotFoundException('Grupo não encontrado ou você não participa dele.');
  }

  // after: novidades desde a última mensagem vista; before: histórico anterior; nenhum: últimas mensagens.
  async list(query: MessagesQueryDto, userId?: string) {
    await this.canRead(query.group, userId);
    const groupId = query.group || null;
    if (query.after !== undefined) {
      const items = await this.prisma.chatMessage.findMany({ where: { groupId, seq: { gt: query.after } }, include, orderBy: { seq: 'asc' }, take: 200 });
      return { items: items.map(publicMessage), hasOlder: false };
    }
    const items = await this.prisma.chatMessage.findMany({ where: { groupId, ...(query.before ? { seq: { lt: query.before } } : {}) }, include, orderBy: { seq: 'desc' }, take: PAGE + 1 });
    return { items: items.slice(0, PAGE).reverse().map(publicMessage), hasOlder: items.length > PAGE };
  }

  async send(userId: string, dto: MessageDto) {
    await this.canRead(dto.groupId, userId);
    if (!dto.body && !dto.imageId) throw new BadRequestException('Escreva uma mensagem ou envie uma imagem.');
    if (dto.imageId) {
      const image = await this.prisma.communityImage.findUnique({ where: { id: dto.imageId }, select: { uploaderId: true } });
      if (image?.uploaderId !== userId) throw new BadRequestException('Envie a imagem novamente.');
    }
    const message = await this.prisma.chatMessage.create({ data: { groupId: dto.groupId || null, authorId: userId, body: dto.body, imageId: dto.imageId || null }, include });
    return publicMessage(message);
  }

  async remove(seq: number, userId: string) {
    const message = await this.prisma.chatMessage.findUnique({ where: { seq } });
    if (!message || message.deleted) throw new NotFoundException('Mensagem não encontrada.');
    await this.canRead(message.groupId, userId);
    if (message.authorId !== userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
      if (user?.role !== 'ADMIN') throw new ForbiddenException('Você só pode apagar suas mensagens.');
    }
    return publicMessage(await this.prisma.chatMessage.update({ where: { seq }, data: { deleted: true, body: '', imageId: null }, include }));
  }
}
