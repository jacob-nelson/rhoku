"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { OptionSelect } from "@/components/forms/option-select";
import { PageHeader } from "@/components/page-header";
import { AccessDenied } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { accessLevel } from "@/lib/permissions";
import { feeCollectionRulesSchema, type FeeCollectionRulesInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";

function optionalAmount(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

function amountField(value: number | null) {
  return value === null ? "" : String(value);
}

export function FeeCollectionSettingsScreen() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "organization", data.permissions) : "none";
  const rules = data.feeCollectionRules;
  const form = useForm<FeeCollectionRulesInput>({
    resolver: zodResolver(feeCollectionRulesSchema),
    defaultValues: rules,
  });

  if (level === "none" || !data.user) return <AccessDenied />;
  const editable = level === "write";

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow="Organization"
        title="Fee collection"
        description="Optional rules for partial payments and reminders. Everything is off until you turn it on."
        actions={
          <Button variant="outline" asChild>
            <Link href="/organization">Back to organization</Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Rules</CardTitle>
          <CardDescription>Balance on each admission is always calculated from the ledger, not typed in.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            noValidate
            onSubmit={form.handleSubmit(async (values) => {
              if (!editable) return;
              const result = await data.updateFeeCollectionRules(values, data.user!.name);
              if (!result.ok) {
                toast.error(result.message);
                return;
              }
              form.reset(values);
              toast.success("Fee rules saved");
            })}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Minimum per payment (₹)"
                htmlFor="minPayment"
                info="Every payment must be at least this amount. Leave blank to allow any positive amount (flexible fees)."
              >
                <Input
                  id="minPayment"
                  inputMode="numeric"
                  disabled={!editable}
                  defaultValue={amountField(rules.minPaymentAmount)}
                  onChange={(event) =>
                    form.setValue("minPaymentAmount", optionalAmount(event.target.value), { shouldDirty: true })
                  }
                />
              </Field>
              <Field
                label="Required at admission (₹)"
                htmlFor="admissionMin"
                info="The first payment on an admission must meet this minimum—for example a registration fee. Leave blank if there is no admission minimum."
              >
                <Input
                  id="admissionMin"
                  inputMode="numeric"
                  disabled={!editable}
                  defaultValue={amountField(rules.admissionMinimumAmount)}
                  onChange={(event) =>
                    form.setValue("admissionMinimumAmount", optionalAmount(event.target.value), { shouldDirty: true })
                  }
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Clear full fee by"
                info="When the full balance should be cleared. Course end uses the batch end date. Fixed date uses the clear-by date set on each admission."
              >
                <Controller
                  control={form.control}
                  name="clearByMode"
                  render={({ field }) => (
                    <OptionSelect
                      disabled={!editable}
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "off", label: "Off" },
                        { value: "courseEnd", label: "Course end date" },
                        { value: "fixedDate", label: "Fixed date on admission" },
                      ]}
                    />
                  )}
                />
              </Field>
              <Field
                label="If payment exceeds balance"
                info="Block rejects amounts higher than the remaining balance. Record as advance allows overpayment and keeps the extra as credit on the ledger."
              >
                <Controller
                  control={form.control}
                  name="overpaymentPolicy"
                  render={({ field }) => (
                    <OptionSelect
                      disabled={!editable}
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "block", label: "Block overpayment" },
                        { value: "advance", label: "Record as advance" },
                      ]}
                    />
                  )}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Reminder after days without payment"
                htmlFor="inactiveDays"
                info="Send a WhatsApp reminder when the student still owes money and has not paid for this many days. Leave blank to turn off inactive reminders."
              >
                <Input
                  id="inactiveDays"
                  inputMode="numeric"
                  disabled={!editable}
                  defaultValue={amountField(rules.reminderInactiveDays)}
                  onChange={(event) =>
                    form.setValue("reminderInactiveDays", optionalAmount(event.target.value), { shouldDirty: true })
                  }
                />
              </Field>
              <Field
                label="Strong reminder days before clear-by"
                htmlFor="clearByDays"
                info="Send a stronger reminder this many days before the clear-by date (or course end, if you use that mode). Leave blank to skip."
              >
                <Input
                  id="clearByDays"
                  inputMode="numeric"
                  disabled={!editable}
                  defaultValue={amountField(rules.reminderBeforeClearByDays)}
                  onChange={(event) =>
                    form.setValue("reminderBeforeClearByDays", optionalAmount(event.target.value), {
                      shouldDirty: true,
                    })
                  }
                />
              </Field>
            </div>
            {editable ? (
              <div className="flex justify-end">
                <Button type="submit" className="w-fit">
                  Save rules
                </Button>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}