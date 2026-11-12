import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthRequest } from '../auth/guards/auth.guard';
import { GameService } from './game.service';
import { SaveProgressDto } from './dto/save-progress.dto';

@Controller('game')
@UseGuards(AuthGuard)
export class GameController {
  constructor(private readonly game: GameService) {}

  @Get('progress')
  progress(@Req() request: AuthRequest) {
    return this.game.progress(request.userId);
  }

  @Put('progress')
  save(@Req() request: AuthRequest, @Body() dto: SaveProgressDto) {
    return this.game.save(request.userId, dto);
  }
}
