"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type AppColumn } from "@/components/data-table";
import { OptionSelect } from "@/components/forms/option-select";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { AccessDenied, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatPhone } from "@/lib/format";
import { accessLevel } from "@/lib/permissions";
import { useAcademy } from "@/lib/store";
import { ENQUIRY_STATUSES, type Enquiry } from "@/lib/types";

export function EnquiriesScreen() {
  const { enquiries, courses, user, permissions } = useAcademy();
  const [status, setStatus] = useState("all");
  const [course, setCourse] = useState("all");
  const [query, setQuery] = useState("");
  const level = user ? accessLevel(user.role, "enquiries", permissions) : "none";

  const rows = useMemo(
    () =>
      enquiries.filter(
        (enquiry) =>
          (status === "all" || enquiry.status === status) &&
          (course === "all" || enquiry.course === course),
      ),
    [enquiries, status, course],
  );

  const columns = useMemo<AppColumn<Enquiry>[]>(
    () => [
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
        id: "group",
        header: "Group",
        accessorFn: (row) => (row.groupAdded ? "Added" : "Not added"),
        sortFn: "text",
      },
      {
        accessorKey: "status",
        header: "Status",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
      {
        accessorKey: "followUpDate",
        header: "Follow-up",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue() ?? "")),
      },
      {
        accessorKey: "nextActionDate",
        header: "Next action",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue() ?? "")),
      },
    ],
    [courses],
  );

  if (level === "none") return <AccessDenied />;

  const canWrite = level === "write";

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

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Enquiries"
        title="Enquiry register"
        description="Search by student, phone, course or status. Open a student to follow up or mark them Joined."
        actions={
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
        }
      />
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
        initialSorting={[{ id: "enquiryDate", desc: true }]}
      />
    </div>
  );
}
