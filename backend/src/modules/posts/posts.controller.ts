import { Controller, Get, Post as HttpPost, Param, Query, Body, Patch, Delete as HttpDelete, UseGuards } from '@nestjs/common';
import { PostsService } from './posts.service';
import { PlatformEnum, PostTypeEnum } from '../../common/enums';
import { Post, Comment, SupportClaim } from '../../common/interfaces';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { CreatePostDto } from './dto/create-post.dto';
import { CreateCommentDto } from './dto/create-comment.dto';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  async getAllPosts(
    @Query('platform') platform?: PlatformEnum,
    @Query('postType') postType?: PostTypeEnum,
  ): Promise<Post[]> {
    return await this.postsService.findAll(platform, postType);
  }

  @Get('claims/pending/:authorId')
  async getPendingClaimsForAuthor(@Param('authorId') authorId: string): Promise<SupportClaim[]> {
    return await this.postsService.getPendingClaimsForAuthor(authorId);
  }

  @Get(':id')
  async getPostById(@Param('id') id: string): Promise<Post> {
    return await this.postsService.findById(id);
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpDelete(':id')
  async deletePost(@Param('id') id: string): Promise<{ ok: boolean }> {
    await this.postsService.deletePost(id);
    return { ok: true };
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpPost()
  async createPost(@Body() dto: CreatePostDto): Promise<Post> {
    return await this.postsService.create(dto);
  }

  @Patch(':id/like')
  async toggleLike(
    @Param('id') id: string,
    @Body('userId') userId: string,
  ): Promise<Post> {
    return await this.postsService.toggleLike(id, userId);
  }

  @Patch(':id/poll')
  async votePoll(
    @Param('id') id: string,
    @Body('voterId') voterId: string,
    @Body('optionIndex') optionIndex: number,
  ): Promise<Post> {
    return await this.postsService.votePoll(id, voterId, optionIndex);
  }

  @Get(':id/comments')
  async getComments(@Param('id') id: string): Promise<Comment[]> {
    return await this.postsService.getComments(id);
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpPost(':id/comments')
  async addComment(
    @Param('id') id: string,
    @Body() dto: CreateCommentDto,
  ): Promise<Comment> {
    return await this.postsService.addComment(id, dto.authorId, dto.content, dto.gifUrl, dto.mediaType, dto.emoji);
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpPost(':id/claim')
  async claimSupport(
    @Param('id') id: string,
    @Body('claimerId') claimerId: string,
    @Body('proofUrl') proofUrl?: string,
  ): Promise<SupportClaim> {
    return await this.postsService.claimSupport(id, claimerId, proofUrl);
  }

  @Get(':id/claims')
  getClaims(@Param('id') id: string): SupportClaim[] {
    return this.postsService.getClaimsForPost(id);
  }

  @UseGuards(FirebaseAuthGuard)
  @Patch('claims/:claimId/verify')
  async verifyClaim(
    @Param('claimId') claimId: string,
    @Body('approve') approve: boolean,
  ): Promise<SupportClaim> {
    return await this.postsService.verifyClaim(claimId, approve);
  }
}
