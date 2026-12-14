import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { PageDto } from '../common/pagination.js';
import { SupabaseService } from '../supabase.js';

const KINDS = ['discussion', 'showcase', 'live'] as const;
const AUTHOR = 'author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url)';

class ListPostsDto extends PageDto {
  @ApiProperty({ required: false, enum: KINDS }) @IsOptional() @IsIn(KINDS)
  kind?: string;
}

class CreatePostDto {
  @ApiProperty({ enum: KINDS }) @IsIn(KINDS)
  kind: string;

  @ApiProperty() @IsString() @MinLength(3) @MaxLength(140)
  title: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(10_000)
  body?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500)
  url?: string;
}

class CommentDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(4000)
  body: string;
}

@ApiTags('posts')
@Controller()
export class PostsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Public() @Get('communities/:id/posts')
  list(@Param('id', ParseUUIDPipe) id: string, @Query() query: ListPostsDto, @CurrentUser() user?: AuthUser) {
    let q = this.supabase.client(user?.token).from('posts').select(`*, ${AUTHOR}`).eq('community_id', id);
    if (query.kind) q = q.eq('kind', query.kind);
    return unwrap(q.order('created_at', { ascending: false }).range(...query.range));
  }

  @Public() @Get('posts/:id')
  find(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user?: AuthUser) {
    return unwrap(this.supabase.client(user?.token).from('posts').select(`*, ${AUTHOR}`).eq('id', id).single());
  }

  @ApiBearerAuth() @Post('communities/:id/posts')
  create(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreatePostDto) {
    return unwrap(
      this.supabase.client(user.token).rpc('create_post', {
        p_community: id,
        p_kind: dto.kind,
        p_title: dto.title,
        p_body: dto.body,
        p_url: dto.url,
      }),
    );
  }

  @ApiBearerAuth() @Delete('posts/:id') @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('remove_post', { p_post: id }));
  }

  @ApiBearerAuth() @Post('posts/:id/support') @HttpCode(200)
  async support(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const supported = await unwrap<boolean>(this.supabase.client(user.token).rpc('toggle_support', { p_post: id }));
    return { supported };
  }

  @Public() @Get('posts/:id/comments')
  comments(@Param('id', ParseUUIDPipe) id: string, @Query() page: PageDto, @CurrentUser() user?: AuthUser) {
    return unwrap(
      this.supabase.client(user?.token).from('comments')
        .select('*, author:profiles!comments_author_id_fkey(id, username, display_name, avatar_url)')
        .eq('post_id', id).order('created_at').range(...page.range),
    );
  }

  @ApiBearerAuth() @Post('posts/:id/comments')
  comment(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() { body }: CommentDto) {
    return unwrap(this.supabase.client(user.token).rpc('add_comment', { p_post: id, p_body: body }));
  }

  @ApiBearerAuth() @Delete('comments/:id') @HttpCode(204)
  async removeComment(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await unwrap(this.supabase.client(user.token).rpc('remove_comment', { p_comment: id }));
  }
}

@Module({ controllers: [PostsController] })
export class PostsModule {}
