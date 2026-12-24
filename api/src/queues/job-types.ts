export interface WhatsAppJob {
  tenantId: string;
  idempotencyKey: string;
  to: string;
  templateName?: string;
  language?: string;
  variables?: string[];
  text?: string;
  documentPath?: string;
}

export interface PaymentLinkJob {
  tenantId: string;
  idempotencyKey: string;
  instalmentId: string;
  amountPaise: number;
  description: string;
  expireBy: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
}

export interface WebhookJob {
  tenantId: string;
  idempotencyKey: string;
  provider: 'whatsapp' | 'razorpay' | 'google';
  eventId: string;
  payload: unknown;
}

export interface ReceiptJob {
  tenantId: string;
  idempotencyKey: string;
  receiptNumber: string;
  academyName: string;
  studentName: string;
  amountPaise: number;
  paidOn: string;
  course?: string;
  gstin?: string;
  phone?: string;
}

export interface ReminderScanJob {
  tenantId?: string;
  scope: 'tenant' | 'all';
  instalments?: Array<{
    tenantId: string;
    instalmentId: string;
    amountPaise: number;
    studentName: string;
    phone: string;
    dueOn: string;
    expireBy: number;
  }>;
}

export interface ReconciliationJob {
  tenantId?: string;
  scope: 'tenant' | 'all';
  day?: string;
}

export interface ReportJob {
  tenantId: string;
  idempotencyKey: string;
  reportName: string;
  columns: string[];
  rows: string[][];
}

export interface BackupJob {
  tenantId?: string;
  scope: 'tenant' | 'all';
}

export interface GoogleSyncJob {
  tenantId: string;
  idempotencyKey: string;
  locationId?: string;
}

export interface GoogleReplyJob {
  tenantId: string;
  idempotencyKey: string;
  reviewName: string;
  comment: string;
}
