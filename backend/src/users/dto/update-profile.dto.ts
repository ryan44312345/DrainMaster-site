import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength, IsOptional, IsUrl, ValidateIf } from 'class-validator';

// Imagens enviadas pelo próprio site ficam em /api/community/images/<id>.
const UPLOADED = /^\/api\/community\/images\/[0-9a-f-]{36}$/i;

export class UpdateProfileDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;
  @IsOptional()
  @ValidateIf(o => !UPLOADED.test(String(o.avatarUrl)))
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  avatarUrl?: string;
  @IsOptional()
  @ValidateIf(o => !UPLOADED.test(String(o.bannerUrl)))
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  bannerUrl?: string;
}
