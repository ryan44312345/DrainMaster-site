import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthRequest } from '../auth/guards/auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { AdminService } from './admin.service';
import { ModerateUserDto } from './dto/moderation.dto';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('report')
  report() {
    return this.admin.report();
  }

  @Get('users')
  users() {
    return this.admin.users();
  }

  @Put('users/:id')
  moderate(
    @Req() request: AuthRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateUserDto,
  ) {
    return this.admin.moderate(request.userId, id, dto);
  }
}
