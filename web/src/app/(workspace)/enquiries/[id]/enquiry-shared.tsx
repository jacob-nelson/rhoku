"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isoDate } from "@/lib/dates";
import { FIELD_INFO } from "@/lib/field-info";
import { formatDate, formatInr } from "@/lib/format";
import { scheduleAmounts } from "@/lib/records";
import { followUpSchema, joinSchema, type FollowUpInput, type JoinInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";
import type { Enquiry } from "@/lib/types";
import { ENQUIRY_TEMPERATURES } from "@/lib/types";

export function enquiryLogDetail(detail: string, enquiryId: string) {
  const prefix = `${enquiryId}: `;
  return detail.startsWith(prefix) ? detail.slice(prefix.length) : detail;
}

export function followUpDefaults(enquiry: Enquiry): FollowUpInput {
  return {
    groupAdded: enquiry.groupAdded,
    remarks: enquiry.remarks,
    followUpDate: enquiry.followUpDate,
    nextActionDate: enquiry.nextActionDate,
    nextAction: enquiry.nextAction,
    temperature: enquiry.temperature || "Warm",
    temperatureNote: enquiry.temperatureNote,
  };
}

export function FollowUpForm({
  defaultValues,
  onSubmit,
}: {
  defaultValues: FollowUpInput;
  onSubmit: (values: FollowUpInput) => void;
}) {
  const form = useForm<FollowUpInput>({
    resolver: zodResolver(followUpSchema),
    defaultValues,
  });

  return (
    <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <Field label="Lead temperature" info={FIELD_INFO.leadTemperature}>
        <Controller
          control={form.control}
          name="temperature"
          render={({ field }) => (
            <OptionSelect
              className="w-full max-w-xs"
              value={field.value}
              onChange={field.onChange}
              options={[...ENQUIRY_TEMPERATURES]}
            />
          )}
        />
      </Field>
      <Field label="Temperature note" htmlFor="temperatureNote" info={FIELD_INFO.temperatureNote}>
        <Textarea id="temperatureNote" rows={2} {...form.register("temperatureNote")} />
      </Field>
      <Controller
        control={form.control}
        name="groupAdded"
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox
              id="joined-group"
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <Label htmlFor="joined-group">Added to the batch group</Label>
          </div>
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Follow-up date" info={FIELD_INFO.followUpDate}>
          <Controller
            control={form.control}
            name="followUpDate"
            render={({ field }) => (
              <DateField
                id="followUpDate"
                label="Follow-up date"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Field label="Next-action date" info={FIELD_INFO.nextActionDate}>
          <Controller
            control={form.control}
            name="nextActionDate"
            render={({ field }) => (
              <DateField
                id="nextActionDate"
                label="Next-action date"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      </div>
      <Field label="Next action" htmlFor="nextAction" info={FIELD_INFO.nextAction}>
        <Input id="nextAction" {...form.register("nextAction")} />
      </Field>
      <Field label="Remarks" htmlFor="remarks" info="Updates saved here appear on the enquiry activity log.">
        <Textarea id="remarks" rows={4} {...form.register("remarks")} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" className="w-fit">
          Save follow-up
        </Button>
      </div>
    </form>
  );
}

export function JoinDialog({
  open,
  onOpenChange,
  course,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: string;
  onConfirm: (values: JoinInput) => void;
}) {
  const data = useAcademy();
  const offering = data.courses.find((item) => item.name === course);
  const matching = offering ? data.batches.filter((batch) => batch.courseId === offering.id) : [];
  const batchOptions = matching.map((batch) => batch.name);
  const form = useForm<JoinInput>({
    resolver: zodResolver(joinSchema),
    defaultValues: {
      joinedOn: isoDate(new Date()),
      batch: batchOptions[0] ?? "",
      feePlanId: offering?.feePlans[0]?.id ?? "",
      agreedFee: offering?.fee ?? 0,
      referralBonus: 0,
      referrerName: "",
    },
  });
  const errors = form.formState.errors;
  const plans = offering?.feePlans ?? [];
  const plan = plans.find((item) => item.id === form.watch("feePlanId"));
  const agreedFee = form.watch("agreedFee");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg!">
        <DialogHeader>
          <DialogTitle>Admission details</DialogTitle>
          <DialogDescription>
            The referral bonus is recorded against the admission and is not taken off the course fee.
          </DialogDescription>
        </DialogHeader>
        <form id="join-form" className="grid gap-4" noValidate onSubmit={form.handleSubmit(onConfirm)}>
          <Field label="Joining date" info={FIELD_INFO.joiningDate} error={errors.joinedOn?.message}>
            <Controller
              control={form.control}
              name="joinedOn"
              render={({ field }) => (
                <DateField
                  id="joinedOn"
                  label="Joining date"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={!!errors.joinedOn}
                />
              )}
            />
          </Field>
          <Field label="Batch" info="Batch(es) the student will attend for classes and attendance." error={errors.batch?.message}>
            <Controller
              control={form.control}
              name="batch"
              render={({ field }) => (
                <OptionSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={batchOptions}
                  placeholder={batchOptions.length ? "Batch" : "Add a batch on the course first"}
                  disabled={batchOptions.length === 0}
                />
              )}
            />
          </Field>
          <Field
            label="Fee plan"
            info={FIELD_INFO.feePlan}
            error={errors.feePlanId?.message}
            hint={
              plan && Number.isFinite(agreedFee)
                ? scheduleAmounts(agreedFee, plan.parts)
                    .map(
                      (part) =>
                        `${part.label} ${part.percent}% due ${formatDate(part.dueOn)} (${formatInr(part.amount)})`,
                    )
                    .join(" · ")
                : undefined
            }
          >
            <Controller
              control={form.control}
              name="feePlanId"
              render={({ field }) => (
                <OptionSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={plans.map((item) => ({ value: item.id, label: item.name }))}
                  placeholder={plans.length ? "Fee plan" : "Add a fee plan on the course first"}
                  disabled={plans.length === 0}
                />
              )}
            />
          </Field>
          <Field label="Agreed course fee" htmlFor="agreedFee" info={FIELD_INFO.agreedFee} error={errors.agreedFee?.message}>
            <Input
              id="agreedFee"
              type="number"
              min={1}
              {...form.register("agreedFee", { valueAsNumber: true })}
              className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </Field>
          <Field label="Referral bonus" htmlFor="referralBonus" info={FIELD_INFO.referralBonus} error={errors.referralBonus?.message}>
            <Input
              id="referralBonus"
              type="number"
              min={0}
              {...form.register("referralBonus", { valueAsNumber: true })}
              className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </Field>
          <Field label="Referrer" htmlFor="referrerName" info={FIELD_INFO.referrerName} error={errors.referrerName?.message}>
            <Input id="referrerName" {...form.register("referrerName")} />
          </Field>
        </form>
        <DialogFooter>
          <Button type="submit" form="join-form" className="w-fit">
            Mark Joined
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}