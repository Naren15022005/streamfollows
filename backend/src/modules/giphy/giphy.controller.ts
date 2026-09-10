import { Controller, Get, Query } from '@nestjs/common';
import { GiphyService } from './giphy.service';
import type { GiphyKind } from './giphy.service';

@Controller('giphy')
export class GiphyController {
  constructor(private readonly giphyService: GiphyService) {}

  @Get('search')
  search(@Query('q') query?: string, @Query('kind') kind: GiphyKind = 'gifs') {
    return this.giphyService.search(kind, query);
  }

  @Get('trending')
  trending(@Query('kind') kind: GiphyKind = 'gifs') {
    return this.giphyService.search(kind);
  }
}