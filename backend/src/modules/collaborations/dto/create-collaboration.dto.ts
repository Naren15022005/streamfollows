import { IsString, IsEnum, IsOptional } from 'class-validator';
import { RoleNeededEnum } from '../../../common/enums';

export class CreateCollaborationDto {
  @IsString()
  authorId: string;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsEnum(RoleNeededEnum)
  roleNeeded: RoleNeededEnum;

  @IsString()
  category: string;

  @IsOptional()
  @IsString()
  status?: string;
}
