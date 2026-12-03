import { Body, Controller, Delete, ExecutionContext, Get, Injectable, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard, type AuthRequest } from '../auth/guards/auth.guard';
import { CommunityService } from './community.service';
import { CommentDto, CommentsQueryDto, FeedDto, PostDto, VoteDto } from './dto/community.dto';

@Injectable()
export class OptionalCommunityAuthGuard extends AuthGuard {
  async canActivate(context: ExecutionContext) {
    if (!context.switchToHttp().getRequest().headers.authorization) return true;
    return super.canActivate(context);
  }
}

@Controller('community')
export class CommunityController {
  constructor(private readonly community: CommunityService) {}

  @Get('posts') @UseGuards(OptionalCommunityAuthGuard)
  feed(@Query() query: FeedDto, @Req() req: AuthRequest) { return this.community.feed(query, req.userId); }

  @Get('posts/:id') @UseGuards(OptionalCommunityAuthGuard)
  detail(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) { return this.community.detail(id, req.userId); }

  @Get('posts/:id/comments') @UseGuards(OptionalCommunityAuthGuard)
  comments(@Param('id', ParseUUIDPipe) id: string, @Query() query: CommentsQueryDto, @Req() req: AuthRequest) { return this.community.comments(id, query.page, req.userId); }

  @Post('posts') @UseGuards(AuthGuard) @Throttle({ default: { limit: 6, ttl: 60000 } })
  create(@Body() dto: PostDto, @Req() req: AuthRequest) { return this.community.create(req.userId, dto); }

  @Patch('posts/:id') @UseGuards(AuthGuard)
  edit(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PostDto, @Req() req: AuthRequest) { return this.community.edit(id, req.userId, dto); }

  @Delete('posts/:id') @UseGuards(AuthGuard)
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) { return this.community.removePost(id, req.userId); }

  @Post('posts/:id/comments') @UseGuards(AuthGuard) @Throttle({ default: { limit: 20, ttl: 60000 } })
  comment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CommentDto, @Req() req: AuthRequest) { return this.community.comment(id, req.userId, dto); }

  @Delete('comments/:id') @UseGuards(AuthGuard)
  removeComment(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) { return this.community.removeComment(id, req.userId); }

  @Put('posts/:id/vote') @UseGuards(AuthGuard)
  votePost(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VoteDto, @Req() req: AuthRequest) { return this.community.votePost(id, req.userId, dto.value); }

  @Put('comments/:id/vote') @UseGuards(AuthGuard)
  voteComment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VoteDto, @Req() req: AuthRequest) { return this.community.voteComment(id, req.userId, dto.value); }
}
