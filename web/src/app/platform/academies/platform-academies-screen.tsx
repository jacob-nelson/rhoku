"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { DataTable, type AppColumn } from "@/components/data-table";
import { OptionSelect } from "@/components/forms/option-select";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { formatPlanStorage, formatStorage, seatsInUse, statusLabel, SUBSCRIPTION_STATUSES, type TenantAccount } from "@/lib/platform";
import { useAcademy } from "@/lib/store";

export function PlatformAcademiesScreen() {
  const { tenants, plans, staff } = useAcademy();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const activeStaff = staff.filter((person) => person.active).length;
  const rows = tenants.filter((tenant) => status === "all" || tenant.status === status);

  const columns = useMemo<AppColumn<TenantAccount>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Academy",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      { accessorKey: "slug", header: "Slug", sortFn: "text" },
      {
        id: "status",
        header: "Status",
        accessorFn: (row) => statusLabel(row.status),
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      {
        id: "plan",
        header: "Plan",
        accessorFn: (row) => plans.find((plan) => plan.id === row.planId)?.name ?? "—",
        sortFn: "text",
      },
      {
        id: "seats",
        header: "Seats",
        accessorFn: (row) => seatsInUse(row, activeStaff),
        sortFn: "basic",
        cell: (info) => {
          const tenant = info.row.original;
          const plan = plans.find((item) => item.id === tenant.planId);
          return `${seatsInUse(tenant, activeStaff)} of ${plan?.staffSeats ?? "—"}`;
        },
      },
      {
        id: "storage",
        header: "Storage",
        accessorFn: (row) => row.storageMb,
        sortFn: "basic",
        cell: (info) => {
          const tenant = info.row.original;
          const plan = plans.find((item) => item.id === tenant.planId);
          return `${formatStorage(tenant.storageMb)} of ${formatPlanStorage(plan?.storageGb ?? 0)}`;
        },
      },
    ],
    [activeStaff, plans],
  );

  if (tenants.length === 0) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <PageHeader
          eyebrow="Academies"
          title="Academies"
          description="Status, plan, seats in use, and storage. Open an academy to change the subscription or enter it for support."
        />
        <EmptyState
          title="No academies yet"
          description="Create the first academy to provision a desk, plan, and administrator login."
          action={
            <Button asChild className="w-fit">
              <Link href="/platform/academies/new">Create academy</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Academies"
        title="Academies"
        description="Status, plan, seats in use, and storage. Open an academy to change the subscription or enter it for support."
        actions={
          <HeaderSearch
            action={
              <Button asChild>
                <Link href="/platform/academies/new">Create academy</Link>
              </Button>
            }
            value={query}
            onChange={setQuery}
            placeholder="Search academies"
          />
        }
      />
      <DataTable
        data={rows}
        columns={columns}
        hideSearch
        filter={query}
        onRowClick={(tenant) => router.push(`/platform/academies/${tenant.id}`)}
        toolbar={
          <div className="ml-auto">
            <OptionSelect
              className="w-48"
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: "All statuses" },
                ...SUBSCRIPTION_STATUSES.map((item) => ({ value: item, label: statusLabel(item) })),
              ]}
            />
          </div>
        }
      />
    </div>
  );
}
