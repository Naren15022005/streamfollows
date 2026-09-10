import { Controller, Get, Param, Post } from '@nestjs/common';
import { CommunitiesService, Community } from './communities.service';

@Controller('communities')
export class CommunitiesController {
  constructor(private readonly communitiesService: CommunitiesService) {}

  @Get()
  async getAllCommunities(): Promise<Community[]> {
    return await this.communitiesService.findAll();
  }

  @Get(':slug')
  async getCommunityBySlug(@Param('slug') slug: string): Promise<Community> {
    return await this.communitiesService.findBySlug(slug);
  }

  @Post(':slug/join')
  async joinCommunity(@Param('slug') slug: string): Promise<Community> {
    return await this.communitiesService.joinCommunity(slug);
  }
}
