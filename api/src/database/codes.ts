import type { Transaction } from '../prisma/db.js';

const PREFIX: Record<string, string> = {
  enquiry: 'ENQ',
  admission: 'ADM',
  student: 'STU',
  staff: 'STF',
  expense: 'EXP',
  placement: 'PLC',
  consultancy: 'CNS',
  course: 'CRS',
  batch: 'BAT',
  assessment: 'ASM',
  ledger: 'LED',
  receipt: 'RCP',
};

export async function nextCode(tx: Transaction, tenantId: string, kind: string) {
  const prefix = PREFIX[kind] ?? kind.slice(0, 3).toUpperCase();
  const existing = await tx.orm.public.CodeSequence.where({ tenantId, kind }).first();
  const value = existing?.nextValue ?? startValue(kind);
  if (existing) {
    await tx.orm.public.CodeSequence.where({ tenantId, kind }).updateFirst({ nextValue: value + 1 });
  } else {
    await tx.orm.public.CodeSequence.create({ tenantId, kind, nextValue: value + 1 });
  }
  return `${prefix}-${String(value).padStart(4, '0')}`;
}

function startValue(kind: string) {
  return kind === 'enquiry' ? 1001 : 1;
}
