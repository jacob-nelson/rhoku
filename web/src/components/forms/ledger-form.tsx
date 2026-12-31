"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FIELD_INFO } from "@/lib/field-info";
import { ledgerSchema, type LedgerInput } from "@/lib/schemas";
import { PAYMENT_MODES } from "@/lib/types";
import { isoDate } from "@/lib/dates";

export function LedgerForm({
  balance,
  paid,
  rules,
  isFirstPayment,
  onSubmit,
}: {
  balance: number;
  paid: number;
  rules?: {
    overpaymentPolicy?: "block" | "advance";
    minPaymentAmount?: number | null;
    admissionMinimumAmount?: number | null;
  };
  isFirstPayment?: boolean;
  onSubmit: (values: LedgerInput) => void;
}) {
  const schema = ledgerSchema(balance, paid, { ...rules, isFirstPayment });
  const form = useForm<LedgerInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: "payment",
      amount: undefined,
      date: isoDate(new Date()),
      mode: "UPI",
      reference: "",
      note: "",
    },
  });
  const errors = form.formState.errors;

  return (
    <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Entry" info={FIELD_INFO.ledgerKind} error={errors.kind?.message}>
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <OptionSelect
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "payment", label: "Payment" },
                  { value: "refund", label: "Refund" },
                ]}
              />
            )}
          />
        </Field>
        <Field label="Mode" info={FIELD_INFO.ledgerMode} error={errors.mode?.message}>
          <Controller
            control={form.control}
            name="mode"
            render={({ field }) => (
              <OptionSelect
                value={field.value}
                onChange={field.onChange}
                options={PAYMENT_MODES}
                invalid={!!errors.mode}
              />
            )}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount" htmlFor="amount" info={FIELD_INFO.ledgerAmount} error={errors.amount?.message}>
          <Input
            id="amount"
            type="number"
            min={1}
            {...form.register("amount", { valueAsNumber: true })}
            aria-invalid={!!errors.amount}
            className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </Field>
        <Field label="Date" info="Date the payment or refund was received, not the receipt print date." error={errors.date?.message}>
          <Controller
            control={form.control}
            name="date"
            render={({ field }) => (
              <DateField
                id="ledgerDate"
                label="Date"
                value={field.value}
                onChange={field.onChange}
                invalid={!!errors.date}
              />
            )}
          />
        </Field>
      </div>
      <Field label="Reference" htmlFor="reference" info={FIELD_INFO.ledgerReference} error={errors.reference?.message}>
        <Input id="reference" placeholder="UPI ref, cheque no., transaction id" {...form.register("reference")} />
      </Field>
      <Field label="Note" htmlFor="note" info={FIELD_INFO.ledgerNote} error={errors.note?.message}>
        <Input id="note" {...form.register("note")} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" className="w-fit">
          Save entry
        </Button>
      </div>
    </form>
  );
}
