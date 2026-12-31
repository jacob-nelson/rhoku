"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type AppColumn } from "@/components/data-table";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/period-filter";
import { AccessDenied, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadCsv } from "@/lib/csv";
import { inPeriod, periodBounds, type Period } from "@/lib/dates";
import { formatDate, formatInr } from "@/lib/format";
import { accessLevel, canExport } from "@/lib/permissions";
import { admissionFeeSummary, feeAgeBucket, lastPaymentDate, paymentRows, studentForAdmission } from "@/lib/records";
import { useAcademy } from "@/lib/store";

export function ReportsScreen() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "reports", data.permissions) : "none";
  const [period, setPeriod] = useState<Period>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tab, setTab] = useState("collections");
  const [query, setQuery] = useState("");
  const searchPlaceholder =
    tab === "collections"
      ? "Search payments"
      : tab === "outstanding"
        ? "Search outstanding"
        : tab === "ageing"
          ? "Search ageing rows"
          : tab === "admissions"
            ? "Search admissions"
            : tab === "enquiries"
              ? "Search enquiry rows"
              : "Search placements";
  const tabHasRecords =
    tab === "collections"
      ? paymentRows(data).length > 0
      : tab === "outstanding" || tab === "ageing"
        ? data.admissions.length > 0
        : tab === "admissions"
          ? data.admissions.length > 0
          : tab === "enquiries"
            ? data.enquiries.length > 0
            : data.placements.length > 0;
  const bounds = periodBounds(period, from, to);
  const livePlan = data.plans.find((plan) => plan.id === data.tenants.find((tenant) => tenant.kind === "live")?.planId);
  const planAllowsExport = livePlan?.csvExport !== false;
  const allowed = (data.user ? canExport(data.user.role, data.exportRoles) : false) && planAllowsExport;

  const collections = useMemo(
    () =>
      paymentRows(data)
        .filter((row) => inPeriod(row.date, bounds.from, bounds.to))
        .map((row) => ({ ...row, amountLabel: formatInr(row.signedAmount) })),
    [data, bounds.from, bounds.to],
  );
  const admissions = useMemo(
    () =>
      data.admissions
        .filter((item) => inPeriod(item.joinedOn, bounds.from, bounds.to))
        .map((item) => ({
          id: item.id,
          name: studentForAdmission(data, item).name,
          course: studentForAdmission(data, item).course,
          batch: item.batch,
          joinedOn: item.joinedOn,
        })),
    [data, bounds.from, bounds.to],
  );
  const enquiriesInPeriod = useMemo(
    () => data.enquiries.filter((item) => inPeriod(item.enquiryDate, bounds.from, bounds.to)),
    [data.enquiries, bounds.from, bounds.to],
  );
  const enquiryConversion = useMemo(() => {
    const temperatures = ["Hot", "Warm", "Cold", "Not set"] as const;
    return temperatures.map((label) => {
      const rows = enquiriesInPeriod.filter((item) =>
        label === "Not set" ? !item.temperature : item.temperature === label,
      );
      const joined = rows.filter((item) => item.status === "Joined").length;
      const total = rows.length;
      const rate = total === 0 ? 0 : Math.round((joined / total) * 100);
      return { label, total, joined, rate };
    });
  }, [enquiriesInPeriod]);
  const enquiryBySource = useMemo(() => {
    const sources = [...new Set(enquiriesInPeriod.map((item) => item.source))];
    return sources.map((source) => {
      const rows = enquiriesInPeriod.filter((item) => item.source === source);
      const joined = rows.filter((item) => item.status === "Joined").length;
      const total = rows.length;
      const rate = total === 0 ? 0 : Math.round((joined / total) * 100);
      return { source, total, joined, rate };
    });
  }, [enquiriesInPeriod]);
  const outstanding = useMemo(
    () =>
      data.admissions
        .map((item) => {
          const balance = admissionFeeSummary(item).balance;
          const student = studentForAdmission(data, item);
          return {
            id: item.id,
            name: student.name,
            batch: item.batch || "—",
            course: student.course,
            balance,
            balanceLabel: formatInr(balance),
          };
        })
        .filter((row) => row.balance > 0)
        .sort((a, b) => b.balance - a.balance),
    [data],
  );
  const ageing = useMemo(
    () =>
      data.admissions
        .map((item) => {
          const bucket = feeAgeBucket(item);
          if (!bucket || bucket === "current") return null;
          const student = studentForAdmission(data, item);
          const balance = admissionFeeSummary(item).balance;
          return {
            id: item.id,
            name: student.name,
            batch: item.batch || "—",
            bucket: `${bucket}+ days`,
            lastPayment: lastPaymentDate(item) || "Never",
            balanceLabel: formatInr(balance),
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null),
    [data],
  );
  const placements = useMemo(
    () =>
      data.placements
        .filter((item) => inPeriod(item.updatedOn, bounds.from, bounds.to))
        .map((item) => {
          const admission = data.admissions.find((entry) => entry.id === item.admissionId);
          return {
            id: item.id,
            name: admission ? studentForAdmission(data, admission).name : "Unknown",
            status: item.status,
            company: item.company || "—",
            salary: item.salary || "—",
            updatedOn: item.updatedOn,
          };
        }),
    [data, bounds.from, bounds.to],
  );

  const collectionColumns = useMemo<AppColumn<(typeof collections)[number]>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Date",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
      { accessorKey: "person", header: "Person", sortFn: "text" },
      { accessorKey: "context", header: "Context", sortFn: "text" },
      {
        accessorKey: "kind",
        header: "Kind",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      { accessorKey: "mode", header: "Mode", sortFn: "text" },
      { accessorKey: "amountLabel", header: "Amount", enableSorting: false },
      { accessorKey: "receivedBy", header: "Received by", sortFn: "text" },
    ],
    [],
  );
  const admissionColumns = useMemo<AppColumn<(typeof admissions)[number]>[]>(
    () => [
      { accessorKey: "name", header: "Student", sortFn: "text" },
      { accessorKey: "course", header: "Course", sortFn: "text" },
      { accessorKey: "batch", header: "Batch", sortFn: "text" },
      {
        accessorKey: "joinedOn",
        header: "Joined",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
    ],
    [],
  );
  const outstandingColumns = useMemo<AppColumn<(typeof outstanding)[number]>[]>(
    () => [
      { accessorKey: "name", header: "Student", sortFn: "text" },
      { accessorKey: "course", header: "Course", sortFn: "text" },
      { accessorKey: "batch", header: "Batch", sortFn: "text" },
      { accessorKey: "balanceLabel", header: "Balance", enableSorting: false },
    ],
    [],
  );
  const ageingColumns = useMemo<AppColumn<(typeof ageing)[number]>[]>(
    () => [
      { accessorKey: "name", header: "Student", sortFn: "text" },
      { accessorKey: "batch", header: "Batch", sortFn: "text" },
      { accessorKey: "bucket", header: "Inactive", sortFn: "text" },
      { accessorKey: "lastPayment", header: "Last payment", sortFn: "alphanumeric" },
      { accessorKey: "balanceLabel", header: "Balance", enableSorting: false },
    ],
    [],
  );
  const placementColumns = useMemo<AppColumn<(typeof placements)[number]>[]>(
    () => [
      { accessorKey: "name", header: "Student", sortFn: "text" },
      {
        accessorKey: "status",
        header: "Status",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      { accessorKey: "company", header: "Company", sortFn: "text" },
      { accessorKey: "salary", header: "Salary", sortFn: "text" },
      {
        accessorKey: "updatedOn",
        header: "Updated",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
    ],
    [],
  );

  if (level === "none") return <AccessDenied />;

  function exportCurrent() {
    if (!allowed) return;
    if (tab === "collections") {
      downloadCsv("collections.csv", [
        ["Date", "Person", "Context", "Kind", "Mode", "Amount", "Received by"],
        ...collections.map((row) => [
          row.date,
          row.person,
          row.context,
          row.kind,
          row.mode,
          String(row.signedAmount),
          row.receivedBy,
        ]),
      ]);
    } else if (tab === "admissions") {
      downloadCsv("admissions.csv", [
        ["Student", "Course", "Batch", "Joined"],
        ...admissions.map((row) => [row.name, row.course, row.batch, row.joinedOn]),
      ]);
    } else if (tab === "outstanding") {
      downloadCsv("outstanding-fees.csv", [
        ["Student", "Course", "Batch", "Balance"],
        ...outstanding.map((row) => [row.name, row.course, row.batch, String(row.balance)]),
      ]);
    } else if (tab === "ageing") {
      downloadCsv("fee-ageing.csv", [
        ["Student", "Batch", "Inactive", "Last payment", "Balance"],
        ...ageing.map((row) => [row.name, row.batch, row.bucket, row.lastPayment, row.balanceLabel]),
      ]);
    } else if (tab === "enquiries") {
      downloadCsv("enquiry-conversion.csv", [
        ["Segment", "Enquiries", "Joined", "Conversion %"],
        ...enquiryConversion.map((row) => [row.label, String(row.total), String(row.joined), String(row.rate)]),
        [],
        ["Source", "Enquiries", "Joined", "Conversion %"],
        ...enquiryBySource.map((row) => [row.source, String(row.total), String(row.joined), String(row.rate)]),
      ]);
    } else {
      downloadCsv("placements.csv", [
        ["Student", "Status", "Company", "Salary", "Updated"],
        ...placements.map((row) => [row.name, row.status, row.company, row.salary, row.updatedOn]),
      ]);
    }
    toast.success("Export downloaded");
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Reports"
        title="Collections, admissions and placements"
        description={
          planAllowsExport
            ? "Choose a period, then export the visible rows. Export is limited to finance, management and administrators."
            : "Choose a period. This plan does not include CSV export."
        }
        actions={
          tabHasRecords ? (
            <HeaderSearch
              action={
                <Button type="button" variant="outline" disabled={!allowed} onClick={exportCurrent}>
                  Export CSV
                </Button>
              }
              value={query}
              onChange={setQuery}
              placeholder={searchPlaceholder}
            />
          ) : (
            <Button type="button" variant="outline" disabled={!allowed} onClick={exportCurrent}>
              Export CSV
            </Button>
          )
        }
      />
      <Tabs value={tab} onValueChange={setTab} className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {tabHasRecords ? (
            <PeriodFilter period={period} from={from} to={to} onPeriod={setPeriod} onFrom={setFrom} onTo={setTo} />
          ) : null}
          <TabsList>
            <TabsTrigger value="collections">Collections</TabsTrigger>
            <TabsTrigger value="outstanding">Outstanding</TabsTrigger>
            <TabsTrigger value="ageing">Ageing</TabsTrigger>
            <TabsTrigger value="admissions">Admissions</TabsTrigger>
            <TabsTrigger value="enquiries">Enquiries</TabsTrigger>
            <TabsTrigger value="placements">Placements</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="collections">
          {paymentRows(data).length === 0 ? (
            <EmptyState
              title="No collections yet"
              description="Fee payments and consultancy collections appear here after they are recorded."
            />
          ) : (
            <DataTable data={collections} columns={collectionColumns} hideSearch filter={query} />
          )}
        </TabsContent>
        <TabsContent value="outstanding">
          {outstanding.length === 0 ? (
            <EmptyState title="No outstanding balance" description="Students with a positive fee balance appear here." />
          ) : (
            <DataTable data={outstanding} columns={outstandingColumns} hideSearch filter={query} />
          )}
        </TabsContent>
        <TabsContent value="ageing">
          {ageing.length === 0 ? (
            <EmptyState
              title="No ageing rows"
              description="Students with balance and no payment in 30, 60, or 90 days appear here."
            />
          ) : (
            <DataTable data={ageing} columns={ageingColumns} hideSearch filter={query} />
          )}
        </TabsContent>
        <TabsContent value="admissions">
          {data.admissions.length === 0 ? (
            <EmptyState
              title="No admissions yet"
              description="Students appear here after they join a batch."
            />
          ) : (
            <DataTable data={admissions} columns={admissionColumns} hideSearch filter={query} />
          )}
        </TabsContent>
        <TabsContent value="enquiries">
          {data.enquiries.length === 0 ? (
            <EmptyState title="No enquiries yet" description="Conversion by temperature and source appears here." />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left">
                    <tr>
                      <th className="px-3 py-2 font-medium">Temperature</th>
                      <th className="px-3 py-2 font-medium">Enquiries</th>
                      <th className="px-3 py-2 font-medium">Joined</th>
                      <th className="px-3 py-2 font-medium">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiryConversion.map((row) => (
                      <tr key={row.label} className="border-t">
                        <td className="px-3 py-2">{row.label}</td>
                        <td className="px-3 py-2 tabular-nums">{row.total}</td>
                        <td className="px-3 py-2 tabular-nums">{row.joined}</td>
                        <td className="px-3 py-2 tabular-nums">{row.rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left">
                    <tr>
                      <th className="px-3 py-2 font-medium">Source</th>
                      <th className="px-3 py-2 font-medium">Enquiries</th>
                      <th className="px-3 py-2 font-medium">Joined</th>
                      <th className="px-3 py-2 font-medium">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiryBySource.map((row) => (
                      <tr key={row.source} className="border-t">
                        <td className="px-3 py-2">{row.source}</td>
                        <td className="px-3 py-2 tabular-nums">{row.total}</td>
                        <td className="px-3 py-2 tabular-nums">{row.joined}</td>
                        <td className="px-3 py-2 tabular-nums">{row.rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>
        <TabsContent value="placements">
          {data.placements.length === 0 ? (
            <EmptyState
              title="No placements yet"
              description="Students appear here after they join a Software Testing course."
            />
          ) : (
            <DataTable data={placements} columns={placementColumns} hideSearch filter={query} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
