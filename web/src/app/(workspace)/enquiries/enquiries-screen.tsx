"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { EnquiryTemperaturePill } from "@/components/enquiry-temperature-pill";
import { DataTable, type AppColumn } from "@/components/data-table";
import { OptionSelect } from "@/components/forms/option-select";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { AccessDenied, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatPhone } from "@/lib/format";
import { enquiryFollowUpDue } from "@/lib/lead-temperature";
import { accessLevel } from "@/lib/permissions";
import { isOpenEnquiry } from "@/lib/records";
import { useAcademy } from "@/lib/store";
import { ENQUIRY_STATUSES, ENQUIRY_TEMPERATURES, type Enquiry, type EnquiryTemperature } from "@/lib/types";
import { cn } from "@/lib/utils";

type TemperatureFilter = "all" | EnquiryTemperature;
type ViewMode = "list" | "board";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function sortEnquiries(a: Enquiry, b: Enquiry, today: string) {
  const rank = (item: Enquiry) => {
    const due = enquiryFollowUpDue(item);
    const overdueHot = item.temperature === "Hot" && due && due <= today;
    if (overdueHot) return 0;
    if (item.temperature === "Hot") return 1;
    if (item.temperature === "Warm") return 2;
    if (item.temperature === "Cold") return 3;
    return 4;
  };
  const byRank = rank(a) - rank(b);
  if (byRank !== 0) return byRank;
  const dueA = enquiryFollowUpDue(a);
  const dueB = enquiryFollowUpDue(b);
  if (dueA && dueB) return dueA.localeCompare(dueB);
  return b.enquiryDate.localeCompare(a.enquiryDate);
}

