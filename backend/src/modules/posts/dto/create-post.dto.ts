import {
  IsString,
  IsEnum,
  IsOptional,
  IsNumber,
  Min,
  Max,
  IsBoolean,
  IsArray,
} from 'class-validator';
import { PlatformEnum, PostTypeEnum, CampaignTypeEnum, RoleNeededEnum, ActionTypeEnum } from '../../../common/enums';

export class CreatePostDto {
  @IsString()
  authorId: string;

  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsString()
  documentName?: string;

  @IsOptional()
  @IsString()
  documentUrl?: string;

  @IsOptional()
  @IsBoolean()
  isLive?: boolean;

  @IsOptional()
  @IsString()
  liveUrl?: string;

  @IsOptional()
  poll?: { question: string; options: { label: string; votes: number; voters: string[] }[] };

  @IsOptional()
  @IsArray()
  media?: { type: 'EMOJI' | 'STICKER' | 'GIF'; url?: string; emoji?: string }[];

  @IsEnum(PlatformEnum)
  platform: PlatformEnum;

  @IsEnum(PostTypeEnum)
  postType: PostTypeEnum;

  @IsOptional()
  @IsEnum(CampaignTypeEnum)
  campaignType?: CampaignTypeEnum;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsEnum(RoleNeededEnum)
  roleNeeded?: RoleNeededEnum;

  @IsOptional()
  @IsArray()
  requestedActions?: ActionTypeEnum[];

  @IsOptional()
  @IsString()
  targetLink?: string;
}
