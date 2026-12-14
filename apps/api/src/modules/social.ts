import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseIntPipe, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min, MinLength,
} from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { PageDto } from '../common/pagination.js';
import { SupabaseService } from '../supabase.js';

const PLATFORMS = ['pc', 'playstation', 'xbox', 'switch', 'mobile'];
const PLAY_TIMES = ['morning', 'afternoon', 'night', 'weekend'];
const AUTHOR = 'author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url)';

class FeedDto {
  @IsOptional() @IsIn(['for_you', 'following', 'communities'])
  tab = 'for_you';

  @IsOptional() @IsISO8601()
  before?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 20;
}

class GamerProfileDto {
  @ApiProperty() @IsString() @MaxLength(40)
  region: string;

  @ApiProperty() @IsArray() @ArrayMaxSize(5) @IsString({ each: true })
  languages: string[];

  @ApiProperty({ enum: PLAY_TIMES, isArray: true }) @IsArray() @IsIn(PLAY_TIMES, { each: true })
  playTimes: string[];

  @ApiProperty() @IsBoolean()
  looking: boolean;
}

class UserGameDto {
  @ApiProperty() @IsInt()
  gameId: number;

  @ApiProperty({ enum: PLATFORMS }) @IsIn(PLATFORMS)
  platform: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(40)
  rank?: string;
}

class LfgDto {
  @ApiProperty() @IsInt()
  gameId: number;

  @ApiProperty({ enum: PLATFORMS }) @IsIn(PLATFORMS)
  platform: string;

  @ApiProperty() @IsString() @MinLength(3) @MaxLength(100)
  title: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(1000)
  details?: string;

  @ApiProperty() @IsInt() @Min(1) @Max(20)
  slots: number;

  @ApiProperty({ required: false }) @IsOptional() @IsInt() @Min(1) @Max(168)
  hours?: number;
}

class TextDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(2000)
  body: string;
}

class JoinDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(280)
  message?: string;
}

class AnswerDto {
  @ApiProperty() @IsBoolean()
  accept: boolean;
}

@ApiTags('social')
@ApiBearerAuth()
@Controller()
export class SocialController {
  constructor(private readonly supabase: SupabaseService) {}

  private db(user?: AuthUser) {
    return this.supabase.client(user?.token);
  }

  @Public() @Get('feed')
  feed(@Query() q: FeedDto, @CurrentUser() user?: AuthUser) {
    return unwrap(
      this.db(user).rpc('get_feed', { p_tab: q.tab, p_before: q.before, p_limit: q.limit }).select(`*, ${AUTHOR}`),
    );
  }

  @Post('users/:id/follow') @HttpCode(200)
  async follow(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return { following: await unwrap<boolean>(this.db(user).rpc('toggle_follow', { p_user: id })) };
  }

  @Get('notifications')
  notifications(@CurrentUser() user: AuthUser, @Query() page: PageDto) {
    return unwrap(
      this.db(user).from('notifications')
        .select('*, actor:profiles!notifications_actor_id_fkey(id, username, display_name, avatar_url)')
        .order('created_at', { ascending: false }).range(...page.range),
    );
  }

  @Post('notifications/read') @HttpCode(204)
  async read(@CurrentUser() user: AuthUser) {
    await unwrap(this.db(user).rpc('mark_notifications_read'));
  }

  @Public() @Get('games')
  games() {
    return unwrap(this.db().from('games').select('*').order('name'));
  }

  @Put('me/gamer-profile')
  saveProfile(@CurrentUser() user: AuthUser, @Body() dto: GamerProfileDto) {
    return unwrap(
      this.db(user).rpc('save_gamer_profile', {
        p_region: dto.region,
        p_languages: dto.languages,
        p_play_times: dto.playTimes,
        p_looking: dto.looking,
      }),
    );
  }

  @Post('me/games') @HttpCode(204)
  async addGame(@CurrentUser() user: AuthUser, @Body() dto: UserGameDto) {
    await unwrap(
      this.db(user).rpc('add_user_game', { p_game: dto.gameId, p_platform: dto.platform, p_rank: dto.rank }),
    );
  }

  @Delete('me/games/:gameId/:platform') @HttpCode(204)
  async removeGame(
    @CurrentUser() user: AuthUser,
    @Param('gameId', ParseIntPipe) gameId: number,
    @Param('platform') platform: string,
  ) {
    await unwrap(this.db(user).rpc('remove_user_game', { p_game: gameId, p_platform: platform }));
  }

  @Get('matches')
  matches(@CurrentUser() user: AuthUser, @Query('gameId', new ParseIntPipe({ optional: true })) gameId?: number) {
    return unwrap(this.db(user).rpc('match_players', { p_game: gameId }));
  }

  @Get('lfg')
  groups(@CurrentUser() user: AuthUser, @Query() page: PageDto) {
    return unwrap(
      this.db(user).from('lfg_posts')
        .select('*, game:games(slug, name), author:profiles!lfg_posts_author_id_fkey(id, username, display_name)')
        .is('closed_at', null).gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }).range(...page.range),
    );
  }

  @Post('lfg')
  createGroup(@CurrentUser() user: AuthUser, @Body() dto: LfgDto) {
    return unwrap(
      this.db(user).rpc('create_lfg', {
        p_game: dto.gameId,
        p_platform: dto.platform,
        p_title: dto.title,
        p_details: dto.details,
        p_slots: dto.slots,
        p_hours: dto.hours,
      }),
    );
  }

  @Post('lfg/:id/requests') @HttpCode(204)
  async join(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: JoinDto) {
    await unwrap(this.db(user).rpc('request_lfg', { p_lfg: id, p_message: dto.message }));
  }

  @Put('lfg/:id/requests/:userId') @HttpCode(204)
  async answer(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AnswerDto,
  ) {
    await unwrap(this.db(user).rpc('respond_lfg', { p_lfg: id, p_user: userId, p_accept: dto.accept }));
  }

  @Delete('lfg/:id') @HttpCode(204)
  async closeGroup(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.db(user).rpc('close_lfg', { p_lfg: id }));
  }

  @Get('communities/:id/messages')
  messages(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto) {
    return unwrap(
      this.db(user).from('messages')
        .select('*, author:profiles!messages_author_id_fkey(id, username, display_name, avatar_url)')
        .eq('community_id', id).order('created_at', { ascending: false }).range(...page.range),
    );
  }

  @Post('communities/:id/messages')
  send(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() { body }: TextDto) {
    return unwrap(this.db(user).rpc('send_message', { p_community: id, p_body: body }));
  }

  @Delete('messages/:id') @HttpCode(204)
  async removeMessage(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.db(user).rpc('remove_message', { p_message: id }));
  }
}

@Module({ controllers: [SocialController] })
export class SocialModule {}
