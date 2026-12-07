import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { OptionalCommunityAuthGuard } from '../community/community.controller';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

@Module({ imports: [AuthModule, PrismaModule], controllers: [ChatController], providers: [ChatService, OptionalCommunityAuthGuard] })
export class ChatModule {}
