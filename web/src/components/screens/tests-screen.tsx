"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable, type AppColumn } from "@/components/data-table";
import { Field } from "@/components/field";
import { OptionSelect } from "@/components/forms/option-select";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/period-filter";
import { TestForm, testFormId } from "@/components/screens/batch-tests";
import { AccessDenied, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { inPeriod, periodBounds, type Period } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { accessLevel, canManageAdmissions } from "@/lib/permissions";
import { onBatch, testStanding } from "@/lib/records";
import { useAcademy } from "@/lib/store";

interface TestRow {
  id: string;
  title: string;
  course: string;
  batch: string;
  date: string;
  conductor: string;
  students: number;
  maximum: number;
  standing: "Conducted" | "Upcoming" | "Cancelled";
}

export function useCourseAccess() {
  const data = useAcademy();
  const allowed = data.user ? accessLevel(data.user.role, "courses", data.permissions) !== "none" : false;
  return { data, allowed };
}

export function TestsScreen({ courseId }: { courseId?: string }) {
  const { data, allowed } = useCourseAccess();
  const router = useRouter();
  const record = data.user ? canManageAdmissions(data.user.role, data.permissions) : false;
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [courseFilter, setCourseFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [period, setPeriod] = useState<Period>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const scopedCourse = courseId || (courseFilter === "all" ? "" : courseFilter);
  const batchChoices = data.batches.filter((batch) => !scopedCourse || batch.courseId === scopedCourse);
  const [createBatchId, setCreateBatchId] = useState(batchChoices[0]?.id ?? "");
  const bounds = periodBounds(period, from, to);

  const rows = useMemo<TestRow[]>(() => {
    return data.tests.flatMap((test) => {
      const batch = data.batches.find((item) => item.id === test.batchId);
      if (!batch) return [];
      if (courseId && batch.courseId !== courseId) return [];
      if (!courseId && courseFilter !== "all" && batch.courseId !== courseFilter) return [];
      if (batchFilter !== "all" && batch.id !== batchFilter) return [];
      const standing = testStanding(test);
      if (statusFilter !== "all" && standing !== statusFilter) return [];
      if (!inPeriod(test.conductedOn, bounds.from, bounds.to)) return [];
      const course = data.courses.find((item) => item.id === batch.courseId);
      const conductor = data.staff.find((person) => person.id === test.staffId);
      const students = data.admissions.filter((admission) => onBatch(admission, test.batchId)).length;
      return [
        {
          id: test.id,
          title: test.title,
          course: course?.name ?? "Course",
          batch: batch.name,
          date: test.conductedOn,
          conductor: conductor?.name ?? "Staff",
          students,
          maximum: test.maxMarks,
          standing,
        },
      ];
    });
  }, [
    batchFilter,
    bounds.from,
    bounds.to,
    courseFilter,
    courseId,
    data.admissions,
    data.batches,
    data.courses,
    data.staff,
    data.tests,
    statusFilter,
  ]);

  const columns = useMemo<AppColumn<TestRow>[]>(() => {
    const columns: AppColumn<TestRow>[] = [
      {
        accessorKey: "title",
        header: "Assessment",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      { accessorKey: "batch", header: "Batch", sortFn: "text" },
      {
        accessorKey: "date",
        header: "Date",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
      { accessorKey: "conductor", header: "Conducted by", sortFn: "text" },
      { accessorKey: "students", header: "Students", sortFn: "basic" },
      {
        accessorKey: "maximum",
        header: "Maximum",
        sortFn: "basic",
        cell: (info) => <span className="tabular-nums">{String(info.getValue())}</span>,
      },
      {
        accessorKey: "standing",
        header: "Status",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
    ];
    if (!courseId) columns.splice(1, 0, { accessorKey: "course", header: "Course", sortFn: "text" });
    return columns;
  }, [courseId]);

  if (!data.user) return null;
  if (!allowed) return <AccessDenied />;

  const scopedTests = data.tests.filter((test) => {
    const batch = data.batches.find((item) => item.id === test.batchId);
    if (!batch) return false;
    if (courseId && batch.courseId !== courseId) return false;
    return true;
  });
  const selectedBatchId = batchChoices.some((batch) => batch.id === createBatchId)
    ? createBatchId
    : (batchChoices[0]?.id ?? "");
  const selectedBatch = data.batches.find((batch) => batch.id === selectedBatchId);
  const teachers = (selectedBatch?.staffIds ?? []).flatMap((staffId) => {
    const person = data.staff.find((item) => item.id === staffId);
    return person && person.kind === "Teaching" && person.active ? [{ id: person.id, name: person.name }] : [];
  });
  const courseOptions = [
    { value: "all", label: "All courses" },
    ...data.courses.map((course) => ({ value: course.id, label: course.name })),
  ];
  const batchOptions = [
    { value: "all", label: "All batches" },
    ...batchChoices.map((batch) => ({
      value: batch.id,
      label: courseId
        ? batch.name
        : `${data.courses.find((course) => course.id === batch.courseId)?.name ?? "Course"} · ${batch.name}`,
    })),
  ];
  const createOptions = batchChoices.map((batch) => ({
    value: batch.id,
    label: courseId
      ? batch.name
      : `${data.courses.find((course) => course.id === batch.courseId)?.name ?? "Course"} · ${batch.name}`,
  }));

  const createDialog = record && !courseId ? (
    <Dialog open={creating} onOpenChange={setCreating}>
      <DialogContent className="sm:max-w-lg!">
        <DialogHeader>
          <DialogTitle>New assessment</DialogTitle>
          <DialogDescription>
            Choose the batch, then set the name, date, conductor, and maximum. Marks can be entered afterwards.
          </DialogDescription>
        </DialogHeader>
        <TestCreateFields
          batchChoices={batchChoices}
          createOptions={createOptions}
          selectedBatchId={selectedBatchId}
          teachers={teachers}
          onBatch={setCreateBatchId}
          embedded
          onCreated={() => setCreating(false)}
        />
        {selectedBatchId && teachers.length > 0 ? (
          <DialogFooter>
            <Button type="submit" form={testFormId} className="w-fit">
              Add assessment
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  ) : null;

  if (scopedTests.length === 0) {
    if (courseId) {
      return (
        <div className="grid gap-4">
          {record ? (
            <TestCreateFields
              batchChoices={batchChoices}
              createOptions={createOptions}
              selectedBatchId={selectedBatchId}
              teachers={teachers}
              onBatch={setCreateBatchId}
            />
          ) : null}
          <EmptyState
            title="No assessments yet"
            description="Add the first assessment to record marks for this course."
          />
        </div>
      );
    }

    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <PageHeader
          eyebrow="Catalogue"
          title="Assessments"
          description="Add an assessment for a batch. Filter the list by course, batch, date, or status."
        />
        <EmptyState
          title="No assessments yet"
          description="Add the first assessment to record marks for a batch."
          action={
            record ? (
              <Button type="button" className="w-fit" onClick={() => setCreating(true)}>
                New assessment
              </Button>
            ) : null
          }
        />
        {createDialog}
      </div>
    );
  }

  const content = (
    <div className="grid gap-4">
      {record && courseId ? (
        <TestCreateFields
          batchChoices={batchChoices}
          createOptions={createOptions}
          selectedBatchId={selectedBatchId}
          teachers={teachers}
          onBatch={setCreateBatchId}
        />
      ) : null}
      {courseId ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search assessments or batches"
            aria-label="Search assessments or batches"
            className="w-full sm:w-64"
          />
          <OptionSelect
            value={batchFilter}
            onChange={setBatchFilter}
            options={batchOptions}
            placeholder="All batches"
            className="w-56"
          />
          <OptionSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "All statuses" },
              { value: "Upcoming", label: "Upcoming" },
              { value: "Conducted", label: "Conducted" },
              { value: "Cancelled", label: "Cancelled" },
            ]}
            placeholder="All statuses"
            className="w-40"
          />
        </div>
      ) : null}
      <DataTable
        data={rows}
        columns={columns}
        hideSearch
        filter={query}
        toolbar={
          courseId ? (
            <PeriodFilter period={period} from={from} to={to} onPeriod={setPeriod} onFrom={setFrom} onTo={setTo} />
          ) : (
            <>
              <PeriodFilter period={period} from={from} to={to} onPeriod={setPeriod} onFrom={setFrom} onTo={setTo} />
              <div className="ml-auto flex flex-wrap justify-end gap-2">
                <OptionSelect
                  value={courseFilter}
                  onChange={(value) => {
                    setCourseFilter(value);
                    setBatchFilter("all");
                  }}
                  options={courseOptions}
                  placeholder="All courses"
                  className="w-52"
                />
                <OptionSelect
                  value={batchFilter}
                  onChange={setBatchFilter}
                  options={batchOptions}
                  placeholder="All batches"
                  className="w-56"
                />
                <OptionSelect
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: "all", label: "All statuses" },
                    { value: "Upcoming", label: "Upcoming" },
                    { value: "Conducted", label: "Conducted" },
                    { value: "Cancelled", label: "Cancelled" },
                  ]}
                  placeholder="All statuses"
                  className="w-40"
                />
              </div>
            </>
          )
        }
        initialSorting={[{ id: "date", desc: true }]}
        onRowClick={(row) => router.push(`/courses/assessments/${row.id}`)}
      />
    </div>
  );

  if (courseId) return content;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Assessments"
        description="Add an assessment for a batch. Filter the list by course, batch, date, or status."
        actions={
          <HeaderSearch
            action={
              record ? (
                <Button type="button" onClick={() => setCreating(true)}>
                  New assessment
                </Button>
              ) : null
            }
            value={query}
            onChange={setQuery}
            placeholder="Search assessments, batches or staff"
          />
        }
      />
      {content}
      {createDialog}
    </div>
  );
}

function TestCreateFields({
  batchChoices,
  createOptions,
  selectedBatchId,
  teachers,
  onBatch,
  embedded = false,
  onCreated,
}: {
  batchChoices: { id: string }[];
  createOptions: { value: string; label: string }[];
  selectedBatchId: string;
  teachers: { id: string; name: string }[];
  onBatch: (batchId: string) => void;
  embedded?: boolean;
  onCreated?: () => void;
}) {
  if (batchChoices.length === 0) {
    return <p className="text-sm text-muted-foreground">Add a batch before creating an assessment.</p>;
  }

  return (
    <div className="grid gap-4">
      <Field label="Batch" className={embedded ? undefined : "sm:max-w-xs"}>
        <OptionSelect
          value={selectedBatchId}
          onChange={onBatch}
          options={createOptions}
          placeholder="Choose a batch"
        />
      </Field>
      {selectedBatchId ? (
        <TestForm
          key={`${selectedBatchId}:${teachers.map((person) => person.id).join()}`}
          batchId={selectedBatchId}
          teachers={teachers}
          embedded={embedded}
          onCreated={onCreated}
        />
      ) : null}
    </div>
  );
}
