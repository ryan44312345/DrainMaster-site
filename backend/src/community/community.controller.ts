import { Body, Controller, Headers, Res, Delete, ExecutionContext, Get, Injectable, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard, type AuthRequest } from '../auth/guards/auth.guard';
import { CommunityService } from './community.service';
import type { Response } from 'express';
import { CommentDto, CommentsQueryDto, FeedDto, GroupDto, JoinGroupDto, PostDto, VoteDto } from './dto/community.dto';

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

  @Post('images') @UseGuards(AuthGuard) @Throttle({ default: { limit: 10, ttl: 60000 } })
  upload(@Headers('content-type') mime: string, @Req() req: AuthRequest & { body: unknown }) { return this.community.uploadImage(req.userId, mime, req.body); }

  @Get('images/:id')
  async image(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const image = await this.community.image(id);
    res.setHeader('Content-Type', image.mime);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.send(Buffer.from(image.data));
  }

  @Get('groups') @UseGuards(AuthGuard)
  groups(@Req() req: AuthRequest) { return this.community.groups(req.userId); }

  @Post('groups') @UseGuards(AuthGuard) @Throttle({ default: { limit: 5, ttl: 60000 } })
  createGroup(@Body() dto: GroupDto, @Req() req: AuthRequest) { return this.community.createGroup(req.userId, dto); }

  @Post('groups/join') @UseGuards(AuthGuard) @Throttle({ default: { limit: 10, ttl: 60000 } })
  join(@Body() dto: JoinGroupDto, @Req() req: AuthRequest) { return this.community.joinGroup(req.userId, dto.code); }

  @Get('groups/:id') @UseGuards(AuthGuard)
  group(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) { return this.community.group(id, req.userId); }

  @Post('groups/:id/invite') @UseGuards(AuthGuard)
  resetInvite(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) { return this.community.resetInvite(id, req.userId); }

  @Delete('groups/:id/membership') @UseGuards(AuthGuard)
  leave(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) { return this.community.leaveGroup(id, req.userId); }
}
