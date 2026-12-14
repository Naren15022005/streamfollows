import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { PageDto } from '../common/pagination.js';
import { SupabaseService } from '../supabase.js';

class CreateCommunityDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(60)
  name: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(500)
  description?: string;

  @ApiProperty({ required: false }) @IsOptional() @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/) @MinLength(3) @MaxLength(40)
  slug?: string;

  @ApiProperty({ required: false, enum: ['public', 'private'] }) @IsOptional() @IsIn(['public', 'private'])
  visibility?: 'public' | 'private';
}

class UpdateCommunityDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(500)
  description?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(4000)
  rules?: string;
}

class RoleDto {
  @ApiProperty({ enum: ['mod', 'member'] }) @IsIn(['mod', 'member'])
  role: 'mod' | 'member';
}

class BanDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(500)
  reason?: string;
}

@ApiTags('communities')
@Controller()
export class CommunitiesController {
  constructor(private readonly supabase: SupabaseService) {}

  @Public() @Get('communities')
  list(@Query() page: PageDto, @CurrentUser() user?: AuthUser) {
    return unwrap(
      this.supabase.client(user?.token).from('communities').select('*')
        .order('member_count', { ascending: false }).order('created_at').range(...page.range),
    );
  }

  @Public() @Get('communities/:slug')
  find(@Param('slug') slug: string, @CurrentUser() user?: AuthUser) {
    return unwrap(this.supabase.client(user?.token).from('communities').select('*').eq('slug', slug).single());
  }

  @Public() @Get('communities/:id/members')
  members(@Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto, @CurrentUser() user?: AuthUser) {
    return unwrap(
      this.supabase.client(user?.token).from('memberships')
        .select('role, joined_at, profile:profiles!memberships_user_id_fkey(id, username, display_name, avatar_url)')
        .eq('community_id', id).order('joined_at').range(...page.range),
    );
  }

  @ApiBearerAuth() @Post('communities')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCommunityDto) {
    return unwrap(
      this.supabase.client(user.token).rpc('create_community', {
        p_name: dto.name,
        p_description: dto.description,
        p_slug: dto.slug,
        p_visibility: dto.visibility,
      }),
    );
  }

  @ApiBearerAuth() @Patch('communities/:id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCommunityDto) {
    return unwrap(
      this.supabase.client(user.token)
        .rpc('update_community', { p_community: id, p_description: dto.description, p_rules: dto.rules }),
    );
  }

  @ApiBearerAuth() @Post('communities/:id/membership') @HttpCode(204)
  async join(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('join_community', { p_community: id }));
  }

  @ApiBearerAuth() @Delete('communities/:id/membership') @HttpCode(204)
  async leave(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('leave_community', { p_community: id }));
  }

  @ApiBearerAuth() @Post('communities/:id/invites')
  async invite(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const code = await unwrap<string>(this.supabase.client(user.token).rpc('create_invite', { p_community: id }));
    return { code };
  }

  @ApiBearerAuth() @Post('invites/:code/accept') @HttpCode(200)
  async accept(@CurrentUser() user: AuthUser, @Param('code') code: string) {
    const communityId = await unwrap<string>(
      this.supabase.client(user.token).rpc('join_with_invite', { p_code: code }),
    );
    return { communityId };
  }

  @ApiBearerAuth() @Put('communities/:id/members/:userId/role') @HttpCode(204)
  async role(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() { role }: RoleDto,
  ) {
    await unwrap(
      this.supabase.client(user.token).rpc('set_member_role', { p_community: id, p_user: userId, p_role: role }),
    );
  }

  @ApiBearerAuth() @Post('communities/:id/bans/:userId') @HttpCode(204)
  async ban(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() { reason }: BanDto,
  ) {
    await unwrap(
      this.supabase.client(user.token).rpc('ban_member', { p_community: id, p_user: userId, p_reason: reason }),
    );
  }
}

@Module({ controllers: [CommunitiesController] })
export class CommunitiesModule {}
