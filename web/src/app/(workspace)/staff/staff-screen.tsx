"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { DataTable, type AppColumn } from "@/components/data-table";
import { EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { accessLevel } from "@/lib/permissions";
import { writesBlocked } from "@/lib/platform";
import { useAcademy } from "@/lib/store";
import { useStaffSearch } from "@/components/screens/staff-shell";
import type { StaffUser } from "@/lib/types";

export function StaffScreen() {
  const data = useAcademy();
  const { query } = useStaffSearch();
  const router = useRouter();
  const level = data.user ? accessLevel(data.user.role, "staff", data.permissions) : "none";
  const tenant = data.tenants.find((item) => item.kind === "live");
  const loginLocked = tenant ? writesBlocked(tenant.status) : false;

  const columns = useMemo<AppColumn<StaffUser>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      { accessorKey: "kind", header: "Type", sortFn: "text", cell: (info) => <StatusBadge value={String(info.getValue())} /> },
      { accessorKey: "email", header: "Email", sortFn: "text" },
      { accessorKey: "role", header: "Desk role", sortFn: "text" },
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
          return (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loginLocked}
              onClick={async (event) => {
                event.stopPropagation();
                const result = await data.setStaffActive(person.id, !person.active, data.user!.name);
                if (!result.ok) toast.error(result.message);
                else toast.success(person.active ? "Login deactivated" : "Login restored");
              }}
            >
              {person.active ? "Deactivate" : "Restore"}
            </Button>
          );
        },
      },
    ],
    [data, level, loginLocked],
  );

  if (level === "none" || !data.user) return null;

  if (data.staff.length === 0) {
    return (
      <EmptyState
        title="No staff yet"
        description="Onboard the first person to give them a login, role, and attendance."
      />
    );
  }

  return (
    <DataTable
      data={data.staff}
      columns={columns}
      filter={query}
      hideSearch
      onRowClick={(person) => router.push(`/staff/${person.id}`)}
    />
  );
}

