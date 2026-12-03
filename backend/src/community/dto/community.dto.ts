import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

export const TOPICS = ['game', 'strategy', 'city', 'ideas'] as const;
const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class PostDto {
  @IsIn(TOPICS) topic!: string;
  @Transform(trim) @IsString() @MinLength(6) @MaxLength(160) title!: string;
  @Transform(trim) @IsString() @MinLength(10) @MaxLength(4000) body!: string;
}
export class CommentDto {
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(2000) body!: string;
  @IsOptional() @IsUUID() parentId?: string;
}
export class VoteDto {
  @IsInt() @IsIn([-1, 0, 1]) value!: number;
}
export class FeedDto {
  @IsOptional() @IsIn(TOPICS) topic?: string;
  @IsOptional() @IsIn(['recent', 'top', 'unanswered']) sort: string = 'recent';
  @IsOptional() @Transform(trim) @IsString() @MaxLength(120) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page: number = 1;
}
export class CommentsQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page: number = 1;
}
