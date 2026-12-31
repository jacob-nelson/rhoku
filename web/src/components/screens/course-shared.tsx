"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addWeeks, isoDate } from "@/lib/dates";
import { FIELD_INFO } from "@/lib/field-info";
import { canManageCourses } from "@/lib/permissions";
import { onBatch, studentForAdmission } from "@/lib/records";
import {
  batchSchema,
  courseSchema,
  feePlanSchema,
  scheduleSchema,
  syllabusSchema,
  type BatchInput,
  type CourseInput,
  type FeePlanInput,
  type ScheduleInput,
  type SyllabusInput,
} from "@/lib/schemas";
import { continueSetupAfter } from "@/lib/setup";
import { useAcademy } from "@/lib/store";
import type { CourseOffering } from "@/lib/types";

export const plainNumber =
  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export function useCourseSection(id: string) {
  const data = useAcademy();
  const course = data.courses.find((item) => item.id === id);
  const manage = data.user ? canManageCourses(data.user.role, data.permissions) : false;
  return { data, course, manage };
}

export function CourseEditor({ course }: { course: CourseOffering }) {
  const data = useAcademy();
  const form = useForm<CourseInput>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: course.name,
      durationWeeks: course.durationWeeks,
      fee: course.fee,
      summary: course.summary,
      opensPlacement: course.opensPlacement,
    },
  });
  const errors = form.formState.errors;

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const result = await data.updateCourse(course, values, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        toast.success("Course updated");
      })}
    >
      <Field label="Name" htmlFor="editName" error={errors.name?.message}>
        <Input id="editName" {...form.register("name")} />
      </Field>
      <Field
        label="Duration in weeks"
        htmlFor="editWeeks"
        info="Used to suggest batch end dates. Classes can still be scheduled manually."
        error={errors.durationWeeks?.message}
      >
        <Input
          id="editWeeks"
          type="number"
          min={1}
          className={plainNumber}
          {...form.register("durationWeeks", { valueAsNumber: true })}
        />
      </Field>
      <Field label="Course fee" htmlFor="editFee" info={FIELD_INFO.courseFee} error={errors.fee?.message}>
        <Input
          id="editFee"
          type="number"
          min={1}
          className={plainNumber}
          {...form.register("fee", { valueAsNumber: true })}
        />
      </Field>
      <Controller
        control={form.control}
        name="opensPlacement"
        render={({ field }) => (
          <div className="flex items-end">
            <div className="flex items-center gap-2 pb-2">
              <Checkbox
                id="editPlacement"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
              <Label htmlFor="editPlacement">Opens an internal placement</Label>
            </div>
          </div>
        )}
      />
      <Field
        className="grid gap-1.5 sm:col-span-2"
        label="Summary"
        htmlFor="editSummary"
        info="Short description for counsellors on enquiries and admissions."
        error={errors.summary?.message}
      >
        <Textarea id="editSummary" rows={2} {...form.register("summary")} />
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" className="w-fit">
          Save course
        </Button>
      </div>
    </form>
  );
}

