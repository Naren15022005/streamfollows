import { Controller, Get, Post as HttpPost, Delete, Param, Query, Body, UseGuards } from '@nestjs/common';
import { StickersService } from './stickers.service';
import { Sticker } from '../../common/interfaces';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';

@Controller('stickers')
export class StickersController {
  constructor(private readonly stickersService: StickersService) {}

  @Get()
  async getAllStickers(): Promise<Sticker[]> {
    return await this.stickersService.findAll();
  }

  @Get('mine')
  async getMyStickers(@Query('ownerId') ownerId: string): Promise<Sticker[]> {
    return await this.stickersService.findByOwner(ownerId);
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpPost()
  async createSticker(
    @Body()
    body: {
      ownerId: string;
      url: string;
      kind?: 'stickers' | 'gifs';
    },
  ): Promise<Sticker> {
    return await this.stickersService.create({
      ownerId: body.ownerId,
      url: body.url,
      kind: body.kind || 'stickers',
    });
  }

  @UseGuards(FirebaseAuthGuard)
  @Delete(':id')
  async removeSticker(
    @Param('id') id: string,
    @Body('ownerId') ownerId: string,
  ): Promise<void> {
    return await this.stickersService.remove(id, ownerId);
  }
}