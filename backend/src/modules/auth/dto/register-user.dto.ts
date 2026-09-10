import { IsString, IsEmail, IsOptional, IsEnum } from 'class-validator';
import { PlatformEnum } from '../../../common/enums';

export class RegisterUserDto {
  @IsString()
  username: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsEnum(PlatformEnum)
  socialPlatform?: PlatformEnum;

  @IsOptional()
  @IsString()
  socialHandle?: string;
}
