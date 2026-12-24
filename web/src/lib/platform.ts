import { DEMO_PASSWORD } from "@/lib/seed";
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
export type BillingPeriod = "month" | "year";

export interface CatalogPlan {
  id: string;
  name: string;
  summary: string;
  modules: PlanModule[];
  staffSeats: number;
  storageMb: number;
  csvExport: boolean;
  priceInr: number;
  billingPeriod: BillingPeriod;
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

export const LIVE_TENANT_ID = "TNT-0001";

export const PLATFORM_ACCOUNTS = [
  {
    name: "Devika Rao",
    email: "platform@rhoku.app",
    role: "Platform admin",
  },
];

const BASE_MODULES: PlanModule[] = ["enquiries", "admissions", "expenses", "reports", "staff", "audit"];
const PLUS_MODULES: PlanModule[] = [...BASE_MODULES, "placements", "consultancy"];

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

export function billingLabel(plan: Pick<CatalogPlan, "billingPeriod">) {
  return plan.billingPeriod === "year" ? "year" : "month";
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

export function seedPlatform(): {
  operators: PlatformOperator[];
  plans: CatalogPlan[];
  tenants: TenantAccount[];
  platformAudit: AuditEvent[];
} {
  const plans: CatalogPlan[] = [
    {
      id: "PLN-0001",
      name: "Desk",
      summary: "Enquiries, admissions, expenses, and reports for a small academy.",
      modules: BASE_MODULES,
      staffSeats: 8,
      storageMb: 2048,
      csvExport: false,
      priceInr: 8000,
      billingPeriod: "month",
      named: false,
    },
    {
      id: "PLN-0002",
      name: "Desk Plus",
      summary: "Adds internal placements, consultancy, and CSV export.",
      modules: PLUS_MODULES,
      staffSeats: 20,
      storageMb: 10240,
      csvExport: true,
      priceInr: 15000,
      billingPeriod: "month",
      named: false,
    },
    {
      id: "PLN-0003",
      name: "Tech Masters agreement",
      summary: "Named subscription for the first academy, on the signed commercial terms.",
      modules: PLUS_MODULES,
      staffSeats: 25,
      storageMb: 20480,
      csvExport: true,
      priceInr: 25000,
      billingPeriod: "month",
      named: true,
    },
  ];

  const tenants: TenantAccount[] = [
    {
      id: LIVE_TENANT_ID,
      name: "Tech Masters",
      slug: "tech-masters",
      kind: "live",
      planId: "PLN-0003",
      status: "active",
      startedOn: "2026-11-07",
      trialEnds: "",
      graceUntil: "",
      storageMb: 840,
      seatsUsed: 0,
      adminName: "Anjali Menon",
      adminEmail: "admin@gotechmasters.com",
      logins: [],
      audit: [],
    },
    {
      id: "TNT-0002",
      name: "Northstar Academy",
      slug: "northstar",
      kind: "record",
      planId: "PLN-0001",
      status: "trial",
      startedOn: "2026-12-08",
      trialEnds: "2027-01-12",
      graceUntil: "",
      storageMb: 18,
      seatsUsed: 1,
      adminName: "Nisha Thomas",
      adminEmail: "nisha@northstar.example",
      logins: [
        {
          id: "ADM-0001",
          name: "Nisha Thomas",
          email: "nisha@northstar.example",
          role: "Administrator",
          active: true,
        },
      ],
      audit: [
        {
          id: "TAU-0001",
          at: "2026-12-08T04:10:00.000Z",
          actor: "Devika Rao",
          module: "Access",
          action: "Academy created",
          detail: "Northstar Academy opened on the Desk plan. Trial ends 12 Jan 2027. Administrator Nisha Thomas.",
        },
      ],
    },
    {
      id: "TNT-0003",
      name: "Harbour Coaching",
      slug: "harbour",
      kind: "record",
      planId: "PLN-0002",
      status: "past-due",
      startedOn: "2026-09-01",
      trialEnds: "",
      graceUntil: "2026-12-22",
      storageMb: 3400,
      seatsUsed: 6,
      adminName: "Joseph Mathew",
      adminEmail: "joseph@harbour.example",
      logins: [
        {
          id: "ADM-0001",
          name: "Joseph Mathew",
          email: "joseph@harbour.example",
          role: "Administrator",
          active: true,
        },
      ],
      audit: [
        {
          id: "TAU-0002",
          at: "2026-12-12T05:00:00.000Z",
          actor: "Devika Rao",
          module: "Subscription",
          action: "Status changed",
          detail: "Status Active → Past due. Grace until 22 Dec 2026.",
        },
        {
          id: "TAU-0001",
          at: "2026-09-01T04:00:00.000Z",
          actor: "Devika Rao",
          module: "Access",
          action: "Academy created",
          detail: "Harbour Coaching opened on Desk Plus. Administrator Joseph Mathew.",
        },
      ],
    },
    {
      id: "TNT-0004",
      name: "Lotus Institute",
      slug: "lotus",
      kind: "record",
      planId: "PLN-0001",
      status: "suspended",
      startedOn: "2026-06-15",
      trialEnds: "",
      graceUntil: "",
      storageMb: 220,
      seatsUsed: 3,
      adminName: "Fathima Rahman",
      adminEmail: "fathima@lotus.example",
      logins: [
        {
          id: "ADM-0001",
          name: "Fathima Rahman",
          email: "fathima@lotus.example",
          role: "Administrator",
          active: true,
        },
      ],
      audit: [
        {
          id: "TAU-0002",
          at: "2026-12-01T06:20:00.000Z",
          actor: "Devika Rao",
          module: "Subscription",
          action: "Academy suspended",
          detail: "Staff cannot change records. The administrator can sign in to review the subscription.",
        },
        {
          id: "TAU-0001",
          at: "2026-06-15T04:00:00.000Z",
          actor: "Devika Rao",
          module: "Access",
          action: "Academy created",
          detail: "Lotus Institute opened on the Desk plan. Administrator Fathima Rahman.",
        },
      ],
    },
  ];

  return {
    operators: [
      {
        id: "OPR-0001",
        name: "Devika Rao",
        email: "platform@rhoku.app",
        active: true,
        password: DEMO_PASSWORD,
      },
      {
        id: "OPR-0002",
        name: "Arun Shah",
        email: "billing@rhoku.app",
        active: false,
        password: DEMO_PASSWORD,
      },
    ],
    plans,
    tenants,
    platformAudit: [
      {
        id: "PAU-0009",
        at: "2026-12-10T06:40:00.000Z",
        actor: "Devika Rao",
        module: "Support",
        action: "Support session ended",
        detail: "Devika Rao signed out of Tech Masters. The session was labelled as support.",
      },
      {
        id: "PAU-0008",
        at: "2026-12-10T06:15:00.000Z",
        actor: "Devika Rao",
        module: "Support",
        action: "Support session started",
        detail: "Devika Rao entered Tech Masters as the tenant administrator. The session is labelled as support.",
      },
      {
        id: "PAU-0007",
        at: "2026-12-01T06:20:00.000Z",
        actor: "Devika Rao",
        module: "Subscription",
        action: "Academy suspended",
        detail: "Lotus Institute is suspended.",
      },
      {
        id: "PAU-0006",
        at: "2026-12-12T05:00:00.000Z",
        actor: "Devika Rao",
        module: "Subscription",
        action: "Status changed",
        detail: "Harbour Coaching is past due. Grace until 22 Dec 2026.",
      },
      {
        id: "PAU-0005",
        at: "2026-09-01T04:00:00.000Z",
        actor: "Devika Rao",
        module: "Academies",
        action: "Academy created",
        detail: "Harbour Coaching on Desk Plus. Administrator Joseph Mathew.",
      },
      {
        id: "PAU-0004",
        at: "2026-06-15T04:00:00.000Z",
        actor: "Devika Rao",
        module: "Academies",
        action: "Academy created",
        detail: "Lotus Institute on Desk. Administrator Fathima Rahman.",
      },
      {
        id: "PAU-0003",
        at: "2026-12-08T04:10:00.000Z",
        actor: "Devika Rao",
        module: "Academies",
        action: "Academy created",
        detail: "Northstar Academy on Desk, trial until 12 Jan 2027. Administrator Nisha Thomas.",
      },
      {
        id: "PAU-0002",
        at: "2026-11-07T04:30:00.000Z",
        actor: "Devika Rao",
        module: "Academies",
        action: "Academy created",
        detail: "Tech Masters opened on the Tech Masters agreement. Administrator Anjali Menon.",
      },
      {
        id: "PAU-0001",
        at: "2026-11-01T04:00:00.000Z",
        actor: "Devika Rao",
        module: "Plans",
        action: "Catalog saved",
        detail: "Desk, Desk Plus, and the Tech Masters agreement are on the catalog.",
      },
    ],
  };
}
