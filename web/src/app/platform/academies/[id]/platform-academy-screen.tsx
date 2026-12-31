"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Facts } from "@/components/facts";
import { Field } from "@/components/field";
import { DateField } from "@/components/forms/date-field";
import { OptionSelect } from "@/components/forms/option-select";
import { PageHeader } from "@/components/page-header";
import { MissingRecord } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FIELD_INFO } from "@/lib/field-info";
import { formatDate } from "@/lib/format";
import {
  formatPlanPrices,
  formatPlanStorage,
  formatStorage,
  moduleLabel,
  seatsInUse,
  statusLabel,
  SUBSCRIPTION_STATUSES,
  type SubscriptionStatus,
} from "@/lib/platform";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import { useAcademy } from "@/lib/store";

export function PlatformAcademyScreen({ id }: { id: string }) {
  const data = useAcademy();
  const router = useRouter();
  const tenant = data.tenants.find((item) => item.id === id || item.slug === id);
  const plan = data.plans.find((item) => item.id === tenant?.planId);
  const [planId, setPlanId] = useState(tenant?.planId ?? "");
  const [status, setStatus] = useState<SubscriptionStatus>(tenant?.status ?? "active");
  const [trialEnds, setTrialEnds] = useState(tenant?.trialEnds ?? "");
  const [graceUntil, setGraceUntil] = useState(tenant?.graceUntil ?? "");

  if (!tenant || !plan) return <MissingRecord href="/platform/academies" label="Back to academies" />;

  const activeStaff = data.staff.filter((person) => person.active).length;
  const used = seatsInUse(tenant, activeStaff);
  const dirty =
    planId !== tenant.planId ||
    status !== tenant.status ||
    trialEnds !== tenant.trialEnds ||
    graceUntil !== tenant.graceUntil;

  async function save() {
    const result = await data.updateAcademySubscription(tenant!.id, { planId, status, trialEnds, graceUntil });
    if (!result.ok) toast.error(result.message);
    else toast.success("Subscription saved");
  }

  async function changeStatus(next: SubscriptionStatus) {
    const result = await data.setAcademyStatus(tenant!.id, next);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setStatus(next);
    toast.success(next === "suspended" ? "Academy suspended" : "Academy restored");
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow="Academy"
        title={tenant.name}
        description={`${tenant.slug} · Administrator ${tenant.adminName}`}
        actions={
          <Button asChild variant="outline">
            <Link href="/platform/academies">Back to academies</Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {plan.name}
            <StatusBadge value={statusLabel(tenant.status)} />
          </CardTitle>
          <CardDescription>
            {formatPlanPrices(plan)}. {plan.summary}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Facts
            items={[
              { label: "Administrator", value: `${tenant.adminName} · ${tenant.adminEmail}` },
              { label: "Started", value: formatDate(tenant.startedOn) },
              { label: "Staff seats", value: `${used} of ${plan.staffSeats}` },
              { label: "Storage", value: `${formatStorage(tenant.storageMb)} of ${formatPlanStorage(plan.storageGb)}` },
              { label: "CSV export", value: plan.csvExport ? "Included" : "Not on this plan" },
              { label: "Modules", value: plan.modules.map((item) => moduleLabel(item)).join(", ") },
              ...(tenant.trialEnds ? [{ label: "Trial ends", value: formatDate(tenant.trialEnds) }] : []),
              ...(tenant.graceUntil ? [{ label: "Grace until", value: formatDate(tenant.graceUntil) }] : []),
            ]}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
          <CardDescription>Plan, status, trial end, and grace. Each change is written to the platform audit.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Plan" htmlFor="plan" info="Controls modules, seats, and storage limits for this academy.">
              <OptionSelect
                id="plan"
                value={planId}
                onChange={setPlanId}
                options={data.plans.map((item) => ({ value: item.id, label: item.name }))}
              />
            </Field>
            <Field label="Status" htmlFor="status" info="Active, trial, past due, suspended, or cancelled— affects desk access.">
              <OptionSelect
                id="status"
                value={status}
                onChange={(value) => setStatus(value as SubscriptionStatus)}
                options={SUBSCRIPTION_STATUSES.map((item) => ({ value: item, label: statusLabel(item) }))}
              />
            </Field>
            <Field label="Trial ends" htmlFor="trialEnds" info={FIELD_INFO.trialEnds}>
              <DateField id="trialEnds" label="Pick a date" value={trialEnds} onChange={setTrialEnds} clearable />
            </Field>
            <Field label="Grace until" htmlFor="graceUntil" info={FIELD_INFO.graceUntil}>
              <DateField id="graceUntil" label="Pick a date" value={graceUntil} onChange={setGraceUntil} clearable />
            </Field>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {tenant.status === "suspended" ? (
              <Button type="button" variant="outline" onClick={() => changeStatus("active")}>
                Restore academy
              </Button>
            ) : tenant.status === "cancelled" ? null : (
              <Button type="button" variant="outline" onClick={() => changeStatus("suspended")}>
                Suspend academy
              </Button>
            )}
            <Button type="button" disabled={!dirty} onClick={save}>
              Save changes
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Support</CardTitle>
          <CardDescription>
            Reset the administrator when the academy asks, or enter the academy as that administrator. The support
            session is marked on both audit trails.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const result = await data.resetTenantAdmin(tenant.id);
              if (!result.ok) toast.error(result.message);
              else toast.success(`Password set to ${DEMO_PASSWORD}`);
            }}
          >
            Reset administrator
          </Button>
          <Button
            type="button"
            onClick={async () => {
              const result = await data.beginSupport(tenant.id);
              if (!result.ok) {
                toast.error(result.message);
                return;
              }
              toast.success("Support session started");
              router.push(result.href);
            }}
          >
            Enter academy
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
