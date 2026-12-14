import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUrl, Matches, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { SupabaseService } from '../supabase.js';

export const PLATFORMS = ['facebook', 'instagram', 'tiktok', 'youtube', 'spotify', 'kick', 'twitch'] as const;

class UpdateProfileDto {
  @ApiProperty({ required: false }) @IsOptional() @Matches(/^[A-Za-z0-9_]{3,24}$/)
  username?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(60)
  displayName?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(300)
  bio?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500)
  avatarUrl?: string;
}

class LinkAccountDto {
  @ApiProperty({ enum: PLATFORMS }) @IsIn(PLATFORMS)
  platform: string;

  @ApiProperty() @IsString() @MinLength(1) @MaxLength(80)
  handle: string;

  @ApiProperty() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500)
  url: string;
}

@ApiTags('profiles')
@Controller()
export class ProfilesController {
  constructor(private readonly supabase: SupabaseService) {}

  @Public() @Get('profiles/:username')
  find(@Param('username') username: string) {
    return unwrap(
      this.supabase.client()
        .from('profiles')
        .select('id, username, display_name, bio, avatar_url, created_at, linked_accounts(platform, handle, url, verified)')
        .eq('username', username)
        .single(),
    );
  }

  @ApiBearerAuth() @Patch('me/profile')
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    const changes = {
      username: dto.username,
      display_name: dto.displayName,
      bio: dto.bio,
      avatar_url: dto.avatarUrl,
    };
    return unwrap(this.supabase.client(user.token).from('profiles').update(changes).eq('id', user.id).select().single());
  }

  @ApiBearerAuth() @Post('me/accounts')
  link(@CurrentUser() user: AuthUser, @Body() { platform, handle, url }: LinkAccountDto) {
    return unwrap(
      this.supabase.client(user.token).from('linked_accounts').insert({ platform, handle, url }).select().single(),
    );
  }

  @ApiBearerAuth() @Delete('me/accounts/:id') @HttpCode(204)
  async unlink(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).from('linked_accounts').delete().eq('id', id));
  }
}

@Module({ controllers: [ProfilesController] })
export class ProfilesModule {}
