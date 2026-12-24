import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { WebhooksController } from '../webhooks/webhooks.controller.js';
import { QUEUE_PROCESSORS } from './processors.js';
import { QUEUE_NAMES } from './queue-names.js';
import { QueueScheduler } from './queue.scheduler.js';
import { QueueService } from './queue.service.js';
import { QueuesController } from './queues.controller.js';
import { redisConnection } from './redis-connection.js';

const workersEnabled = process.env.WORKERS_ENABLED !== 'false';

@Module({
  imports: [
    ConfigModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisConnection(config.get<string>('REDIS_URL') || 'redis://127.0.0.1:6379'),
        prefix: 'rhoku',
      }),
    }),
    BullModule.registerQueue(...QUEUE_NAMES.map((name) => ({ name }))),
  ],
  controllers: [QueuesController, WebhooksController],
  providers: [
    QueueService,
    QueueScheduler,
    ...(workersEnabled ? QUEUE_PROCESSORS : []),
  ],
  exports: [QueueService],
})
export class QueuesModule {}
