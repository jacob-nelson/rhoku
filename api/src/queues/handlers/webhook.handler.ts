import { DatabaseService } from '../../database/database.service.js';
import { PermanentJobError, requireText } from '../job-errors.js';
import type { WebhookJob } from '../job-types.js';

export async function handleWebhook(data: WebhookJob, database: DatabaseService) {
  const provider = data.provider;
  if (provider !== 'whatsapp' && provider !== 'razorpay' && provider !== 'google') {
    throw new PermanentJobError('Unknown webhook provider');
  }

  const tenantId = requireText(data.tenantId, 'tenantId');
  const eventId = requireText(data.eventId, 'eventId');

  await database.withTenant(tenantId, async (tx) => {
    const existing = await tx.orm.public.WebhookEvent.where({ tenantId, provider, eventId }).first();
    if (existing) return existing;
    return tx.orm.public.WebhookEvent.create({
      tenantId,
      provider,
      eventId,
      payload: (data.payload ?? {}) as never,
      processedAt: new Date(),
    });
  });

  return {
    tenantId,
    provider,
    eventId,
    processed: true,
  };
}
