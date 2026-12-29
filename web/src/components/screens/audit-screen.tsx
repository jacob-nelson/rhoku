"use client";

import { useMemo, useState } from "react";

import { DataTable, type AppColumn } from "@/components/data-table";
import { OptionSelect } from "@/components/forms/option-select";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { AccessDenied, EmptyState } from "@/components/states";
import { formatDateTime } from "@/lib/format";
import { accessLevel } from "@/lib/permissions";
import { useAcademy } from "@/lib/store";
import type { AuditEvent } from "@/lib/types";

export function AuditTrail({
  events,
  eyebrow = "Audit",
  title = "Audit trail",
  description = "Who changed what, including fee corrections. New entries from this session appear at the top.",
  bare = false,
}: {
  events: AuditEvent[];
  eyebrow?: string;
  title?: string;
  description?: string;
  bare?: boolean;
}) {
  const [module, setModule] = useState("all");
  const [query, setQuery] = useState("");
  const modules = useMemo(
    () => ["all", ...Array.from(new Set(events.map((event) => event.module)))],
    [events],
  );
  const rows = events.filter((event) => module === "all" || event.module === module);

  const columns = useMemo<AppColumn<AuditEvent>[]>(
    () => [
      {
        accessorKey: "at",
        header: "When",
        sortFn: "alphanumeric",
        cell: (info) => formatDateTime(String(info.getValue())),
      },
      { accessorKey: "actor", header: "Who", sortFn: "text" },
      { accessorKey: "module", header: "Module", sortFn: "text" },
      { accessorKey: "action", header: "Action", sortFn: "text" },
      { accessorKey: "detail", header: "Detail", sortFn: "text" },
    ],
    [],
  );

  if (events.length === 0) {
    return (
      <div className={bare ? "grid gap-4" : "mx-auto grid w-full max-w-6xl gap-6"}>
        {bare ? null : (
          <PageHeader eyebrow={eyebrow} title={title} description={description} />
        )}
        <EmptyState
          title="No audit entries yet"
          description="Changes made on this desk appear here with who did them and when."
        />
      </div>
    );
  }

  return (
    <div className={bare ? "grid gap-4" : "mx-auto grid w-full max-w-6xl gap-6"}>
      {bare ? null : (
        <PageHeader
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={<HeaderSearch value={query} onChange={setQuery} placeholder="Search the trail" />}
        />
      )}
      <DataTable
        data={rows}
        columns={columns}
        hideSearch={!bare}
        filter={bare ? undefined : query}
        searchPlaceholder="Search the trail"
        initialSorting={[{ id: "at", desc: true }]}
        toolbar={
          <div className="ml-auto">
            <OptionSelect
              className="w-56"
              value={module}
              onChange={setModule}
              options={modules.map((item) => ({
                value: item,
                label: item === "all" ? "All modules" : item,
              }))}
            />
          </div>
        }
      />
    </div>
  );
}

export function AuditScreen() {
  const { audit, user, permissions } = useAcademy();
  const level = user ? accessLevel(user.role, "audit", permissions) : "none";
  if (level === "none") return <AccessDenied />;
  return <AuditTrail events={audit} />;
}
