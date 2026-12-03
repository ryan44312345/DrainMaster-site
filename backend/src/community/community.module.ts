import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { CommunityController, OptionalCommunityAuthGuard } from './community.controller';
import { CommunityService } from './community.service';

@Module({ imports: [AuthModule, PrismaModule], controllers: [CommunityController], providers: [CommunityService, OptionalCommunityAuthGuard] })
export class CommunityModule {}
