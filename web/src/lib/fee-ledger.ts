import type { LedgerEntry } from "@/lib/types";

export type FeeCollectionRules = {
  minPaymentAmount: number | null;
  admissionMinimumAmount: number | null;
  clearByMode: "off" | "courseEnd" | "fixedDate";
  overpaymentPolicy: "block" | "advance";
  reminderInactiveDays: number | null;
  reminderBeforeClearByDays: number | null;
};

export const DEFAULT_FEE_COLLECTION_RULES: FeeCollectionRules = {
  minPaymentAmount: null,
  admissionMinimumAmount: null,
  clearByMode: "off",
  overpaymentPolicy: "block",
  reminderInactiveDays: null,
  reminderBeforeClearByDays: null,
};

export function parseFeeCollectionRules(raw: unknown): FeeCollectionRules {
  if (!raw || typeof raw !== "object") return DEFAULT_FEE_COLLECTION_RULES;
  const value = raw as Record<string, unknown>;
  return {
    minPaymentAmount: optionalPositive(value.minPaymentAmount),
    admissionMinimumAmount: optionalPositive(value.admissionMinimumAmount),
    clearByMode:
      value.clearByMode === "courseEnd" || value.clearByMode === "fixedDate" ? value.clearByMode : "off",
    overpaymentPolicy: value.overpaymentPolicy === "advance" ? "advance" : "block",
    reminderInactiveDays: optionalPositive(value.reminderInactiveDays),
    reminderBeforeClearByDays: optionalPositive(value.reminderBeforeClearByDays),
  };
}

export function summarizeFeeLedger(
  entries: Pick<LedgerEntry, "kind" | "amount">[],
  fallback?: { agreedFee: number; discountAmount: number },
) {
  const charges = sumKinds(entries, ["charge"]);
  const discounts = sumKinds(entries, ["discount"]);
  const payments = sumKinds(entries, ["payment"]);
  const refunds = sumKinds(entries, ["refund"]);
  const adjustments = sumKinds(entries, ["adjustment"]);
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

function sumKinds(entries: Pick<LedgerEntry, "kind" | "amount">[], kinds: string[]) {
  return roundMoney(entries.filter((entry) => kinds.includes(entry.kind)).reduce((sum, entry) => sum + entry.amount, 0));
}

function optionalPositive(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}