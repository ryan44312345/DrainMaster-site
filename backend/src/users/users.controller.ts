import { Body, Controller, Delete, Patch, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthRequest } from '../auth/guards/auth.guard';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch('me')
  updateProfile(@Req() request: AuthRequest, @Body() dto: UpdateProfileDto) {
    return this.users.profile(request.userId, dto);
  }

  @Delete('me')
  remove(@Req() request: AuthRequest, @Body() dto: DeleteAccountDto) {
    return this.users.remove(request.userId, dto.password);
  }
}