export function FeePlanForm({ courseId }: { courseId: string }) {
  const data = useAcademy();
  const router = useRouter();
  const form = useForm<FeePlanInput>({
    resolver: zodResolver(feePlanSchema),
    defaultValues: { name: "", parts: [{ label: "On joining", percent: 100, dueOn: "" }] },
  });
  const parts = useFieldArray({ control: form.control, name: "parts" });
  const watched = form.watch("parts");
  const total = watched.reduce((sum, part) => sum + (Number.isFinite(part.percent) ? part.percent : 0), 0);
  const errors = form.formState.errors;

  return (
    <form
      className="grid gap-3 border-b pb-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const nextHref = continueSetupAfter(data, "fees", courseId);
        const result = await data.addFeePlan(courseId, values, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        form.reset({ name: "", parts: [{ label: "On joining", percent: 100, dueOn: "" }] });
        toast.success("Fee plan added");
        if (nextHref) router.push(nextHref);
      })}
    >
      <p className="text-sm font-medium">Add a plan</p>
      <Field label="Plan name" htmlFor="planName" info="Label when admitting a student, e.g. 50% in advance." error={errors.name?.message}>
        <Input id="planName" placeholder="50% in advance" {...form.register("name")} />
      </Field>
      {parts.fields.map((field, index) => (
        <div key={field.id} className="grid gap-3 sm:grid-cols-[1fr_7rem_11rem_auto] sm:items-end">
          <Field
            label={index === 0 ? "Part" : `Part ${index + 1}`}
            htmlFor={`plan-label-${index}`}
            info={index === 0 ? "Label shown on the admission schedule, e.g. On joining or Before exam." : undefined}
            error={errors.parts?.[index]?.label?.message}
          >
            <Input id={`plan-label-${index}`} placeholder="On joining" {...form.register(`parts.${index}.label`)} />
          </Field>
          <Field
            label="Percent"
            htmlFor={`plan-percent-${index}`}
            info={FIELD_INFO.feePlanPartPercent}
            error={errors.parts?.[index]?.percent?.message}
          >
            <Input
              id={`plan-percent-${index}`}
              type="number"
              min={1}
              max={100}
              className={plainNumber}
              {...form.register(`parts.${index}.percent`, { valueAsNumber: true })}
            />
          </Field>
          <Field label="Due date" info={FIELD_INFO.feePlanDue} error={errors.parts?.[index]?.dueOn?.message}>
            <Controller
              control={form.control}
              name={`parts.${index}.dueOn`}
              render={({ field: dueField }) => (
                <DateField label="Due date" value={dueField.value} onChange={dueField.onChange} />
              )}
            />
          </Field>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-fit"
            disabled={parts.fields.length === 1}
            onClick={() => parts.remove(index)}
          >
            Remove
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="w-fit"
          disabled={parts.fields.length >= 6}
          onClick={() => parts.append({ label: "", percent: 0, dueOn: "" })}
        >
          Add part
        </Button>
        <p className="text-xs text-muted-foreground">Adds up to {total}%</p>
      </div>
      <div className="flex justify-end">
        <Button type="submit" className="w-fit">
          Save plan
        </Button>
      </div>
    </form>
  );
}

export function SyllabusForm({ courseId }: { courseId: string }) {
  const data = useAcademy();
  const router = useRouter();
  const form = useForm<SyllabusInput>({
    resolver: zodResolver(syllabusSchema),
    defaultValues: { title: "", hours: undefined },
  });
  const errors = form.formState.errors;

  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const nextHref = continueSetupAfter(data, "syllabus", courseId);
        const result = await data.addSyllabusTopic(courseId, values, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        form.reset({ title: "", hours: undefined });
        toast.success("Topic added");
        if (nextHref) router.push(nextHref);
      })}
    >
      <Field label="Topic" htmlFor="topicTitle" error={errors.title?.message}>
        <Input id="topicTitle" {...form.register("title")} />
      </Field>
      <Field label="Hours" htmlFor="topicHours" info="Planned teaching hours for this syllabus topic." error={errors.hours?.message}>
        <Input
          id="topicHours"
          type="number"
          min={1}
          className={plainNumber}
          {...form.register("hours", { valueAsNumber: true })}
        />
      </Field>
      <Button type="submit" className="w-fit">
        Add topic
      </Button>
    </form>
  );
}

export function ScheduleForm({ batchId }: { batchId: string }) {
  const data = useAcademy();
  const router = useRouter();
  const form = useForm<ScheduleInput>({

    resolver: zodResolver(scheduleSchema),
    defaultValues: { date: isoDate(new Date()), start: "09:30", end: "12:30", topic: "" },
  });
  const errors = form.formState.errors;

  return (
    <form
      className="grid gap-3 border-b pb-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const batch = data.batches.find((item) => item.id === batchId);
        const nextHref = continueSetupAfter(data, "classes", batch?.courseId);
        const result = await data.addClassSlot(batchId, values, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        form.reset({ ...values, topic: "" });
        toast.success("Class added to this batch");
        if (nextHref) router.push(nextHref);
      })}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Date" info="Calendar date for this class session." error={errors.date?.message}>
          <Controller
            control={form.control}
            name="date"
            render={({ field }) => <DateField label="Date" value={field.value} onChange={field.onChange} />}
          />
        </Field>
        <Field label="Start" htmlFor={`slotStart-${batchId}`} info="24-hour time, e.g. 09:30." error={errors.start?.message}>
          <Input id={`slotStart-${batchId}`} placeholder="09:30" {...form.register("start")} />
        </Field>
        <Field label="End" htmlFor={`slotEnd-${batchId}`} info="Must be after the start time." error={errors.end?.message}>
          <Input id={`slotEnd-${batchId}`} placeholder="12:30" {...form.register("end")} />
        </Field>
      </div>
      <div className="flex flex-wrap items-end justify-end gap-2">
        <Field
          className="grid min-w-48 flex-1 gap-1.5"
          label="Chapter"
          htmlFor={`slotTopic-${batchId}`}
          info="Topic or chapter covered in this session."
          error={errors.topic?.message}
        >
          <Input id={`slotTopic-${batchId}`} placeholder="What is taught" {...form.register("topic")} />
        </Field>
        <Button type="submit" className="w-fit">
          Add class
        </Button>
      </div>
    </form>
  );
}

