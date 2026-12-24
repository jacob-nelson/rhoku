import { ConfigService } from '@nestjs/config';

import { PermanentJobError, requireText } from '../job-errors.js';
import type { BackupJob, GoogleReplyJob, GoogleSyncJob, ReconciliationJob, ReminderScanJob } from '../job-types.js';

export function handleReminderScan(data: ReminderScanJob) {
  if (data.scope === 'all') {
    return {
      queued: 0,
      reason: 'Tenant registry is not connected, so no reminder scan ran.',
    };
  }

  requireText(data.tenantId, 'tenantId');
  if (!data.instalments) {
    return {
      queued: 0,
      reason: 'Instalment records are not connected, so no reminders were queued.',
    };
  }

  return { queued: data.instalments.length, instalments: data.instalments };
}

export function handleReconciliation(data: ReconciliationJob, config: ConfigService) {
  if (data.scope === 'all') {
    return {
      matched: 0,
      reason: 'Tenant registry is not connected, so reconciliation did not run.',
    };
  }

  requireText(data.tenantId, 'tenantId');
  const keyId = config.get<string>('RAZORPAY_KEY_ID')?.trim();
  const keySecret = config.get<string>('RAZORPAY_KEY_SECRET')?.trim();
  if (!keyId || !keySecret) {
    throw new PermanentJobError('Razorpay is not configured');
  }

  return {
    matched: 0,
    reason: 'Ledger records are not connected, so payments were not matched.',
  };
}

export function handleBackup(data: BackupJob) {
  if (data.scope === 'tenant') requireText(data.tenantId, 'tenantId');
  return {
    exported: 0,
    reason: 'Tenant export needs the database schema.',
  };
}

export function handleGoogleSync(data: GoogleSyncJob, config: ConfigService) {
  requireText(data.tenantId, 'tenantId');
  requireText(data.idempotencyKey, 'idempotencyKey');
  if (!config.get<string>('GOOGLE_ACCESS_TOKEN')?.trim()) {
    if (data.tenantId === 'platform') {
      return { synced: 0, reason: 'Google reviews is not configured.' };
    }
    throw new PermanentJobError('Google reviews is not configured');
  }
  return {
    synced: 0,
    reason: 'Review cache is not connected, so Google reviews were not stored.',
  };
}

export async function handleGoogleReply(data: GoogleReplyJob, config: ConfigService) {
  const reviewName = requireText(data.reviewName, 'reviewName');
  const comment = requireText(data.comment, 'comment');
  requireText(data.tenantId, 'tenantId');
  requireText(data.idempotencyKey, 'idempotencyKey');
  const token = config.get<string>('GOOGLE_ACCESS_TOKEN')?.trim();
  if (!token) throw new PermanentJobError('Google reviews is not configured');

  const response = await fetch(
    `https://businessprofilereviews.googleapis.com/v1alpha/${reviewName}/reply`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ comment }),
    },
  );
  const payload = (await response.json()) as { error?: { message?: string } };
  if (!response.ok) {
    const message = payload.error?.message || `Google reply failed with ${response.status}`;
    if (response.status === 429 || response.status >= 500) throw new Error(message);
    throw new PermanentJobError(message);
  }
  return { reviewName, replied: true };
}
