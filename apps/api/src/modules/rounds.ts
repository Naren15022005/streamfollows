import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUrl, Max, MaxLength, Min, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { PageDto } from '../common/pagination.js';
import { SupabaseService } from '../supabase.js';

class CreateRoundDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(100)
  title: string;

  @ApiProperty({ required: false }) @IsOptional() @IsInt() @Min(1) @Max(168)
  hours?: number;
}

class EntryDto {
  @ApiProperty() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500)
  url: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(280)
  note?: string;
}

@ApiTags('rounds')
@Controller()
export class RoundsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Public() @Get('communities/:id/rounds')
  list(@Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto, @CurrentUser() user?: AuthUser) {
    return unwrap(
      this.supabase.client(user?.token).from('support_rounds').select('*')
        .eq('community_id', id).order('created_at', { ascending: false }).range(...page.range),
    );
  }

  @Public() @Get('rounds/:id/entries')
  entries(@Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto, @CurrentUser() user?: AuthUser) {
    return unwrap(
      this.supabase.client(user?.token).from('round_entries')
        .select('*, author:profiles!round_entries_user_id_fkey(id, username, display_name, avatar_url)')
        .eq('round_id', id).order('created_at').range(...page.range),
    );
  }

  @ApiBearerAuth() @Post('communities/:id/rounds')
  create(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateRoundDto) {
    return unwrap(
      this.supabase.client(user.token).rpc('create_round', { p_community: id, p_title: dto.title, p_hours: dto.hours }),
    );
  }

  @ApiBearerAuth() @Post('rounds/:id/entries')
  submit(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: EntryDto) {
    return unwrap(
      this.supabase.client(user.token).rpc('submit_entry', { p_round: id, p_url: dto.url, p_note: dto.note }),
    );
  }

  @ApiBearerAuth() @Put('entries/:id/support') @HttpCode(204)
  async support(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('set_support', { p_entry: id, p_supported: true }));
  }

  @ApiBearerAuth() @Delete('entries/:id/support') @HttpCode(204)
  async unsupport(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('set_support', { p_entry: id, p_supported: false }));
  }
}

@Module({ controllers: [RoundsController] })
export class RoundsModule {}
