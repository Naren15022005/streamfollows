import {
  Controller,
  Post as HttpPost,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MediaService } from './media.service';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @UseGuards(FirebaseAuthGuard)
  @HttpPost('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: any,
    @Body('userId') userId: string,
  ): Promise<{ url: string; filename: string }> {
    return await this.mediaService.uploadFile(file, userId || 'usr-1');
  }
}
