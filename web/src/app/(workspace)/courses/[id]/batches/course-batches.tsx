"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { BatchForm, useCourseSection } from "@/components/screens/course-shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { onBatch } from "@/lib/records";

export function CourseBatches({ id }: { id: string }) {
  const { data, course, manage } = useCourseSection(id);
  const batches = data.batches.filter((batch) => batch.courseId === id);
  if (!course || !data.user) return null;

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Batches</CardTitle>
          <CardDescription>
            Open a batch for its staff and students. Classes and assessments for this course are on their own pages.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          {manage ? <BatchForm courseId={course.id} durationWeeks={course.durationWeeks} /> : null}
          {batches.length === 0 ? <p className="text-sm text-muted-foreground">No batch yet. Open the first batch for this course.</p> : null}
          {batches.map((batch) => {
            const students = data.admissions.filter((admission) => onBatch(admission, batch.id)).length;
            const staff = batch.staffIds.length;
            return (
              <Link
                key={batch.id}
                href={`/courses/${course.id}/batches/${batch.id}`}
                className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2.5 hover:bg-muted"
              >
                <span>
                  <span className="block font-medium">{batch.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatDate(batch.startsOn)} – {formatDate(batch.endsOn)}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>
                    {batch.schedule.length} {batch.schedule.length === 1 ? "class" : "classes"}
                    <span className="mx-1.5">·</span>
                    {staff} staff
                    <span className="mx-1.5">·</span>
                    {students} {students === 1 ? "student" : "students"}
                  </span>
                  <ChevronRight className="size-4" />
                </span>
              </Link>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
