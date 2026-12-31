"use client";

import Link from "next/link";
import { useMemo } from "react";
import { toast } from "sonner";

import { AuditTrail } from "@/components/screens/audit-trail";
import { DataTable, type AppColumn } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { EmptyState, MissingRecord } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { writesBlocked, type TenantLogin } from "@/lib/platform";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import { useAcademy } from "@/lib/store";

export function PlatformSupportScreen({ id, section }: { id: string; section: "access" | "audit" }) {
  const data = useAcademy();
  const tenant = data.tenants.find((item) => item.id === id || item.slug === id);
  const open = Boolean(data.support && tenant && (data.support.tenantId === tenant.id || data.support.tenantId === tenant.slug));

  const columns = useMemo<AppColumn<TenantLogin>[]>(() => {
    if (!tenant) return [];
    const locked = writesBlocked(tenant.status);
    return [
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
          if (!open) return null;
          const person = info.row.original;
          return (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={locked}
                onClick={async (event) => {
                  event.stopPropagation();
                  const result = await data.resetTenantAdmin(tenant.id);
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
                  const result = await data.setTenantLoginActive(tenant.id, person.id, !person.active);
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
    ];
  }, [data, open, tenant]);

  if (!tenant) return <MissingRecord href="/platform/academies" label="Back to academies" />;

  if (tenant.kind === "live") {
    return (
      <div className="mx-auto grid w-full max-w-xl gap-4 py-10">
        <PageHeader
          eyebrow="Support"
          title={tenant.name}
          description="This academy opens on its own desk. Access and audit there include the support label."
        />
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/staff/roles">Open access</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/audit">Open audit</Link>
          </Button>
        </div>
      </div>
    );
  }

  const sections = [
    { href: `/platform/support/${tenant.id}/access`, label: "Access", current: section === "access" },
    { href: `/platform/support/${tenant.id}/audit`, label: "Audit", current: section === "audit" },
  ];

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Support"
        title={tenant.name}
        description={
          open
            ? "You are inside this academy as platform support. Its students and fees are not on this screen."
            : "Enter the academy from its platform page to open a support session."
        }
        actions={
          open ? null : (
            <Button asChild variant="outline">
              <Link href={`/platform/academies/${tenant.id}`}>Back to the academy</Link>
            </Button>
          )
        }
      />
      <nav aria-label="Academy sections" className="flex gap-1 border-b">
        {sections.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.current ? "page" : undefined}
            className={cn(
              "border-b-2 px-3 py-2 text-sm font-medium",
              item.current ? "border-foreground text-foreground" : "border-transparent text-muted-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {section === "access" ? (
        tenant.logins.length === 0 ? (
          <EmptyState
            title="No logins yet"
            description="This academy has no staff logins on the support desk."
          />
        ) : (
          <DataTable data={tenant.logins} columns={columns} searchPlaceholder="Search logins" />
        )
      ) : (
        <AuditTrail events={tenant.audit} bare />
      )}
    </div>
  );
}
