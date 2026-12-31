"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { AccessDenied } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { FIELD_INFO } from "@/lib/field-info";
import { accessLevel } from "@/lib/permissions";
import { leadTemperatureSettingsSchema, type LeadTemperatureSettingsInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";
import { ENQUIRY_TEMPERATURES } from "@/lib/types";

export function LeadTemperatureSettingsScreen() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "enquiries", data.permissions) : "none";
  const form = useForm<LeadTemperatureSettingsInput>({
    resolver: zodResolver(leadTemperatureSettingsSchema),
    defaultValues: data.leadTemperatureSettings,
  });

  if (level !== "write") return <AccessDenied />;

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow="Enquiries"
        title="Lead temperature"
        description="Counsellors see these descriptions in Rhoku. Follow-up gaps fill next follow-up dates automatically."
      />
      <form
        className="grid gap-8"
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          const result = await data.updateLeadTemperatureSettings(values, data.user!.name);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success("Lead temperature settings saved");
        })}
      >
        {ENQUIRY_TEMPERATURES.map((label) => {
          const key = label.toLowerCase() as "hot" | "warm" | "cold";
          return (
            <section key={key} className="grid gap-4 rounded-xl border p-4">
              <h2 className="text-lg font-medium">{label}</h2>
              <Field label="Description for counsellors" info={FIELD_INFO.temperatureDescription}>
                <Textarea rows={2} {...form.register(`${key}.description`)} />
              </Field>
              <Field label="Days until next follow-up" info={FIELD_INFO.temperatureFollowUpDays}>
                <Input
                  type="number"
                  min={1}
                  {...form.register(`${key}.followUpDays`, { valueAsNumber: true })}
                />
              </Field>
            </section>
          );
        })}

        <section className="grid gap-4 rounded-xl border p-4">
          <h2 className="text-lg font-medium">Automatic cooling suggestion</h2>
          <Field label="Hot inactivity days" info={FIELD_INFO.hotInactivityDays}>
            <Input type="number" min={1} {...form.register("hotInactivityDays", { valueAsNumber: true })} />
          </Field>
        </section>

        <section className="grid gap-4 rounded-xl border p-4">
          <h2 className="text-lg font-medium">WhatsApp templates</h2>
          <p className="text-sm text-muted-foreground">
            Use {"{{name}}"}, {"{{course}}"}, {"{{academy}}"}, and {"{{batchDate}}"} in each template.
          </p>
          {(["hot", "warm", "cold"] as const).map((key) => (
            <Field
              key={key}
              label={`${key.charAt(0).toUpperCase()}${key.slice(1)} template`}
              info={FIELD_INFO.whatsappTemplate}
            >
              <Controller
                control={form.control}
                name={`whatsappTemplates.${key}`}
                render={({ field }) => <Textarea rows={3} {...field} />}
              />
            </Field>
          ))}
        </section>

        <Button type="submit" className="w-fit">
          Save settings
        </Button>
      </form>
    </div>
  );
}