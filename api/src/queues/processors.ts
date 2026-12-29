import { Processor, WorkerHost } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import type { Job } from 'bullmq';

import { DatabaseService } from '../database/database.service.js';
import { handlePaymentLink } from './handlers/payment-link.handler.js';
import { handleReceipt } from './handlers/receipt.handler.js';
import { handleReport } from './handlers/report.handler.js';
import {
  handleBackup,
  handleGoogleReply,
  handleGoogleSync,
  handleReconciliation,
  handleReminderScan,
} from './handlers/scheduled.handler.js';
import { handleWebhook } from './handlers/webhook.handler.js';
import { handleWhatsApp } from './handlers/whatsapp.handler.js';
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
import { QUEUES } from './queue-names.js';
import { QueueService } from './queue.service.js';
import { runJob } from './run-job.js';

@Processor(QUEUES.whatsapp, {
  concurrency: 4,
  limiter: { max: 20, duration: 1000 },
})
export class WhatsAppProcessor extends WorkerHost {
  constructor(private readonly config: ConfigService) {
    super();
  }

  process(job: Job<WhatsAppJob>) {
    return runJob(job, () => handleWhatsApp(job.data, this.config));
  }
}

@Processor(QUEUES.paymentLinks, { concurrency: 2 })
export class PaymentLinkProcessor extends WorkerHost {
  constructor(private readonly config: ConfigService) {
    super();
  }

  process(job: Job<PaymentLinkJob>) {
    return runJob(job, () => handlePaymentLink(job.data, this.config));
  }
}

@Processor(QUEUES.webhooks, { concurrency: 4 })
export class WebhookProcessor extends WorkerHost {
  constructor(
    private readonly queues: QueueService,
    private readonly database: DatabaseService,
  ) {
    super();
  }

  process(job: Job<WebhookJob>) {
    return runJob(job, async () => {
      const result = await handleWebhook(job.data, this.database);
      if (job.data.provider === 'google') {
        await this.queues.enqueueGoogleSync({
          tenantId: job.data.tenantId,
          idempotencyKey: `google-sync:${job.data.eventId}`,
        });
      }
      return result;
    });
  }
}

@Processor(QUEUES.receipts, { concurrency: 2 })
export class ReceiptProcessor extends WorkerHost {
  constructor(private readonly queues: QueueService) {
    super();
  }

  process(job: Job<ReceiptJob>) {
    return runJob(job, async () => {
      const result = await handleReceipt(job.data);
      if (result.phone) {
        await this.queues.enqueueWhatsApp({
          tenantId: job.data.tenantId,
          idempotencyKey: `receipt-message:${job.data.receiptNumber}`,
          to: result.phone,
          templateName: 'payment_receipt',
          variables: [job.data.studentName, String(job.data.amountPaise / 100), job.data.receiptNumber],
          documentPath: result.path,
        });
      }
      return result;
    });
  }
}

@Processor(QUEUES.reminders, { concurrency: 1 })
export class ReminderProcessor extends WorkerHost {
  constructor(
    private readonly queues: QueueService,
    private readonly database: DatabaseService,
  ) {
    super();
  }

  process(job: Job<ReminderScanJob>) {
    return runJob(job, async () => {
      const result = await handleReminderScan(job.data, this.database);
      if (!('instalments' in result) || !result.instalments) return result;

      for (const instalment of result.instalments) {
        await this.queues.enqueuePaymentLink({
          tenantId: instalment.tenantId,
          idempotencyKey: `payment-link:${instalment.instalmentId}:${instalment.dueOn}`,
          instalmentId: instalment.instalmentId,
          amountPaise: instalment.amountPaise,
          description: `Fee instalment due ${instalment.dueOn}`,
          expireBy: instalment.expireBy,
          customerName: instalment.studentName,
          customerPhone: instalment.phone,
        });
        await this.queues.enqueueWhatsApp({
          tenantId: instalment.tenantId,
          idempotencyKey: `fee-reminder:${instalment.instalmentId}:${instalment.dueOn}`,
          to: instalment.phone,
          templateName: 'fee_reminder',
          variables: [instalment.studentName, String(instalment.amountPaise / 100), instalment.dueOn],
        });
      }

      return { queued: result.instalments.length };
    });
  }
}

@Processor(QUEUES.reconciliation, { concurrency: 1 })
export class ReconciliationProcessor extends WorkerHost {
  constructor(
    private readonly config: ConfigService,
    private readonly database: DatabaseService,
  ) {
    super();
  }

  process(job: Job<ReconciliationJob>) {
    return runJob(job, () => handleReconciliation(job.data, this.config, this.database));
  }
}

@Processor(QUEUES.reports, { concurrency: 1 })
export class ReportProcessor extends WorkerHost {
  process(job: Job<ReportJob>) {
    return runJob(job, () => handleReport(job.data));
  }
}

@Processor(QUEUES.backups, { concurrency: 1 })
export class BackupProcessor extends WorkerHost {
  constructor(private readonly database: DatabaseService) {
    super();
  }

  process(job: Job<BackupJob>) {
    return runJob(job, () => handleBackup(job.data, this.database));
  }
}

@Processor(QUEUES.googleReviews, { concurrency: 2 })
export class GoogleReviewProcessor extends WorkerHost {
  constructor(
    private readonly config: ConfigService,
    private readonly database: DatabaseService,
  ) {
    super();
  }

  process(job: Job<GoogleSyncJob | GoogleReplyJob>) {
    return runJob(job, async () => {
      if (job.name === 'reply') return handleGoogleReply(job.data as GoogleReplyJob, this.config);
      return handleGoogleSync(job.data as GoogleSyncJob, this.config, this.database);
    });
  }
}

export const QUEUE_PROCESSORS = [
  WhatsAppProcessor,
  PaymentLinkProcessor,
  WebhookProcessor,
  ReceiptProcessor,
  ReminderProcessor,
  ReconciliationProcessor,
  ReportProcessor,
  BackupProcessor,
  GoogleReviewProcessor,
];
