"use client";

import Link from "next/link";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { canManageCourses } from "@/lib/permissions";
import { academySetup } from "@/lib/setup";
import { useAcademy } from "@/lib/store";
import { cn } from "@/lib/utils";

export function SetupBar() {
  const data = useAcademy();
  const setup = academySetup(data);
  const manage = data.user ? canManageCourses(data.user.role, data.permissions) : false;

  if (setup.complete || !setup.next) return null;

  return (
    <div className="border-b bg-[color-mix(in_oklch,var(--sidebar-primary)_12%,white)] px-4 py-3 md:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-2">
          <div className="grid gap-0.5">
            <p className="text-sm font-medium">Set up this academy</p>
            <p className="text-sm text-muted-foreground">
              Create a course, then add the fee plan, syllabus, batch, and class timetable. Next: {setup.next.title}.
            </p>
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {setup.steps.map((step, index) => {
              const current = setup.next?.id === step.id;
              return (
                <li
                  key={step.id}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                    step.done
                      ? "bg-primary/10 text-primary"
                      : current
                        ? "bg-[color:var(--sidebar-primary)] text-[color:var(--sidebar-primary-foreground)]"
                        : "bg-white/80 text-muted-foreground",
                  )}
                >
                  {step.done ? <Check className="size-3" /> : <span>{index + 1}</span>}
                  {step.short}
                </li>
              );
            })}
          </ol>
          {!manage ? (
            <p className="text-sm text-muted-foreground">Ask someone who can manage courses to finish this setup.</p>
          ) : null}
        </div>
        {manage ? (
          <Button asChild className="w-fit">
            <Link href={setup.next.href}>{setup.next.action}</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
