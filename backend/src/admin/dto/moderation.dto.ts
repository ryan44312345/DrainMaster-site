import { IsBoolean } from 'class-validator';

export class ModerateUserDto {
  @IsBoolean() disabled!: boolean;
}