export const batchFormId = "course-batch-form";

export function BatchForm({
  courseId,
  durationWeeks,
  embedded = false,
  onCreated,
}: {
  courseId: string;
  durationWeeks: number;
  embedded?: boolean;
  onCreated?: () => void;
}) {
  const data = useAcademy();
  const router = useRouter();
  const start = isoDate(new Date());
  const form = useForm<BatchInput>({
    resolver: zodResolver(batchSchema),
    defaultValues: { name: "", startsOn: start, endsOn: addWeeks(start, durationWeeks) },
  });
  const errors = form.formState.errors;

  return (
    <form
      id={embedded ? batchFormId : undefined}
      className={embedded ? "grid gap-4" : "grid gap-3 border-b pb-4"}
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const nextHref = continueSetupAfter(data, "batch", courseId);
        const result = await data.addBatch(courseId, values, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        form.reset({ name: "", startsOn: values.startsOn, endsOn: values.endsOn });
        toast.success("Batch attached to this course");
        onCreated?.();
        if (nextHref) router.push(nextHref);
      })}
    >
      {embedded ? null : <p className="text-sm font-medium">Attach a batch</p>}
      <div className={embedded ? "grid gap-4" : "grid gap-3 sm:grid-cols-3"}>
        <Field label="Batch name" htmlFor="batchName" info="Shown on admissions and timetables, e.g. ST-Jan-2027." error={errors.name?.message}>
          <Input id="batchName" placeholder="ST-Jan-2027" {...form.register("name")} />
        </Field>
        <Field label="Starts" info="First day of the batch; end date is suggested from course duration." error={errors.startsOn?.message}>
          <Controller
            control={form.control}
            name="startsOn"
            render={({ field }) => (
              <DateField
                label="Starts"
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  form.setValue("endsOn", addWeeks(value, durationWeeks));
                }}
              />
            )}
          />
        </Field>
        <Field label="Ends" info="Used for clear-by course-end fee rules and reporting." error={errors.endsOn?.message}>
          <Controller
            control={form.control}
            name="endsOn"
            render={({ field }) => (
              <DateField label="Ends" value={field.value} onChange={field.onChange} />
            )}
          />
        </Field>
      </div>
      {embedded ? null : (
        <div className="flex justify-end">
          <Button type="submit" className="w-fit">
            Add batch
          </Button>
        </div>
      )}
    </form>
  );
}

export function AssignStaff({ batchId, assignedIds }: { batchId: string; assignedIds: string[] }) {
  const data = useAcademy();
  const [staffId, setStaffId] = useState("");
  const options = data.staff
    .filter((person) => person.active && !assignedIds.includes(person.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((person) => ({
      value: person.id,
      label: `${person.name} · ${person.kind}`,
    }));

  return (
    <form
      className="flex flex-wrap items-end justify-end gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!staffId) return;
        const result = await data.assignBatchStaff(batchId, staffId, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        setStaffId("");
        toast.success("Staff assigned to this batch");
      }}
    >
      <div className="min-w-56 flex-1">
        <OptionSelect
          value={staffId}
          onChange={setStaffId}
          options={options}
          placeholder={options.length ? "Assign a staff member" : "Everyone active is already assigned"}
          disabled={options.length === 0}
        />
      </div>
      <Button type="submit" className="w-fit" disabled={!staffId}>
        Assign
      </Button>
    </form>
  );
}

export function AttachStudent({ batchId }: { batchId: string }) {
  const data = useAcademy();
  const [admissionId, setAdmissionId] = useState("");
  const options = data.admissions
    .filter((admission) => !onBatch(admission, batchId) && admission.status !== "Discontinued")
    .map((admission) => ({
      value: admission.id,
      label: `${studentForAdmission(data, admission).name} · ${admission.batch || "No batch"}`,
    }));

  return (
    <form
      className="flex flex-wrap items-end justify-end gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!admissionId) return;
        const result = await data.assignAdmissionBatch(admissionId, batchId, data.user!.name);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        setAdmissionId("");
        toast.success(`Student attached to this batch`);
      }}
    >
      <div className="min-w-56 flex-1">
        <OptionSelect
          value={admissionId}
          onChange={setAdmissionId}
          options={options}
          placeholder={options.length ? "Attach a student" : "No other students to attach"}
          disabled={options.length === 0}
        />
      </div>
      <Button type="submit" className="w-fit" disabled={!admissionId}>
        Attach
      </Button>
    </form>
  );
}
