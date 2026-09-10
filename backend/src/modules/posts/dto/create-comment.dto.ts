import { IsString, IsOptional, IsEnum } from 'class-validator';

export class CreateCommentDto {
  @IsString()
  authorId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  gifUrl?: string;

  @IsOptional()
  @IsEnum(['GIF', 'STICKER'])
  mediaType?: 'GIF' | 'STICKER';

  @IsOptional()
  @IsString()
  emoji?: string;
}
