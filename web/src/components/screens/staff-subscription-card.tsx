"use client";

import { Facts } from "@/components/facts";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import {
  formatPlanPrices,
  formatPlanStorage,
  formatStorage,
  seatsInUse,
  statusLabel,
} from "@/lib/platform";
import { useAcademy } from "@/lib/store";

export function StaffSubscriptionCard() {
  const data = useAcademy();
  const tenant = data.tenants.find((item) => item.kind === "live");
  const plan = data.plans.find((item) => item.id === tenant?.planId);
  if (!tenant || !plan) return null;

  const used = data.staff.filter((person) => person.active).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription</CardTitle>
        <CardDescription>
          {plan.named ? "Named subscription for this academy." : "The plan this academy is on."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Facts
          items={[
            { label: "Plan", value: plan.name },
            { label: "Status", value: <StatusBadge value={statusLabel(tenant.status)} /> },
            {
              label: "Staff seats",
              value: `${seatsInUse(tenant, used)} of ${plan.staffSeats}`,
            },
            {
              label: "Storage",
              value: `${formatStorage(tenant.storageMb)} of ${formatPlanStorage(plan.storageGb)}`,
            },
            { label: "CSV export", value: plan.csvExport ? "Included" : "Not on this plan" },
            {
              label: "Price",
              value: formatPlanPrices(plan),
            },
            ...(tenant.trialEnds ? [{ label: "Trial ends", value: formatDate(tenant.trialEnds) }] : []),
            ...(tenant.graceUntil ? [{ label: "Grace until", value: formatDate(tenant.graceUntil) }] : []),
          ]}
        />
      </CardContent>
    </Card>
  );
}