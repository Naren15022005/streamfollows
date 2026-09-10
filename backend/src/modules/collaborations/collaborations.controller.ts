import { Controller, Get, Post as HttpPost, Param, Query, Body, UseGuards } from '@nestjs/common';
import { CollaborationsService } from './collaborations.service';
import { RoleNeededEnum } from '../../common/enums';
import { Collaboration } from '../../common/interfaces';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { CreateCollaborationDto } from './dto/create-collaboration.dto';

@Controller('collaborations')
export class CollaborationsController {
  constructor(private readonly collaborationsService: CollaborationsService) {}

  @Get()
  async getAllCollaborations(
    @Query('role') role?: RoleNeededEnum,
    @Query('category') category?: string,
    @Query('status') status?: string,
  ): Promise<Collaboration[]> {
    return await this.collaborationsService.findAll({ role, category, status });
  }

  @Get(':id')
  async getCollaborationById(@Param('id') id: string): Promise<Collaboration> {
    return await this.collaborationsService.findById(id);
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpPost()
  async createCollaboration(@Body() dto: CreateCollaborationDto): Promise<Collaboration> {
    return await this.collaborationsService.create(dto);
  }

  @UseGuards(FirebaseAuthGuard)
  @HttpPost(':id/apply')
  async applyToCollaboration(
    @Param('id') id: string,
    @Body('userId') userId: string,
  ): Promise<Collaboration> {
    return await this.collaborationsService.apply(id, userId);
  }
}
