import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

import { QueueService } from './queue.service.js';

@Public()
@Controller('queues')
export class QueuesController {
  constructor(private readonly queues: QueueService) {}

  @Get()
  counts() {
    return this.queues.counts();
  }
}
