"use client";

import { toast } from "sonner";

import { FeePlanForm, useCourseSection } from "@/components/screens/course-shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatInr } from "@/lib/format";
import { scheduleAmounts } from "@/lib/records";

export function CourseFees({ id }: { id: string }) {
  const { data, course, manage } = useCourseSection(id);
  if (!course || !data.user) return null;

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Fee plans</CardTitle>
          <CardDescription>
            How this course fee is collected. Each instalment has its own due date, and the parts add up to 100%.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {manage ? <FeePlanForm courseId={course.id} /> : null}
          {course.feePlans.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fee plans yet. Add one so a student can join this course.</p>
          ) : (
            <ul className="grid gap-3">
              {course.feePlans.map((plan) => (
                <li key={plan.id} className="grid gap-2 rounded-lg bg-muted/40 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">{plan.name}</p>
                    {manage ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="w-fit"
                        onClick={async () => {
                          await data.removeFeePlan(course.id, plan.id, data.user!.name);
                          toast.success("Fee plan removed");
                        }}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                  <ul className="grid gap-1">
                    {scheduleAmounts(course.fee, plan.parts).map((part) => (
                      <li key={`${plan.id}-${part.label}-${part.percent}`} className="flex items-center justify-between gap-3 text-sm">
                        <span>
                          {part.label}
                          <span className="ml-2 text-muted-foreground">{part.percent}%</span>
                          <span className="ml-2 text-muted-foreground">Due {formatDate(part.dueOn)}</span>
                        </span>
                        <span className="tabular-nums">{formatInr(part.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
