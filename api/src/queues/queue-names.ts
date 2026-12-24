export const QUEUES = {
  whatsapp: 'whatsapp',
  paymentLinks: 'payment-links',
  webhooks: 'webhooks',
  receipts: 'receipts',
  reminders: 'reminders',
  reconciliation: 'reconciliation',
  reports: 'reports',
  backups: 'backups',
  googleReviews: 'google-reviews',
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

export const QUEUE_NAMES = Object.values(QUEUES);
