"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FIELD_INFO } from "@/lib/field-info";
import {
  formatPlanPrices,
  formatPlanStorage,
  moduleLabel,
  PLAN_MODULES,
  type CatalogPlan,
  type PlanModule,
} from "@/lib/platform";
import { useAcademy } from "@/lib/store";
import { cn } from "@/lib/utils";

const NEW_PLAN_ID = "new";

function clonePlan(plan: CatalogPlan): CatalogPlan {
  return { ...plan, modules: [...plan.modules] };
}

function blankPlan(): CatalogPlan {
  return {
    id: NEW_PLAN_ID,
    name: "",
    summary: "",
    modules: ["enquiries", "admissions", "staff"],
    staffSeats: 8,
    storageGb: 2,
    csvExport: false,
    priceInr: 0,
    priceAnnualInr: 0,
    named: false,
  };
}

export function PlatformPlansScreen() {
  const { plans, createPlan, updatePlan } = useAcademy();
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState(plans[0]?.id ?? "");
  const selected = creating ? blankPlan() : (plans.find((plan) => plan.id === selectedId) ?? plans[0]);
  const [draft, setDraft] = useState<CatalogPlan | null>(selected ? clonePlan(selected) : blankPlan());

  function startCreate() {
    setCreating(true);
    setSelectedId(NEW_PLAN_ID);
    setDraft(blankPlan());
  }

  function choose(id: string) {
    const next = plans.find((plan) => plan.id === id);
    if (!next) return;
    setCreating(false);
    setSelectedId(id);
    setDraft(clonePlan(next));
  }

  if (!creating && plans.length === 0) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <PageHeader
          eyebrow="Plans"
          title="Plan catalog"
          description="No plans are on the catalog yet."
          actions={
            <Button type="button" onClick={startCreate}>
              New plan
            </Button>
          }
        />
        <EmptyState
          title="No plans yet"
          description="Create a plan with modules, staff seats, storage, and monthly and annual prices. A new academy takes one of these plans."
          action={
            <Button type="button" className="w-fit" onClick={startCreate}>
              New plan
            </Button>
          }
        />
      </div>
    );
  }

  if (!draft || !selected) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <PageHeader eyebrow="Plans" title="Plan catalog" description="Choose a plan to edit it." />
      </div>
    );
  }

  const normalized: CatalogPlan = {
    ...draft,
    name: draft.name.trim(),
    summary: draft.summary.trim(),
    modules: PLAN_MODULES.map((item) => item.id).filter((id) => draft.modules.includes(id)),
  };
  const dirty = creating || JSON.stringify(normalized) !== JSON.stringify(selected);
  const canSave =
    dirty &&
    normalized.name.length > 0 &&
    normalized.summary.length > 0 &&
    normalized.modules.length > 0 &&
    normalized.staffSeats > 0 &&
    normalized.storageGb > 0;

  function toggleModule(id: PlanModule, checked: boolean) {
    setDraft((current) => {
      if (!current) return current;
      const modules = checked
        ? [...current.modules, id]
        : current.modules.filter((item) => item !== id);
      return { ...current, modules };
    });
  }

  async function save() {
    if (creating) {
      const result = await createPlan({
        name: normalized.name,
        summary: normalized.summary,
        modules: normalized.modules,
        staffSeats: normalized.staffSeats,
        storageGb: normalized.storageGb,
        csvExport: normalized.csvExport,
        priceInr: normalized.priceInr,
        priceAnnualInr: normalized.priceAnnualInr,
        named: normalized.named,
      });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setCreating(false);
      setSelectedId(result.id);
      setDraft({ ...normalized, id: result.id });
      toast.success("Plan created");
      return;
    }

    const result = await updatePlan(normalized);
    if (!result.ok) toast.error(result.message);
    else {
      setDraft(normalized);
      toast.success("Plan saved");
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Plans"
        title="Plan catalog"
        description="Modules, staff seats, storage, export, and monthly and annual prices. A new academy takes one of these plans."
        actions={
          <Button type="button" onClick={startCreate}>
            New plan
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <div className="grid content-start gap-2">
          {creating ? (
            <div className="rounded-lg bg-muted px-3 py-3 text-left ring-1 ring-foreground/10">
              <span className="block text-sm font-medium">{normalized.name || "New plan"}</span>
              <span className="text-xs text-muted-foreground">Not saved yet</span>
            </div>
          ) : null}
          {plans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => choose(plan.id)}
              className={cn(
                "rounded-lg px-3 py-3 text-left ring-1 ring-foreground/10",
                !creating && plan.id === selected.id ? "bg-muted" : "bg-card hover:bg-muted/60",
              )}
            >
              <span className="block text-sm font-medium">{plan.name}</span>
              <span className="text-xs text-muted-foreground">
                {formatPlanPrices(plan)}
                {plan.named ? " · Named" : ""}
              </span>
            </button>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{creating ? "New plan" : selected.name}</CardTitle>
            <CardDescription>
              {creating
                ? "Set the modules, staff seats, storage, and monthly and annual prices. Academies can take this plan when they are created."
                : selected.named
                  ? "Named subscription. It stays on this academy and is not the public catalog price."
                  : "Offered when an academy is created."}{" "}
              {creating
                ? null
                : `Includes ${formatPlanStorage(selected.storageGb)} and ${selected.staffSeats} staff seats.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field label="Name" htmlFor="plan-name">
              <Input
                id="plan-name"
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </Field>
            <Field label="Summary" htmlFor="plan-summary">
              <Input
                id="plan-summary"
                value={draft.summary}
                onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Price / month (INR)" htmlFor="plan-price">
                <Input
                  id="plan-price"
                  type="number"
                  min={0}
                  value={draft.priceInr}
                  onChange={(event) => setDraft({ ...draft, priceInr: Number(event.target.value) })}
                />
              </Field>
              <Field label="Annual price (INR)" htmlFor="plan-annual-price">
                <Input
                  id="plan-annual-price"
                  type="number"
                  min={0}
                  value={draft.priceAnnualInr}
                  onChange={(event) => setDraft({ ...draft, priceAnnualInr: Number(event.target.value) })}
                />
              </Field>
              <Field label="Staff seats" htmlFor="plan-seats" info={FIELD_INFO.planStaffSeats}>
                <Input
                  id="plan-seats"
                  type="number"
                  min={1}
                  value={draft.staffSeats}
                  onChange={(event) => setDraft({ ...draft, staffSeats: Number(event.target.value) })}
                />
              </Field>
              <Field label="Storage (GB)" htmlFor="plan-storage" info={FIELD_INFO.planStorage}>
                <Input
                  id="plan-storage"
                  type="number"
                  min={1}
                  value={draft.storageGb}
                  onChange={(event) => setDraft({ ...draft, storageGb: Number(event.target.value) })}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={draft.csvExport}
                onCheckedChange={(value) => setDraft({ ...draft, csvExport: value === true })}
              />
              CSV export
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={draft.named}
                onCheckedChange={(value) => setDraft({ ...draft, named: value === true })}
              />
              Named subscription
            </label>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">Modules</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {PLAN_MODULES.map((module) => (
                  <label key={module.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={draft.modules.includes(module.id)}
                      onCheckedChange={(value) => toggleModule(module.id, value === true)}
                    />
                    {moduleLabel(module.id)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              {creating ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCreating(false);
                    const next = plans.find((plan) => plan.id === selectedId) ?? plans[0];
                    if (next) {
                      setSelectedId(next.id);
                      setDraft(clonePlan(next));
                    } else {
                      setDraft(null);
                    }
                  }}
                >
                  Cancel
                </Button>
              ) : null}
              <Button type="button" disabled={!canSave} onClick={save}>
                {creating ? "Create plan" : "Save plan"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
