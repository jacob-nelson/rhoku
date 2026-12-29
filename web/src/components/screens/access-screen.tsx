"use client";

import { useMemo } from "react";
import { toast } from "sonner";

import { Facts } from "@/components/facts";
import { StaffRoles } from "@/components/screens/staff-screen";
import { DataTable, type AppColumn } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { AccessDenied, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatInr } from "@/lib/format";
import { accessLevel } from "@/lib/permissions";
import { billingLabel, formatStorage, seatsInUse, statusLabel, writesBlocked } from "@/lib/platform";
import { DEMO_PASSWORD } from "@/lib/seed";
import { useAcademy } from "@/lib/store";
import type { StaffUser } from "@/lib/types";

export function AccessScreen() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "staff", data.permissions) : "none";
  const tenant = data.tenants.find((item) => item.kind === "live");
  const plan = data.plans.find((item) => item.id === tenant?.planId);

  const columns = useMemo<AppColumn<StaffUser>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      { accessorKey: "email", header: "Email", sortFn: "text" },
      { accessorKey: "role", header: "Role", sortFn: "text" },
      {
        id: "state",
        header: "Status",
        accessorFn: (row) => (row.active ? "Active" : "Inactive"),
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      {
        id: "action",
        header: "",
        enableSorting: false,
        cell: (info) => {
          if (level !== "write" || !data.user) return null;
          const person = info.row.original;
          const locked = tenant ? writesBlocked(tenant.status) : false;
          return (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={locked}
                onClick={async (event) => {
                  event.stopPropagation();
                  const result = await data.resetStaffAccess(person.id, data.user!.name);
                  if (!result.ok) toast.error(result.message);
                  else toast.success(`Password set to ${DEMO_PASSWORD}`);
                }}
              >
                Reset password
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={locked}
                onClick={async (event) => {
                  event.stopPropagation();
                  const result = await data.setStaffActive(person.id, !person.active, data.user!.name);
                  if (!result.ok) toast.error(result.message);
                  else toast.success(person.active ? "Login deactivated" : "Login restored");
                }}
              >
                {person.active ? "Deactivate" : "Restore"}
              </Button>
            </div>
          );
        },
      },
    ],
    [data, level, tenant],
  );

  if (level === "none" || !data.user) return <AccessDenied />;

  const used = data.staff.filter((person) => person.active).length;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Access"
        title="Who can sign in"
        description="One login per person. Deactivate a login to stop sign-in. The role matrix below is this academy's."
      />
      {tenant && plan ? (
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
                  value: `${formatStorage(tenant.storageMb)} of ${formatStorage(plan.storageMb)}`,
                },
                { label: "CSV export", value: plan.csvExport ? "Included" : "Not on this plan" },
                {
                  label: "Price",
                  value: `${formatInr(plan.priceInr)} / ${billingLabel(plan)}`,
                },
                ...(tenant.trialEnds ? [{ label: "Trial ends", value: formatDate(tenant.trialEnds) }] : []),
                ...(tenant.graceUntil ? [{ label: "Grace until", value: formatDate(tenant.graceUntil) }] : []),
              ]}
            />
          </CardContent>
        </Card>
      ) : null}
      {data.staff.length === 0 ? (
        <EmptyState
          title="No logins yet"
          description="Onboard staff to give them a desk login."
        />
      ) : (
        <DataTable data={data.staff} columns={columns} searchPlaceholder="Search logins" />
      )}
      <StaffRoles />
    </div>
  );
}