export function EnquiriesScreen() {
  const data = useAcademy();
  const { enquiries, courses, user, permissions } = data;
  const [status, setStatus] = useState("all");
  const [course, setCourse] = useState("all");
  const [temperature, setTemperature] = useState<TemperatureFilter>("all");
  const [view, setView] = useState<ViewMode>("list");
  const [query, setQuery] = useState("");
  const today = todayIso();
  const level = user ? accessLevel(user.role, "enquiries", permissions) : "none";

  const openEnquiries = useMemo(() => enquiries.filter((item) => isOpenEnquiry(item.status)), [enquiries]);

  const temperatureCounts = useMemo(() => {
    const counts: Record<EnquiryTemperature, number> = { Hot: 0, Warm: 0, Cold: 0 };
    for (const item of openEnquiries) {
      if (item.temperature) counts[item.temperature] += 1;
    }
    return counts;
  }, [openEnquiries]);

  const rows = useMemo(() => {
    const filtered = enquiries.filter(
      (enquiry) =>
        (status === "all" || enquiry.status === status) &&
        (course === "all" || enquiry.course === course) &&
        (temperature === "all" || enquiry.temperature === temperature),
    );
    return [...filtered].sort((a, b) => sortEnquiries(a, b, today));
  }, [enquiries, status, course, temperature, today]);

  const canWrite = level === "write";

  const columns = useMemo<AppColumn<Enquiry>[]>(
    () => [
      {
        id: "temperature",
        header: "Temp",
        accessorFn: (row) => row.temperature,
        enableSorting: false,
        cell: (info) => {
          const enquiry = info.row.original;
          return (
            <div className="flex flex-col gap-1">
              <EnquiryTemperaturePill
                value={enquiry.temperature}
                disabled={!canWrite}
                onPick={
                  canWrite
                    ? async (pick) => {
                        await data.setEnquiryTemperature(enquiry.id, pick, undefined, user!.name);
                        toast.success(`Marked ${enquiry.studentName} as ${pick}`);
                      }
                    : undefined
                }
              />
              {enquiry.suggestCooling ? (
                <span className="text-[10px] font-medium text-amber-800">Suggest warm</span>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: "enquiryDate",
        header: "Date",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
      {
        accessorKey: "studentName",
        header: "Student",
        sortFn: "text",
        cell: (info) => (
          <Link
            href={`/enquiries/${info.row.original.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {String(info.getValue())}
          </Link>
        ),
      },
      {
        accessorKey: "contact",
        header: "Contact",
        enableSorting: false,
        cell: (info) => formatPhone(String(info.getValue())),
      },
      {
        accessorKey: "course",
        header: "Course",
        sortFn: "text",
        cell: (info) => {
          const name = String(info.getValue());
          const offering = courses.find((item) => item.name === name);
          if (!offering) return name;
          return (
            <Link href={`/courses/${offering.id}`} className="underline-offset-4 hover:underline">
              {name}
            </Link>
          );
        },
      },
      { accessorKey: "source", header: "Source", sortFn: "text" },
      {
        accessorKey: "status",
        header: "Status",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      {
        id: "followUp",
        header: "Follow-up",
        accessorFn: (row) => enquiryFollowUpDue(row),
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue() ?? "")),
      },
    ],
    [canWrite, courses, data, user],
  );

  if (level === "none") return <AccessDenied />;

  if (enquiries.length === 0) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <PageHeader
          eyebrow="Enquiries"
          title="Enquiry register"
          description="Student conversations, follow-ups, and joining start here."
        />
        <EmptyState
          title="No enquiries yet"
          description="Add the first student conversation to start follow-ups and mark them Joined."
          action={
            canWrite ? (
              <Button asChild className="w-fit">
                <Link href="/enquiries/new">New enquiry</Link>
              </Button>
            ) : null
          }
        />
      </div>
    );
  }

  const temperatureChips: Array<{ value: TemperatureFilter; label: string }> = [
    { value: "all", label: `All open (${openEnquiries.length})` },
    ...ENQUIRY_TEMPERATURES.map((item) => ({
      value: item,
      label: `${item} (${temperatureCounts[item]})`,
    })),
  ];

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Enquiries"
        title="Enquiry register"
        description="Hot, warm and cold are separate from status. Overdue hot leads stay at the top."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canWrite ? (
              <Button variant="outline" asChild>
                <Link href="/enquiries/settings">Lead temperature</Link>
              </Button>
            ) : null}
            <HeaderSearch
              action={
                canWrite ? (
                  <Button asChild>
                    <Link href="/enquiries/new">New enquiry</Link>
                  </Button>
                ) : null
              }
              value={query}
              onChange={setQuery}
              placeholder="Search enquiries"
            />
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {temperatureChips.map((chip) => (
          <Button
            key={chip.value}
            type="button"
            size="sm"
            variant={temperature === chip.value ? "default" : "outline"}
            onClick={() => setTemperature(chip.value)}
          >
            {chip.label}
          </Button>
        ))}
        <span className="flex-1" />
        <Button type="button" size="sm" variant={view === "list" ? "secondary" : "outline"} onClick={() => setView("list")}>
          List
        </Button>
        <Button type="button" size="sm" variant={view === "board" ? "secondary" : "outline"} onClick={() => setView("board")}>
          Board
        </Button>
      </div>

      {view === "board" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {ENQUIRY_TEMPERATURES.map((lane) => (
            <Card key={lane}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  {lane}
                  <EnquiryTemperaturePill value={lane} />
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2">
                {rows
                  .filter((item) => item.temperature === lane)
                  .map((enquiry) => (
                    <Link
                      key={enquiry.id}
                      href={`/enquiries/${enquiry.id}`}
                      className={cn(
                        "rounded-lg border bg-card p-3 text-sm shadow-sm transition hover:border-primary/40",
                        enquiry.suggestCooling && "border-amber-300 bg-amber-50/50",
                      )}
                    >
                      <span className="font-medium">{enquiry.studentName}</span>
                      <span className="mt-1 block text-muted-foreground">
                        {enquiry.course} · follow-up {formatDate(enquiryFollowUpDue(enquiry)) || "not set"}
                      </span>
                      {enquiry.suggestCooling ? (
                        <span className="mt-1 block text-xs font-medium text-amber-900">No hot activity — suggest warm</span>
                      ) : null}
                    </Link>
                  ))}
                {rows.filter((item) => item.temperature === lane).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No {lane.toLowerCase()} leads in this filter.</p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          hideSearch
          filter={query}
          toolbar={
            <div className="ml-auto flex flex-wrap justify-end gap-2">
              <OptionSelect
                className="w-44"
                value={status}
                onChange={setStatus}
                options={[{ value: "all", label: "All statuses" }, ...ENQUIRY_STATUSES]}
              />
              <OptionSelect
                className="w-56"
                value={course}
                onChange={setCourse}
                options={[
                  { value: "all", label: "All courses" },
                  ...courses.map((item) => item.name),
                ]}
              />
            </div>
          }
          initialSorting={[{ id: "followUp", desc: false }]}
        />
      )}
    </div>
  );
}