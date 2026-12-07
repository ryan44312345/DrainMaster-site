import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class MessagesQueryDto {
  @IsOptional() @IsUUID() group?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) after?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) before?: number;
}
export class MessageDto {
  @IsOptional() @IsUUID() groupId?: string;
  // Texto pode ficar vazio só quando a mensagem leva imagem.
  @Transform(trim) @IsString() @MaxLength(2000) body: string = '';
  @IsOptional() @ValidateIf((_, value) => value !== null) @IsUUID() imageId?: string;
}
export const PAGE = 50;
