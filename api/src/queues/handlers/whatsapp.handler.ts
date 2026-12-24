import { ConfigService } from '@nestjs/config';

import { PermanentJobError, requireText } from '../job-errors.js';
import type { WhatsAppJob } from '../job-types.js';

export async function handleWhatsApp(data: WhatsAppJob, config: ConfigService) {
  const tenantId = requireText(data.tenantId, 'tenantId');
  const idempotencyKey = requireText(data.idempotencyKey, 'idempotencyKey');
  const to = requireText(data.to, 'to');
  const token = config.get<string>('WHATSAPP_TOKEN')?.trim();
  const phoneNumberId = config.get<string>('WHATSAPP_PHONE_NUMBER_ID')?.trim();

  if (!token || !phoneNumberId) {
    throw new PermanentJobError('WhatsApp is not configured');
  }
  if (!data.templateName && !data.text) {
    throw new PermanentJobError('A template name or message text is required');
  }

  const body = data.templateName
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: data.templateName,
          language: { code: data.language?.trim() || 'en' },
          components: data.variables?.length
            ? [
                {
                  type: 'body',
                  parameters: data.variables.map((text) => ({ type: 'text', text })),
                },
              ]
            : [],
        },
      }
    : {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: data.text },
      };

  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as {
    messages?: Array<{ id: string }>;
    error?: { message?: string; code?: number };
  };

  if (!response.ok) {
    const message = payload.error?.message || `WhatsApp send failed with ${response.status}`;
    if (response.status === 429 || response.status >= 500) {
      throw new Error(message);
    }
    throw new PermanentJobError(message);
  }

  return {
    tenantId,
    idempotencyKey,
    providerMessageId: payload.messages?.[0]?.id ?? null,
  };
}
