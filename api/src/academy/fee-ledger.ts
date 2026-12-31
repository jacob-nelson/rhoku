import { randomUUID } from 'node:crypto';

import { nextCode } from '../database/codes.js';
import { money } from '../database/money.js';
import type { Transaction } from '../prisma/db.js';

export type FeeCollectionRules = {
  minPaymentAmount: number | null;
  admissionMinimumAmount: number | null;
  clearByMode: 'off' | 'courseEnd' | 'fixedDate';
  overpaymentPolicy: 'block' | 'advance';
  reminderInactiveDays: number | null;
  reminderBeforeClearByDays: number | null;
};

export const DEFAULT_FEE_COLLECTION_RULES: FeeCollectionRules = {
  minPaymentAmount: null,
  admissionMinimumAmount: null,
  clearByMode: 'off',
  overpaymentPolicy: 'block',
  reminderInactiveDays: null,
  reminderBeforeClearByDays: null,
};

export type LedgerRow = {
  kind: string;
  amount: string | number;
};

export function parseFeeCollectionRules(raw: unknown): FeeCollectionRules {
  if (!raw || typeof raw !== 'object') return DEFAULT_FEE_COLLECTION_RULES;
  const value = raw as Record<string, unknown>;
  return {
    minPaymentAmount: optionalPositive(value.minPaymentAmount),
    admissionMinimumAmount: optionalPositive(value.admissionMinimumAmount),
    clearByMode:
      value.clearByMode === 'courseEnd' || value.clearByMode === 'fixedDate' ? value.clearByMode : 'off',
    overpaymentPolicy: value.overpaymentPolicy === 'advance' ? 'advance' : 'block',
    reminderInactiveDays: optionalPositive(value.reminderInactiveDays),
    reminderBeforeClearByDays: optionalPositive(value.reminderBeforeClearByDays),
  };
}

export function summarizeFeeLedger(
  entries: LedgerRow[],
  fallback?: { agreedFee: number; discountAmount: number },
) {
  const charges = sumKinds(entries, ['charge']);
  const discounts = sumKinds(entries, ['discount']);
  const payments = sumKinds(entries, ['payment']);
  const refunds = sumKinds(entries, ['refund']);
  const adjustments = sumKinds(entries, ['adjustment']);
  const usesLedger = charges > 0 || discounts > 0;
  const totalCharges = usesLedger ? charges + adjustments : (fallback?.agreedFee ?? 0);
  const totalDiscounts = usesLedger ? discounts : (fallback?.discountAmount ?? 0);
  const balance = roundMoney(totalCharges - totalDiscounts - payments + refunds);
  return {
    charges: totalCharges,
    discounts: totalDiscounts,
    payments,
    refunds,
    adjustments,
    paid: roundMoney(payments - refunds),
    balance,
    usesLedger,
  };
}

export function validatePayment(input: {
  amount: number;
  balance: number;
  paidSoFar: number;
  rules: FeeCollectionRules;
  isFirstPayment: boolean;
  kind: 'payment' | 'refund';
}) {
  if (input.kind === 'refund') {
    if (input.amount > input.paidSoFar) {
      return 'Refund is higher than the amount collected';
    }
    return null;
  }
  if (input.rules.minPaymentAmount != null && input.amount < input.rules.minPaymentAmount) {
    return `Minimum payment is ₹${input.rules.minPaymentAmount}`;
  }
  if (
    input.isFirstPayment &&
    input.rules.admissionMinimumAmount != null &&
    input.amount < input.rules.admissionMinimumAmount
  ) {
    return `At least ₹${input.rules.admissionMinimumAmount} is required at admission`;
  }
  if (input.amount > input.balance && input.rules.overpaymentPolicy === 'block') {
    return 'Amount is higher than the balance';
  }
  return null;
}

export function inferFeePlanType(instalmentCount: number, explicit?: string) {
  if (explicit === 'oneTime' || explicit === 'fixedInstalments' || explicit === 'flexible') return explicit;
  if (instalmentCount <= 0) return 'flexible';
  if (instalmentCount === 1) return 'oneTime';
  return 'fixedInstalments';
}

function sumKinds(entries: LedgerRow[], kinds: string[]) {
  return roundMoney(
    entries
      .filter((entry) => kinds.includes(entry.kind))
      .reduce((sum, entry) => sum + Number(entry.amount), 0),
  );
}

function optionalPositive(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function moneyString(value: number) {
  return money(value);
}

export function newFeeStatementToken() {
  return randomUUID();
}

export async function ensureAdmissionLedger(
  tx: Transaction,
  tenantId: string,
  admission: {
    id: string;
    branchId: string;
    joinedOn: string;
    agreedFee: string | number;
    discountAmount: string | number;
  },
) {
  const existing = await tx.orm.public.LedgerEntry.where({
    tenantId,
    admissionId: admission.id,
    kind: 'charge',
  }).first();
  if (existing) return;

  await tx.orm.public.LedgerEntry.create({
    tenantId,
    code: await nextCode(tx, tenantId, 'ledger'),
    branchId: admission.branchId,
    admissionId: admission.id,
    kind: 'charge',
    amount: money(Number(admission.agreedFee)),
    date: admission.joinedOn,
    mode: 'cash',
    note: 'Course fee',
    reference: '',
  });

  const discount = Number(admission.discountAmount);
  if (discount > 0) {
    await tx.orm.public.LedgerEntry.create({
      tenantId,
      code: await nextCode(tx, tenantId, 'ledger'),
      branchId: admission.branchId,
      admissionId: admission.id,
      kind: 'discount',
      amount: money(discount),
      date: admission.joinedOn,
      mode: 'cash',
      note: 'Admission discount',
      reference: '',
    });
  }
}