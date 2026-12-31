"use client";

import { usePathname, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FIELD_INFO } from "@/lib/field-info";
import { canManageCourses } from "@/lib/permissions";
import { enquirySchema, type EnquiryInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";
import { ENQUIRY_STATUSES, SOURCES } from "@/lib/types";

const OPEN_STATUSES = ENQUIRY_STATUSES.filter((status) => status !== "Joined");

export function EnquiryForm({
  defaultValues,
  submitLabel,
  onSubmit,
}: {
  defaultValues: EnquiryInput;
  submitLabel: string;
  onSubmit: (values: EnquiryInput) => void;
}) {
  const { courses, user, permissions } = useAcademy();
  const router = useRouter();
  const pathname = usePathname();
  const canCreateCourse = user ? canManageCourses(user.role, permissions) : false;
  const courseNames = courses.map((course) => course.name);
  const courseOptions = courseNames.map((name) => ({ value: name, label: name }));
  const form = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    defaultValues,
  });
  const errors = form.formState.errors;

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <Field label="Enquiry date" info={FIELD_INFO.enquiryDate} error={errors.enquiryDate?.message}>
        <Controller
          control={form.control}
          name="enquiryDate"
          render={({ field }) => (
            <DateField
              id="enquiryDate"
              label="Enquiry date"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.enquiryDate}
            />
          )}
        />
      </Field>
      <Field label="Student name" htmlFor="studentName" error={errors.studentName?.message}>
        <Input id="studentName" {...form.register("studentName")} aria-invalid={!!errors.studentName} />
      </Field>
      <Field label="Contact number" htmlFor="contact" error={errors.contact?.message}>
        <Input id="contact" inputMode="numeric" {...form.register("contact")} aria-invalid={!!errors.contact} />
      </Field>
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" {...form.register("email")} aria-invalid={!!errors.email} />
      </Field>
      <Field label="Source" info={FIELD_INFO.enquirySource} error={errors.source?.message}>
        <Controller
          control={form.control}
          name="source"
          render={({ field }) => (
            <OptionSelect
              value={field.value}
              onChange={field.onChange}
              options={SOURCES}
              placeholder="Source"
              invalid={!!errors.source}
            />
          )}
        />
      </Field>
      <Field
        label="Course"
        info="Interested course—used on the enquiry board and when admitting."
        error={errors.course?.message}
        hint={
          courseNames.length === 0 && !canCreateCourse
            ? "Ask someone who can manage courses to add one."
            : undefined
        }
      >
        <Controller
          control={form.control}
          name="course"
          render={({ field }) => (
            <OptionSelect
              value={field.value}
              onChange={field.onChange}
              options={
                field.value && !courseNames.includes(field.value)
                  ? [{ value: field.value, label: field.value }, ...courseOptions]
                  : courseOptions
              }
              placeholder="Select course"
              invalid={!!errors.course}
              action={
                canCreateCourse
                  ? {
                      label: "Create course",
                      onSelect: () => router.push(`/courses/new?next=${encodeURIComponent(pathname)}`),
                    }
                  : undefined
              }
            />
          )}
        />
      </Field>
      <Field label="Status" info={FIELD_INFO.enquiryStatus} error={errors.status?.message}>
        <Controller
          control={form.control}
          name="status"
          render={({ field }) => (
            <OptionSelect
              value={field.value === "Joined" ? "New" : field.value}
              onChange={field.onChange}
              options={OPEN_STATUSES}
              placeholder="Status"
              invalid={!!errors.status}
            />
          )}
        />
      </Field>
      <div className="flex items-end">
        <Controller
          control={form.control}
          name="groupAdded"
          render={({ field }) => (
            <div className="flex items-center gap-2 pb-2">
              <Checkbox
                id="groupAdded"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
              <Label htmlFor="groupAdded">Added to the batch group</Label>
            </div>
          )}
        />
      </div>
      <Field label="Follow-up date" info={FIELD_INFO.followUpDate} error={errors.followUpDate?.message}>
        <Controller
          control={form.control}
          name="followUpDate"
          render={({ field }) => (
            <DateField
              id="followUpDate"
              label="Follow-up date"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.followUpDate}
            />
          )}
        />
      </Field>
      <Field label="Next-action date" info={FIELD_INFO.nextActionDate} error={errors.nextActionDate?.message}>
        <Controller
          control={form.control}
          name="nextActionDate"
          render={({ field }) => (
            <DateField
              id="nextActionDate"
              label="Next-action date"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.nextActionDate}
            />
          )}
        />
      </Field>
      <Field
        className="grid gap-1.5 sm:col-span-2"
        label="Next action"
        htmlFor="nextAction"
        info={FIELD_INFO.nextAction}
        error={errors.nextAction?.message}
      >
        <Input id="nextAction" {...form.register("nextAction")} />
      </Field>
      <Field
        className="grid gap-1.5 sm:col-span-2"
        label="Remarks"
        htmlFor="remarks"
        info="Free-form notes visible on the enquiry profile and activity."
        error={errors.remarks?.message}
      >
        <Textarea id="remarks" rows={4} {...form.register("remarks")} />
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" className="w-fit">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
