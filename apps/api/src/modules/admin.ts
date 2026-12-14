import { Body, Controller, Get, HttpCode, Module, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { AuthUser, CurrentUser } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { PageDto } from '../common/pagination.js';
import { SupabaseService } from '../supabase.js';

class SearchDto extends PageDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(100)
  search?: string;
}

class ReportsDto extends PageDto {
  @ApiProperty({ required: false, default: true }) @IsOptional() @Transform(({ value }) => value !== 'false')
  @IsBoolean()
  openOnly = true;
}

class SuspendDto {
  @ApiProperty() @IsBoolean()
  suspended: boolean;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(500)
  reason?: string;
}

// El permiso lo comprueba la base: cada función exige ser administrador
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly supabase: SupabaseService) {}

  private rpc(user: AuthUser, fn: string, args?: Record<string, unknown>) {
    return unwrap(this.supabase.client(user.token).rpc(fn, args));
  }

  @Get('overview')
  overview(@CurrentUser() user: AuthUser) {
    return this.rpc(user, 'admin_overview');
  }

  @Get('users')
  users(@CurrentUser() user: AuthUser, @Query() q: SearchDto) {
    return this.rpc(user, 'admin_users', { p_search: q.search, p_limit: q.limit, p_offset: q.offset });
  }

  @Get('communities')
  communities(@CurrentUser() user: AuthUser, @Query() q: SearchDto) {
    return this.rpc(user, 'admin_communities', { p_search: q.search, p_limit: q.limit, p_offset: q.offset });
  }

  @Get('reports')
  reports(@CurrentUser() user: AuthUser, @Query() q: ReportsDto) {
    return this.rpc(user, 'admin_reports', { p_open_only: q.openOnly, p_limit: q.limit, p_offset: q.offset });
  }

  @Get('activity')
  activity(@CurrentUser() user: AuthUser, @Query() q: PageDto) {
    return this.rpc(user, 'admin_activity', { p_limit: q.limit });
  }

  @Put('users/:id/suspension') @HttpCode(204)
  async suspend(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SuspendDto) {
    await this.rpc(user, 'admin_suspend_user', { p_user: id, p_suspended: dto.suspended, p_reason: dto.reason });
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
