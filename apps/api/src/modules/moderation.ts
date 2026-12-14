import { Body, Controller, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { PageDto } from '../common/pagination.js';
import { SupabaseService } from '../supabase.js';

class ReportDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(500)
  reason: string;

  @ApiProperty({ required: false }) @IsOptional() @IsUUID()
  postId?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsUUID()
  commentId?: string;
}

@ApiTags('moderation')
@ApiBearerAuth()
@Controller()
export class ModerationController {
  constructor(private readonly supabase: SupabaseService) {}

  @Post('reports') @HttpCode(204)
  async report(@CurrentUser() user: AuthUser, @Body() dto: ReportDto) {
    await unwrap(
      this.supabase.client(user.token)
        .rpc('report_content', { p_reason: dto.reason, p_post: dto.postId, p_comment: dto.commentId }),
    );
  }

  // RLS solo devuelve filas a dueños y moderadores
  @Get('communities/:id/reports')
  reports(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto) {
    return unwrap(
      this.supabase.client(user.token).from('reports').select('*')
        .eq('community_id', id).order('created_at', { ascending: false }).range(...page.range),
    );
  }

  @Post('reports/:id/resolve') @HttpCode(204)
  async resolve(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('resolve_report', { p_report: id }));
  }

  @Get('communities/:id/mod-actions')
  actions(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto) {
    return unwrap(
      this.supabase.client(user.token).from('mod_actions').select('*')
        .eq('community_id', id).order('created_at', { ascending: false }).range(...page.range),
    );
  }
}

@Module({ controllers: [ModerationController] })
export class ModerationModule {}
