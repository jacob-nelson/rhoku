import { ConfigService } from '@nestjs/config';

import { PermanentJobError, requirePositiveInt, requireText } from '../job-errors.js';
import type { PaymentLinkJob } from '../job-types.js';

export async function handlePaymentLink(data: PaymentLinkJob, config: ConfigService) {
  const job = {
    tenantId: requireText(data.tenantId, 'tenantId'),
    idempotencyKey: requireText(data.idempotencyKey, 'idempotencyKey'),
    instalmentId: requireText(data.instalmentId, 'instalmentId'),
    amountPaise: requirePositiveInt(data.amountPaise, 'amountPaise'),
    description: requireText(data.description, 'description'),
    expireBy: requirePositiveInt(data.expireBy, 'expireBy'),
    customerName: requireText(data.customerName, 'customerName'),
    customerPhone: requireText(data.customerPhone, 'customerPhone'),
    customerEmail: data.customerEmail?.trim() || undefined,
  };

  const keyId = config.get<string>('RAZORPAY_KEY_ID')?.trim();
  const keySecret = config.get<string>('RAZORPAY_KEY_SECRET')?.trim();
  if (!keyId || !keySecret) {
    throw new PermanentJobError('Razorpay is not configured');
  }

  const response = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: job.amountPaise,
      currency: 'INR',
      accept_partial: false,
      reference_id: job.instalmentId,
      description: job.description,
      expire_by: job.expireBy,
      notify: { sms: false, email: false },
      reminder_enable: false,
      customer: {
        name: job.customerName,
        contact: job.customerPhone,
        email: job.customerEmail,
      },
    }),
  });
  const payload = (await response.json()) as {
    id?: string;
    short_url?: string;
    error?: { description?: string };
  };

  if (!response.ok) {
    const message = payload.error?.description || `Payment link failed with ${response.status}`;
    if (response.status === 429 || response.status >= 500) throw new Error(message);
    throw new PermanentJobError(message);
  }

  return {
    tenantId: job.tenantId,
    instalmentId: job.instalmentId,
    paymentLinkId: payload.id ?? null,
    url: payload.short_url ?? null,
  };
}
