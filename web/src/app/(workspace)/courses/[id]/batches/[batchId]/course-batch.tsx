"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { toast } from "sonner";

import { DataTable, type AppColumn } from "@/components/data-table";
import { BatchTests } from "@/components/screens/batch-tests";
import { AssignStaff, AttachStudent, ScheduleForm, useCourseSection } from "@/components/screens/course-shared";
import { EmptyState, MissingRecord } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { weekdayLabel } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { canManageAdmissions } from "@/lib/permissions";
import { onBatch, studentForAdmission } from "@/lib/records";
import type { Admission, ClassSlot } from "@/lib/types";

interface BatchStudentRow {
  id: string;
  name: string;
  status: Admission["status"];
}

export function CourseBatch({ id, batchId }: { id: string; batchId: string }) {
  const router = useRouter();
  const { data, course, manage } = useCourseSection(id);
  const batch = data.batches.find((item) => item.id === batchId && item.courseId === id);
  const canAttach = data.user ? canManageAdmissions(data.user.role, data.permissions) : false;

  const students = useMemo<BatchStudentRow[]>(() => {
    if (!batch) return [];
    return data.admissions
      .filter((admission) => onBatch(admission, batch.id))
      .map((admission) => ({
        id: admission.id,
        name: studentForAdmission(data, admission).name,
        status: admission.status,
      }));
  }, [batch, data]);

  const classColumns = useMemo<AppColumn<ClassSlot>[]>(() => {
    const columns: AppColumn<ClassSlot>[] = [
      {
        id: "when",
        accessorFn: (slot) => `${slot.date} ${slot.start}`,
        header: "When",
        sortFn: "alphanumeric",
        cell: (info) => {
          const slot = info.row.original;
          return (
            <span className="whitespace-nowrap">
              <span className="block font-medium">{formatDate(slot.date)}</span>
              <span className="text-muted-foreground">
                {weekdayLabel(slot.date)} {slot.start}–{slot.end}
              </span>
            </span>
          );
        },
      },
      {
        accessorKey: "topic",
        header: "Chapter",
        sortFn: "text",
      },
    ];
    if (manage && data.user) {
      const actor = data.user.name;
      columns.push({
        id: "remove",
        header: "",
        enableSorting: false,
        cell: (info) => (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-fit"
              onClick={async () => {
                await data.removeClassSlot(batchId, info.row.original.id, actor);
                toast.success("Class removed");
              }}
            >
              Remove
            </Button>
          </div>
        ),
      });
    }
    return columns;
  }, [batchId, data, manage]);

  const studentColumns = useMemo<AppColumn<BatchStudentRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Student",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
    ],
    [],
  );

  if (!course || !data.user) return null;
  if (!batch) return <MissingRecord href={`/courses/${id}/batches`} label="Back to batches" />;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold">{batch.name}</h2>
          <p className="text-sm text-muted-foreground">
            {formatDate(batch.startsOn)} – {formatDate(batch.endsOn)}
          </p>
        </div>
        <Button asChild variant="outline" className="w-fit">
          <Link href={`/courses/${id}/batches`}>All batches</Link>
        </Button>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="grid gap-6">
          <section className="grid gap-3">
            <div>
              <h3 className="font-medium">Staff</h3>
              <p className="text-sm text-muted-foreground">
                Assign one or more teaching or non-teaching staff to this batch.
              </p>
            </div>
            {batch.staffIds.length === 0 ? (
              <p className="text-sm text-muted-foreground">No staff on this batch yet.</p>
            ) : (
              <ul className="grid gap-2">
                {batch.staffIds.map((staffId) => {
                  const person = data.staff.find((item) => item.id === staffId);
                  if (!person) return null;
                  return (
                    <li key={person.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium">{person.name}</span>
                      <span className="flex items-center gap-2">
                        <StatusBadge value={person.kind} />
                        {person.active ? null : <StatusBadge value="Inactive" />}
                        {manage ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-fit"
                            onClick={async () => {
                              const result = await data.removeBatchStaff(batch.id, person.id, data.user!.name);
                              if (!result.ok) toast.error(result.message);
                              else toast.success(`${person.name} removed from this batch`);
                            }}
                          >
                            Remove
                          </Button>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            {manage ? <AssignStaff batchId={batch.id} assignedIds={batch.staffIds} /> : null}
          </section>
          <section className="grid gap-3">
            <div>
              <h3 className="font-medium">Students</h3>
              <p className="text-sm text-muted-foreground">
                {students.length} {students.length === 1 ? "student" : "students"} on this batch.
              </p>
            </div>
            {canAttach ? <AttachStudent batchId={batch.id} /> : null}
            {students.length === 0 ? (
              <EmptyState
                title="No students yet"
                description="Attach the first student to start attendance, fees, and assessments on this batch."
              />
            ) : (
              <DataTable
                data={students}
                columns={studentColumns}
                searchPlaceholder="Search students"
                searchAlign="end"
                pageSize={8}
                initialSorting={[{ id: "name", desc: false }]}
                onRowClick={(row) => router.push(`/admissions/${row.id}`)}
              />
            )}
          </section>
        </div>
        <section className="grid gap-3">
          <div>
            <h3 className="font-medium">Classes</h3>
            <p className="text-sm text-muted-foreground">
              {batch.schedule.length} {batch.schedule.length === 1 ? "chapter" : "chapters"} on this batch.
            </p>
          </div>
          {manage ? <ScheduleForm batchId={batch.id} /> : null}
          {batch.schedule.length === 0 ? (
            <EmptyState
              title="No classes yet"
              description="Add the first class to put a chapter on this batch calendar."
            />
          ) : (
            <DataTable
              data={batch.schedule}
              columns={classColumns}
              searchPlaceholder="Search chapters"
              searchAlign="end"
              pageSize={8}
              initialSorting={[{ id: "when", desc: false }]}
            />
          )}
        </section>
      </div>
      <BatchTests batchId={batch.id} record={canAttach} />
    </div>
  );
}
