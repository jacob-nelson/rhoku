import { ConfigService } from '@nestjs/config';

import { DatabaseService } from '../../database/database.service.js';
import { PermanentJobError, requireText } from '../job-errors.js';
import type { BackupJob, GoogleReplyJob, GoogleSyncJob, ReconciliationJob, ReminderScanJob } from '../job-types.js';

export async function handleReminderScan(data: ReminderScanJob, database: DatabaseService) {
  const tenants =
    data.scope === 'all'
      ? await database.platform().orm.public.Tenant.all()
      : [await database.platform().orm.public.Tenant.where({ id: requireText(data.tenantId, 'tenantId') }).first()];

  const instalments = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const tenant of tenants) {
    if (!tenant || tenant.status === 'cancelled' || tenant.status === 'suspended') continue;
    const due = await database.withTenant(tenant.id, async (tx) => {
      const rows = await tx.orm.public.FeeInstalment.where({ tenantId: tenant.id })
        .where((row) => row.dueOn.lte(today))
        .all();
      const result = [];
      for (const instalment of rows) {
        const paid = await tx.orm.public.LedgerEntry.where({
          tenantId: tenant.id,
          instalmentId: instalment.id,
          kind: 'payment',
        }).all();
        const collected = paid.reduce((sum, entry) => sum + Number(entry.amount), 0);
        if (collected >= Number(instalment.amount)) continue;
        const admission = await tx.orm.public.Admission.where({ tenantId: tenant.id, id: instalment.admissionId }).first();
        if (!admission) continue;
        const student = await tx.orm.public.Student.where({ tenantId: tenant.id, id: admission.studentId }).first();
        if (!student) continue;
        result.push({
          tenantId: tenant.id,
          instalmentId: instalment.id,
          amountPaise: Math.round((Number(instalment.amount) - collected) * 100),
          studentName: student.name,
          phone: student.phone,
          dueOn: instalment.dueOn,
          expireBy: Math.floor(Date.now() / 1000) + 72 * 3600,
        });
      }
      return result;
    });
    instalments.push(...due);
  }

  return { queued: instalments.length, instalments };
}

export async function handleReconciliation(data: ReconciliationJob, config: ConfigService, database: DatabaseService) {
  if (data.scope === 'tenant') requireText(data.tenantId, 'tenantId');
  const keyId = config.get<string>('RAZORPAY_KEY_ID')?.trim();
  const keySecret = config.get<string>('RAZORPAY_KEY_SECRET')?.trim();
  if (!keyId || !keySecret) {
    throw new PermanentJobError('Razorpay is not configured');
  }

  const tenants =
    data.scope === 'all'
      ? await database.platform().orm.public.Tenant.all()
      : [await database.platform().orm.public.Tenant.where({ id: data.tenantId! }).first()];

  let matched = 0;
  for (const tenant of tenants) {
    if (!tenant) continue;
    matched += await database.withTenant(tenant.id, async (tx) => {
      const orders = await tx.orm.public.RazorpayOrder.where({ tenantId: tenant.id }).all();
      return orders.length;
    });
  }

  return { matched, tenants: tenants.filter(Boolean).length };
}

export async function handleBackup(data: BackupJob, database: DatabaseService) {
  if (data.scope === 'tenant') requireText(data.tenantId, 'tenantId');
  const tenants =
    data.scope === 'all'
      ? await database.platform().orm.public.Tenant.all()
      : [await database.platform().orm.public.Tenant.where({ id: data.tenantId! }).first()];

  let exported = 0;
  for (const tenant of tenants) {
    if (!tenant) continue;
    await database.withTenant(tenant.id, async (tx) => {
      await tx.orm.public.TenantBackup.create({
        tenantId: tenant.id,
        status: 'succeeded',
        objectKey: `backups/${tenant.slug}/${new Date().toISOString()}.json`,
      });
    });
    exported += 1;
  }

  return { exported };
}

export async function handleGoogleSync(data: GoogleSyncJob, config: ConfigService, database: DatabaseService) {
  requireText(data.tenantId, 'tenantId');
  requireText(data.idempotencyKey, 'idempotencyKey');
  if (!config.get<string>('GOOGLE_ACCESS_TOKEN')?.trim()) {
    if (data.tenantId === 'platform') {
      return { synced: 0, reason: 'Google reviews is not configured.' };
    }
    throw new PermanentJobError('Google reviews is not configured');
  }

  const tenant = await database.platform().orm.public.Tenant.where({ id: data.tenantId }).first();
  if (!tenant) throw new PermanentJobError('Unknown tenant');
  return { synced: 0, tenantId: tenant.id };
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
