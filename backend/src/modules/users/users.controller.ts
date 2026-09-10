import { Controller, Get, Param, Body, Patch, Post, Delete, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserProfile, SocialLink } from '../../common/interfaces';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getAllUsers(): Promise<UserProfile[]> {
    return await this.usersService.findAll();
  }

  @Get('leaderboard')
  async getLeaderboard(): Promise<UserProfile[]> {
    return await this.usersService.getLeaderboard();
  }

  @Get('matchmaking/:userId')
  async getMatchmaking(@Param('userId') userId: string): Promise<UserProfile[]> {
    return await this.usersService.getMatchmaking(userId);
  }

  @Get(':id')
  async getUserById(@Param('id') id: string): Promise<UserProfile> {
    return await this.usersService.findById(id);
  }

  @Get('username/:username')
  async getUserByUsername(@Param('username') username: string): Promise<UserProfile> {
    return await this.usersService.findByUsername(username);
  }

  @UseGuards(FirebaseAuthGuard)
  @Patch(':id')
  async updateProfile(
    @Param('id') id: string,
    @Body() updateData: Partial<UserProfile>,
  ): Promise<UserProfile> {
    return await this.usersService.updateProfile(id, updateData);
  }

  @UseGuards(FirebaseAuthGuard)
  @Delete(':id')
  async deleteUser(@Param('id') id: string): Promise<{ success: boolean }> {
    const success = await this.usersService.deleteUser(id);
    return { success };
  }

  @UseGuards(FirebaseAuthGuard)
  @Post(':id/social-link')
  async addSocialLink(
    @Param('id') id: string,
    @Body() link: SocialLink,
  ): Promise<UserProfile> {
    return await this.usersService.addSocialLink(id, link);
  }
}
