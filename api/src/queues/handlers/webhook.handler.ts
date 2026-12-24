import { PermanentJobError, requireText } from '../job-errors.js';
import type { WebhookJob } from '../job-types.js';

export function handleWebhook(data: WebhookJob) {
  const provider = data.provider;
  if (provider !== 'whatsapp' && provider !== 'razorpay' && provider !== 'google') {
    throw new PermanentJobError('Unknown webhook provider');
  }

  return {
    tenantId: requireText(data.tenantId, 'tenantId'),
    provider,
    eventId: requireText(data.eventId, 'eventId'),
    processed: true,
  };
}
