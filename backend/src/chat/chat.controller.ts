import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard, type AuthRequest } from '../auth/guards/auth.guard';
import { OptionalCommunityAuthGuard } from '../community/community.controller';
import { MessageDto, MessagesQueryDto } from './chat.dto';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  // A sala aberta pode ser lida sem conta; grupos exigem participação.
  @Get('messages') @UseGuards(OptionalCommunityAuthGuard) @Throttle({ default: { limit: 120, ttl: 60000 } })
  list(@Query() query: MessagesQueryDto, @Req() req: AuthRequest) { return this.chat.list(query, req.userId); }

  @Post('messages') @UseGuards(AuthGuard) @Throttle({ default: { limit: 30, ttl: 60000 } })
  send(@Body() dto: MessageDto, @Req() req: AuthRequest) { return this.chat.send(req.userId, dto); }

  @Delete('messages/:seq') @UseGuards(AuthGuard)
  remove(@Param('seq', ParseIntPipe) seq: number, @Req() req: AuthRequest) { return this.chat.remove(seq, req.userId); }
}
