import { formatInr } from "@/lib/format";
import type { AuditEvent } from "@/lib/types";

export const SUBSCRIPTION_STATUSES = ["trial", "active", "past-due", "suspended", "cancelled"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const PLAN_MODULES = [
  { id: "enquiries", label: "Enquiries" },
  { id: "admissions", label: "Admissions and collections" },
  { id: "expenses", label: "Expenses" },
  { id: "placements", label: "Internal placements" },
  { id: "consultancy", label: "Consultancy" },
  { id: "reports", label: "Reports" },
  { id: "staff", label: "Staff access" },
  { id: "audit", label: "Audit trail" },
] as const;

export type PlanModule = (typeof PLAN_MODULES)[number]["id"];

export interface CatalogPlan {
  id: string;
  name: string;
  summary: string;
  modules: PlanModule[];
  staffSeats: number;
  storageGb: number;
  csvExport: boolean;
  priceInr: number;
  priceAnnualInr: number;
  named: boolean;
}

export interface PlatformOperator {
  id: string;
  name: string;
  email: string;
  active: boolean;
  password: string;
}

export interface TenantLogin {
  id: string;
  name: string;
  email: string;
  role: "Administrator";
  active: boolean;
}

export interface TenantAccount {
  id: string;
  name: string;
  slug: string;
  kind: "live" | "record";
  planId: string;
  status: SubscriptionStatus;
  startedOn: string;
  trialEnds: string;
  graceUntil: string;
  storageMb: number;
  seatsUsed: number;
  adminName: string;
  adminEmail: string;
  logins: TenantLogin[];
  audit: AuditEvent[];
}

export interface SupportSession {
  operatorId: string;
  operatorName: string;
  operatorEmail: string;
  tenantId: string;
  startedAt: string;
}

export const PLATFORM_ACCOUNTS = [
  {
    name: "Devika Rao",
    email: "platform@rhoku.app",
    role: "Platform admin",
  },
];

export function statusLabel(status: SubscriptionStatus) {
  switch (status) {
    case "trial":
      return "Trial";
    case "active":
      return "Active";
    case "past-due":
      return "Past due";
    case "suspended":
      return "Suspended";
    case "cancelled":
      return "Cancelled";
  }
}

export function writesBlocked(status: SubscriptionStatus) {
  return status === "suspended" || status === "cancelled";
}

export function formatStorage(mb: number) {
  if (mb >= 1024) {
    const gb = mb / 1024;
    const digits = gb >= 10 ? 0 : 1;
    return `${gb.toFixed(digits)} GB`;
  }
  return `${mb} MB`;
}

export function formatPlanStorage(gb: number) {
  return `${gb} GB`;
}

export function planStorageMb(gb: number) {
  return gb * 1024;
}

export function formatPlanPrices(plan: Pick<CatalogPlan, "priceInr" | "priceAnnualInr">) {
  return `${formatInr(plan.priceInr)} / month · ${formatInr(plan.priceAnnualInr)} / year`;
}

export function moduleLabel(id: PlanModule) {
  return PLAN_MODULES.find((item) => item.id === id)?.label ?? id;
}

export function seatsInUse(tenant: TenantAccount, activeStaff: number) {
  return tenant.kind === "live" ? activeStaff : tenant.seatsUsed;
}

export function subscriptionChangeDetail(
  before: TenantAccount,
  after: Pick<TenantAccount, "planId" | "status" | "trialEnds" | "graceUntil">,
  plans: readonly CatalogPlan[],
) {
  const planName = (id: string) => plans.find((plan) => plan.id === id)?.name ?? id;
  const parts: string[] = [];
  if (before.planId !== after.planId) parts.push(`Plan ${planName(before.planId)} → ${planName(after.planId)}`);
  if (before.status !== after.status) {
    parts.push(`Status ${statusLabel(before.status)} → ${statusLabel(after.status)}`);
  }
  if (before.trialEnds !== after.trialEnds) {
    parts.push(`Trial end ${before.trialEnds || "blank"} → ${after.trialEnds || "blank"}`);
  }
  if (before.graceUntil !== after.graceUntil) {
    parts.push(`Grace until ${before.graceUntil || "blank"} → ${after.graceUntil || "blank"}`);
  }
  return parts.join(". ");
}
