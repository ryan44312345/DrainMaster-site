import { IsObject } from 'class-validator';
import { Prisma } from '../../generated/prisma/client';

export class SaveProgressDto {
  @IsObject() state!: Prisma.InputJsonObject;
}
