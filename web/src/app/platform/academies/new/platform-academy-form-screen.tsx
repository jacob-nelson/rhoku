"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isoDate } from "@/lib/dates";
import { FIELD_INFO } from "@/lib/field-info";
import { academyCreateSchema, type AcademyCreateInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";

function plusDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function PlatformAcademyFormScreen() {
  const { plans, createAcademy } = useAcademy();
  const router = useRouter();
  const [slugTouched, setSlugTouched] = useState(false);
  const [startMode, setStartMode] = useState<"trial" | "active">("trial");
  const [planId, setPlanId] = useState(plans.find((plan) => !plan.named)?.id ?? plans[0]?.id ?? "");
  const form = useForm<AcademyCreateInput>({
    resolver: zodResolver(academyCreateSchema),
    defaultValues: {
      name: "",
      slug: "",
      adminName: "",
      adminEmail: "",
      planId,
      start: "trial",
      date: plusDays(30),
    },
  });

  async function submit(values: AcademyCreateInput) {
    const result = await createAcademy(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Academy created");
    router.push(`/platform/academies/${result.id}`);
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow="Academies"
        title="Create an academy"
        description="Name, address slug, the first administrator, and the plan they start on."
        actions={
          <Button asChild variant="outline">
            <Link href="/platform/academies">Back to academies</Link>
          </Button>
        }
      />
      <Card>
        <CardContent>
          <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(submit)}>
            <Field label="Academy name" htmlFor="name" error={form.formState.errors.name?.message}>
              <Input
                id="name"
                {...form.register("name")}
                onBlur={(event) => {
                  form.register("name").onBlur(event);
                  if (!slugTouched) form.setValue("slug", slugify(event.target.value), { shouldValidate: true });
                }}
              />
            </Field>
            <Field label="Slug" htmlFor="slug" info={FIELD_INFO.academySlug} error={form.formState.errors.slug?.message}>
              <Input
                id="slug"
                {...form.register("slug")}
                onChange={(event) => {
                  setSlugTouched(true);
                  form.setValue("slug", event.target.value, { shouldValidate: true });
                }}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Administrator name" htmlFor="adminName" error={form.formState.errors.adminName?.message}>
                <Input id="adminName" {...form.register("adminName")} />
              </Field>
              <Field label="Administrator email" htmlFor="adminEmail" error={form.formState.errors.adminEmail?.message}>
                <Input id="adminEmail" type="email" {...form.register("adminEmail")} />
              </Field>
            </div>
            <Field label="Plan" htmlFor="planId" info="Sets desk modules, staff seats, and storage for the new academy." error={form.formState.errors.planId?.message}>
              <OptionSelect
                id="planId"
                value={planId}
                onChange={(value) => {
                  setPlanId(value);
                  form.setValue("planId", value, { shouldValidate: true });
                }}
                options={plans.map((plan) => ({
                  value: plan.id,
                  label: plan.named ? `${plan.name} (named)` : plan.name,
                }))}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Starts as" htmlFor="start" info="Trial limits access until the end date; active is billed from the start date." error={form.formState.errors.start?.message}>
                <OptionSelect
                  id="start"
                  value={startMode}
                  onChange={(value) => {
                    const next = value === "active" ? "active" : "trial";
                    setStartMode(next);
                    form.setValue("start", next, { shouldValidate: true });
                    form.setValue("date", next === "trial" ? plusDays(30) : isoDate(new Date()));
                  }}
                  options={[
                    { value: "trial", label: "Trial" },
                    { value: "active", label: "Active" },
                  ]}
                />
              </Field>
              <Field
                label={startMode === "trial" ? "Trial ends" : "Start date"}
                htmlFor="date"
                error={form.formState.errors.date?.message}
              >
                <Controller
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <DateField
                      id="date"
                      label={startMode === "trial" ? "Trial ends" : "Start date"}
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(form.formState.errors.date)}
                    />
                  )}
                />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" className="w-fit">
                Create academy
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
