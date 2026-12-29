"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatInr } from "@/lib/format";
import { billingLabel, formatStorage, moduleLabel, PLAN_MODULES, type CatalogPlan, type PlanModule } from "@/lib/platform";
import { useAcademy } from "@/lib/store";
import { cn } from "@/lib/utils";

function clonePlan(plan: CatalogPlan): CatalogPlan {
  return { ...plan, modules: [...plan.modules] };
}

export function PlatformPlansScreen() {
  const { plans, updatePlan } = useAcademy();
  const [selectedId, setSelectedId] = useState(plans[0]?.id ?? "");
  const selected = plans.find((plan) => plan.id === selectedId) ?? plans[0];
  const [draft, setDraft] = useState<CatalogPlan | null>(selected ? clonePlan(selected) : null);

  if (!selected || !draft) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <PageHeader eyebrow="Plans" title="Plan catalog" description="No plans are on the catalog yet." />
      </div>
    );
  }

  const normalized: CatalogPlan = {
    ...draft,
    name: draft.name.trim(),
    summary: draft.summary.trim(),
    modules: PLAN_MODULES.map((item) => item.id).filter((id) => draft.modules.includes(id)),
  };
  const dirty = JSON.stringify(normalized) !== JSON.stringify(selected);

  function choose(id: string) {
    const next = plans.find((plan) => plan.id === id);
    if (!next) return;
    setSelectedId(id);
    setDraft(clonePlan(next));
  }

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
        description="Modules, staff seats, storage, export, and price. A new academy takes one of these plans."
      />
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <div className="grid content-start gap-2">
          {plans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => choose(plan.id)}
              className={cn(
                "rounded-lg px-3 py-3 text-left ring-1 ring-foreground/10",
                plan.id === selected.id ? "bg-muted" : "bg-card hover:bg-muted/60",
              )}
            >
              <span className="block text-sm font-medium">{plan.name}</span>
              <span className="text-xs text-muted-foreground">
                {formatInr(plan.priceInr)} / {billingLabel(plan)}
                {plan.named ? " · Named" : ""}
              </span>
            </button>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{selected.name}</CardTitle>
            <CardDescription>
              {selected.named
                ? "Named subscription. It stays on this academy and is not the public catalog price."
                : "Offered when an academy is created."}{" "}
              Includes {formatStorage(selected.storageMb)} and {selected.staffSeats} staff seats.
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
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price (INR)" htmlFor="plan-price">
                <Input
                  id="plan-price"
                  type="number"
                  min={0}
                  value={draft.priceInr}
                  onChange={(event) => setDraft({ ...draft, priceInr: Number(event.target.value) })}
                />
              </Field>
              <Field label="Staff seats" htmlFor="plan-seats">
                <Input
                  id="plan-seats"
                  type="number"
                  min={1}
                  value={draft.staffSeats}
                  onChange={(event) => setDraft({ ...draft, staffSeats: Number(event.target.value) })}
                />
              </Field>
              <Field label="Storage (MB)" htmlFor="plan-storage">
                <Input
                  id="plan-storage"
                  type="number"
                  min={0}
                  value={draft.storageMb}
                  onChange={(event) => setDraft({ ...draft, storageMb: Number(event.target.value) })}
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
            <div className="flex justify-end">
              <Button type="button" disabled={!dirty} onClick={save}>
                Save plan
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
