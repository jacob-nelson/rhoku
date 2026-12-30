"use client";

import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatStorage, planStorageMb, seatsInUse, statusLabel, type SubscriptionStatus } from "@/lib/platform";
import { useAcademy } from "@/lib/store";

export function PlatformOverviewScreen() {
  const { tenants, plans, staff } = useAcademy();
  const activeStaff = staff.filter((person) => person.active).length;
  const counts = (["trial", "active", "past-due", "suspended", "cancelled"] as SubscriptionStatus[]).map(
    (status) => ({
      status,
      label: statusLabel(status),
      count: tenants.filter((tenant) => tenant.status === status).length,
    }),
  );
  const pastDue = tenants.filter((tenant) => tenant.status === "past-due").length;
  const seats = tenants.reduce(
    (sum, tenant) => {
      const plan = plans.find((item) => item.id === tenant.planId);
      return {
        used: sum.used + seatsInUse(tenant, activeStaff),
        included: sum.included + (plan?.staffSeats ?? 0),
      };
    },
    { used: 0, included: 0 },
  );
  const storage = tenants.reduce(
    (sum, tenant) => {
      const plan = plans.find((item) => item.id === tenant.planId);
      return {
        used: sum.used + tenant.storageMb,
        included: sum.included + planStorageMb(plan?.storageGb ?? 0),
      };
    },
    { used: 0, included: 0 },
  );

  const cards = [
    { label: "Academies", value: String(tenants.length), hint: "Each academy is its own tenant" },
    { label: "Past due", value: String(pastDue), hint: "Access continues through the grace window" },
    { label: "Staff seats", value: `${seats.used} / ${seats.included}`, hint: "Active logins against plans" },
    {
      label: "Storage",
      value: formatStorage(storage.used),
      hint: `${formatStorage(storage.included)} included across plans`,
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Platform"
        title="Service overview"
        description="Academies, subscriptions, seats, and storage. Student names and fee lines stay inside each academy."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href="/platform/academies" className="block">
            <Card className="h-full transition hover:ring-foreground/20">
              <CardHeader>
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="font-heading text-3xl tabular-nums">{card.value}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">{card.hint}</CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {counts.map((item) => (
          <Card key={item.status}>
            <CardHeader>
              <CardDescription>{item.label}</CardDescription>
              <CardTitle className="font-heading text-2xl tabular-nums">{item.count}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
