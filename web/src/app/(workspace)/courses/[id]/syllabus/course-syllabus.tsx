"use client";

import { toast } from "sonner";

import { SyllabusForm, useCourseSection } from "@/components/screens/course-shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function CourseSyllabus({ id }: { id: string }) {
  const { data, course, manage } = useCourseSection(id);
  if (!course || !data.user) return null;

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Syllabus</CardTitle>
          <CardDescription>Topics taught on this course, with the hours set aside for each.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {course.syllabus.length === 0 ? (
            <p className="text-sm text-muted-foreground">No topics yet. Add the first topic taught on this course.</p>
          ) : (
            <ul className="grid gap-2">
              {course.syllabus.map((topic) => (
                <li key={topic.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="font-medium">{topic.title}</span>
                    <span className="ml-2 text-muted-foreground">{topic.hours} hrs</span>
                  </span>
                  {manage ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-fit"
                      onClick={async () => {
                        await data.removeSyllabusTopic(course.id, topic.id, data.user!.name);
                        toast.success("Topic removed");
                      }}
                    >
                      Remove
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {manage ? <SyllabusForm courseId={course.id} /> : null}
        </CardContent>
      </Card>
    </div>
  );
}
