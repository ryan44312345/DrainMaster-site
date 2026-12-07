import { Body, Controller, Get, Header, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/email.dto';
import { ResetPasswordDto } from './dto/reset.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthGuard, type AuthRequest } from './guards/auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Header('Cache-Control', 'no-store')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Header('Cache-Control', 'no-store')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @Header('Cache-Control', 'no-store')
  me(@Req() request: AuthRequest) {
    return this.auth.me(request.userId);
  }
  @Post('refresh')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Header('Cache-Control', 'no-store')
  refresh(@Req() request: AuthRequest) {
    return this.auth.refresh(request.userId);
  }
  @Post('forgot-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgot(dto.email);
  }
  @Post('reset-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.reset(dto.token, dto.password);
  }
  @Post('logout')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  logout(@Req() request: AuthRequest) {
    return this.auth.logout(request.userId);
  }
  @Post('change-password')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  changePassword(@Req() request: AuthRequest, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(request.userId, dto.currentPassword, dto.password);
  }
}
