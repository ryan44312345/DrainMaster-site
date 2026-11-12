import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthRequest } from './auth.guard';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const user = await this.prisma.user.findUnique({ where: { id: request.userId } });
    if (!user || user.disabled || user.role !== 'ADMIN') throw new ForbiddenException();
    return true;
  }
}
