"use client";

import { useMemo } from "react";
import Link from "next/link";

import { DataTable, type AppColumn } from "@/components/data-table";
import { EmptyState } from "@/components/states";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { testMarkLabel } from "@/lib/records";
import { useAcademy } from "@/lib/store";

interface StudentTestRow {
  id: string;
  date: string;
  title: string;
  batch: string;
  batchId: string;
  courseId: string;
  mark: string;
  remarks: string;
  conductor: string;
}

export function AdmissionTests({ id }: { id: string }) {
  const data = useAcademy();
  const admission = data.admissions.find((item) => item.id === id);

  const rows = useMemo<StudentTestRow[]>(() => {
    if (!admission) return [];
    return data.tests
      .flatMap((test) => {
        const result = test.results.find((item) => item.admissionId === admission.id);
        if (!result) return [];
        const batch = data.batches.find((item) => item.id === test.batchId);
        const conductor = data.staff.find((person) => person.id === test.staffId);
        return [
          {
            id: test.id,
            date: test.conductedOn,
            title: test.title,
            batch: batch?.name ?? "Batch",
            batchId: test.batchId,
            courseId: batch?.courseId ?? "",
            mark: test.status === "cancelled" ? "Cancelled" : testMarkLabel(result, test.maxMarks),
            remarks: result.remarks,
            conductor: conductor?.name ?? "Staff",
          },
        ];
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  }, [admission, data.batches, data.staff, data.tests]);

  const columns = useMemo<AppColumn<StudentTestRow>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Date",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
      {
        accessorKey: "title",
        header: "Assessment",
        sortFn: "text",
        cell: (info) => (
          <Link
            href={`/courses/assessments/${info.row.original.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {String(info.getValue())}
          </Link>
        ),
      },
      {
        accessorKey: "batch",
        header: "Batch",
        sortFn: "text",
        cell: (info) => {
          const row = info.row.original;
          if (!row.courseId) return String(info.getValue());
          return (
            <Link
              href={`/courses/${row.courseId}/batches/${row.batchId}`}
              className="underline-offset-4 hover:underline"
            >
              {String(info.getValue())}
            </Link>
          );
        },
      },
      { accessorKey: "mark", header: "Mark", sortFn: "text" },
      {
        accessorKey: "remarks",
        header: "Remarks",
        sortFn: "text",
        cell: (info) => String(info.getValue() || "—"),
      },
      { accessorKey: "conductor", header: "Conducted by", sortFn: "text" },
    ],
    [],
  );

  if (!admission || !data.user) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assessments</CardTitle>
        <CardDescription>
          Marks and absences recorded for this student, with the teaching staff member who conducted each assessment.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState
            plain
            title="No assessments yet"
            description="Marks appear here after an assessment is recorded for this student."
          />
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            searchPlaceholder="Search assessments"
            searchAlign="end"
            pageSize={8}
            initialSorting={[{ id: "date", desc: true }]}
          />
        )}
      </CardContent>
    </Card>
  );
}
