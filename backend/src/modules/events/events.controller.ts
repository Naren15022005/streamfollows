import { Controller, Get } from '@nestjs/common';
import { EventsService } from './events.service';
import { CreatorEvent } from '../../common/interfaces';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async getAllEvents(): Promise<CreatorEvent[]> {
    return await this.eventsService.findAll();
  }
}
