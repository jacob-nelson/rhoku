"use client";

import { CourseEditor, useCourseSection } from "@/components/screens/course-shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatInr } from "@/lib/format";

export function CourseDetails({ id }: { id: string }) {
  const { data, course, manage } = useCourseSection(id);
  if (!course || !data.user) return null;

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Duration and fee</CardTitle>
          <CardDescription>
            {course.durationWeeks} weeks · {formatInr(course.fee)}
            {course.opensPlacement ? " · Joining opens an internal placement." : ""}
          </CardDescription>
        </CardHeader>
        {manage ? (
          <CardContent>
            <CourseEditor course={course} />
          </CardContent>
        ) : null}
      </Card>
    </div>
  );
}
