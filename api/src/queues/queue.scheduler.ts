import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import type { Queue } from 'bullmq';

import { QUEUES } from './queue-names.js';

@Injectable()
export class QueueScheduler implements OnModuleInit {
  private readonly logger = new Logger(QueueScheduler.name);

  constructor(
    private readonly config: ConfigService,
    @InjectQueue(QUEUES.reminders) private readonly reminders: Queue,
    @InjectQueue(QUEUES.reconciliation) private readonly reconciliation: Queue,
    @InjectQueue(QUEUES.backups) private readonly backups: Queue,
    @InjectQueue(QUEUES.googleReviews) private readonly googleReviews: Queue,
  ) {}

  async onModuleInit() {
    if (this.config.get<string>('WORKERS_ENABLED') === 'false') return;

    const tz = this.config.get<string>('SCHEDULE_TZ') || 'Asia/Kolkata';
    const syncEvery = Number(this.config.get<string>('GOOGLE_SYNC_EVERY_MS') || 15 * 60 * 1000);

    await this.reminders.upsertJobScheduler(
      'fee-reminders',
      { pattern: this.config.get<string>('REMINDER_CRON') || '0 0 8 * * *', tz },
      { name: 'scan', data: { scope: 'all' } },
    );
    await this.reconciliation.upsertJobScheduler(
      'nightly-reconciliation',
      { pattern: this.config.get<string>('RECONCILIATION_CRON') || '0 0 2 * * *', tz },
      { name: 'match', data: { scope: 'all' } },
    );
    await this.backups.upsertJobScheduler(
      'tenant-backups',
      { pattern: this.config.get<string>('BACKUP_CRON') || '0 0 3 * * *', tz },
      { name: 'export', data: { scope: 'all' } },
    );
    await this.googleReviews.upsertJobScheduler(
      'google-review-sync',
      { every: syncEvery },
      {
        name: 'sync',
        data: { tenantId: 'platform', idempotencyKey: 'google-sync:scheduled' },
        opts: { priority: 10 },
      },
    );

    this.logger.log('Repeatable jobs are scheduled');
  }
}
