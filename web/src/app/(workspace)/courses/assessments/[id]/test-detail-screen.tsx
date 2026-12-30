"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable, type AppColumn } from "@/components/data-table";
import { Facts } from "@/components/facts";
import { PageHeader } from "@/components/page-header";
import { AssessmentMarksForm } from "@/components/screens/batch-tests";
import { useCourseAccess } from "@/components/screens/tests-screen";
import { AccessDenied, EmptyState, MissingRecord } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { canManageAdmissions } from "@/lib/permissions";
import { onBatch, studentForAdmission, testMarkLabel, testStanding } from "@/lib/records";

export function TestDetailScreen({ id }: { id: string }) {
  const { data, allowed } = useCourseAccess();
  const router = useRouter();
  const [editingMarks, setEditingMarks] = useState(false);
  const test = data.tests.find((item) => item.id === id);
  const batch = data.batches.find((item) => item.id === test?.batchId);
  const course = data.courses.find((item) => item.id === batch?.courseId);
  const conductor = data.staff.find((person) => person.id === test?.staffId);
  const standing = test ? testStanding(test) : "Conducted";

  const rows = useMemo(() => {
    if (!test) return [];
    const recorded = new Map(test.results.map((result) => [result.admissionId, result]));
    const current = data.admissions
      .filter((admission) => onBatch(admission, test.batchId))
      .map((admission) => {
        const result = recorded.get(admission.id);
        return {
          id: admission.id,
          name: studentForAdmission(data, admission).name,
          mark: testMarkLabel(result, test.maxMarks),
          remarks: result?.remarks ?? "",
        };
      });
    const left = test.results
      .filter((result) => !current.some((row) => row.id === result.admissionId))
      .map((result) => {
        const admission = data.admissions.find((item) => item.id === result.admissionId);
        return {
          id: result.admissionId,
          name: admission ? studentForAdmission(data, admission).name : "Student",
          mark: testMarkLabel(result, test.maxMarks),
          remarks: result.remarks,
        };
      });
    return [...current, ...left];
  }, [data, test]);

  const columns = useMemo<AppColumn<(typeof rows)[number]>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Student",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      {
        accessorKey: "mark",
        header: "Mark",
        sortFn: "text",
        cell: (info) => <span className="tabular-nums">{String(info.getValue())}</span>,
      },
      {
        accessorKey: "remarks",
        header: "Remarks",
        sortFn: "text",
        cell: (info) => String(info.getValue() || "—"),
      },
    ],
    [],
  );

  if (!data.user) return null;
  if (!allowed) return <AccessDenied />;
  if (!test || !batch) {
    return <MissingRecord href={course ? `/courses/${course.id}/assessments` : "/courses/assessments"} label="Back to assessments" />;
  }

  const scored = test.results.filter((result) => !result.absent && result.marks !== null);
  const absentCount = test.results.filter((result) => result.absent).length;
  const canRecord = canManageAdmissions(data.user.role, data.permissions);
  const cancelled = test.status === "cancelled";
  const students = data.admissions
    .filter((admission) => onBatch(admission, test.batchId))
    .map((admission) => ({ id: admission.id, name: studentForAdmission(data, admission).name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const average =
    scored.length > 0 ? scored.reduce((sum, result) => sum + (result.marks ?? 0), 0) / scored.length : null;
  const averageLabel =
    average === null ? "—" : Number.isInteger(average) ? String(average) : average.toFixed(1);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow={test.id}
        title={test.title}
        description={`${course?.name ?? "Course"} · ${batch.name}`}
        actions={
          <>
            <StatusBadge value={standing} />
            <Button asChild variant="outline">
              <Link href={`/courses/${batch.courseId}/batches/${batch.id}`}>Open batch</Link>
            </Button>
          </>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Assessment</CardTitle>
        </CardHeader>
        <CardContent>
          <Facts
            items={[
              { label: "Date", value: formatDate(test.conductedOn) },
              { label: "Conducted by", value: conductor?.name ?? "Staff" },
              { label: "Batch", value: batch.name },
              { label: "Course", value: course?.name ?? "Course" },
              { label: "Maximum", value: String(test.maxMarks) },
              { label: "Average", value: averageLabel },
              { label: "Absent", value: String(absentCount) },
              { label: "Students", value: String(rows.length) },
              { label: "Status", value: standing },
              { label: "Remarks", value: test.remarks || "—" },
            ]}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Students</CardTitle>
          <CardDescription>
            {editingMarks
              ? "Enter a mark and a remark for each student, or mark them absent. Leave a row blank to skip it."
              : "Students on this batch. A dash means the mark has not been entered yet. Absent is recorded separately from a mark."}
          </CardDescription>
          {canRecord && !cancelled && !editingMarks ? (
            <CardAction>
              <Button type="button" variant="outline" className="w-fit" onClick={() => setEditingMarks(true)}>
                {scored.length === 0 && absentCount === 0 ? "Enter marks" : "Update marks"}
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent>
          {editingMarks ? (
            <AssessmentMarksForm
              key={`${test.id}:${students.map((student) => student.id).join()}`}
              test={test}
              students={students}
              onClose={() => setEditingMarks(false)}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              plain
              title="No students yet"
              description="Students appear here after they join this batch."
            />
          ) : (
            <DataTable
              data={rows}
              columns={columns}
              searchPlaceholder="Search students or remarks"
              searchAlign="end"
              initialSorting={[{ id: "name", desc: false }]}
              onRowClick={(row) => router.push(`/admissions/${row.id}`)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
