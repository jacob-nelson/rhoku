import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue, type JobsOptions } from 'bullmq';

import type {
  BackupJob,
  GoogleReplyJob,
  GoogleSyncJob,
  PaymentLinkJob,
  ReceiptJob,
  ReconciliationJob,
  ReminderScanJob,
  ReportJob,
  WebhookJob,
  WhatsAppJob,
} from './job-types.js';
import { QUEUE_NAMES, QUEUES } from './queue-names.js';

const defaultJobOptions: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: { count: 200 },
  removeOnFail: { count: 500 },
};

@Injectable()
export class QueueService {
  constructor(
    @InjectQueue(QUEUES.whatsapp) private readonly whatsapp: Queue,
    @InjectQueue(QUEUES.paymentLinks) private readonly paymentLinks: Queue,
    @InjectQueue(QUEUES.webhooks) private readonly webhooks: Queue,
    @InjectQueue(QUEUES.receipts) private readonly receipts: Queue,
    @InjectQueue(QUEUES.reminders) private readonly reminders: Queue,
    @InjectQueue(QUEUES.reconciliation) private readonly reconciliation: Queue,
    @InjectQueue(QUEUES.reports) private readonly reports: Queue,
    @InjectQueue(QUEUES.backups) private readonly backups: Queue,
    @InjectQueue(QUEUES.googleReviews) private readonly googleReviews: Queue,
  ) {}

  enqueueWhatsApp(data: WhatsAppJob) {
    return this.add(this.whatsapp, 'send', data, data.idempotencyKey);
  }

  enqueuePaymentLink(data: PaymentLinkJob) {
    return this.add(this.paymentLinks, 'create', data, data.idempotencyKey);
  }

  enqueueWebhook(data: WebhookJob) {
    return this.add(this.webhooks, data.provider, data, data.idempotencyKey);
  }

  enqueueReceipt(data: ReceiptJob) {
    return this.add(this.receipts, 'generate', data, data.idempotencyKey);
  }

  enqueueReminderScan(data: ReminderScanJob) {
    return this.reminders.add('scan', data, defaultJobOptions);
  }

  enqueueReconciliation(data: ReconciliationJob) {
    return this.reconciliation.add('match', data, defaultJobOptions);
  }

  enqueueReport(data: ReportJob) {
    return this.add(this.reports, 'export', data, data.idempotencyKey);
  }

  enqueueBackup(data: BackupJob) {
    return this.backups.add('export', data, defaultJobOptions);
  }

  enqueueGoogleSync(data: GoogleSyncJob) {
    return this.add(this.googleReviews, 'sync', data, data.idempotencyKey, { priority: 10 });
  }

  enqueueGoogleReply(data: GoogleReplyJob) {
    return this.add(this.googleReviews, 'reply', data, data.idempotencyKey, { priority: 1 });
  }

  async counts() {
    const queues = [
      this.whatsapp,
      this.paymentLinks,
      this.webhooks,
      this.receipts,
      this.reminders,
      this.reconciliation,
      this.reports,
      this.backups,
      this.googleReviews,
    ];

    return Promise.all(
      queues.map(async (queue, index) => ({
        name: QUEUE_NAMES[index],
        ...(await queue.getJobCounts('waiting', 'active', 'delayed', 'failed', 'completed')),
      })),
    );
  }

  private async add(
    queue: Queue,
    name: string,
    data: object,
    jobId: string,
    options: JobsOptions = {},
  ) {
    const safeId = jobId.replaceAll(':', '-');
    const existing = await queue.getJob(safeId);
    if (existing) return existing;
    return queue.add(name, data, { ...defaultJobOptions, ...options, jobId: safeId });
  }
}
