import { Controller, Get } from '@nestjs/common';

import { QueueService } from './queue.service.js';

@Controller('queues')
export class QueuesController {
  constructor(private readonly queues: QueueService) {}

  @Get()
  counts() {
    return this.queues.counts();
  }
}
