import type { AcademyData, CourseOffering } from "@/lib/types";

export type SetupStepId = "course" | "fees" | "syllabus" | "batch" | "classes";

export interface SetupStep {
  id: SetupStepId;
  title: string;
  short: string;
  instruction: string;
  action: string;
  href: string;
  done: boolean;
}

export function academySetup(data: Pick<AcademyData, "courses" | "batches">) {
  const course = focusCourse(data);
  const batches = course ? data.batches.filter((batch) => batch.courseId === course.id) : [];
  const hasClass = batches.some((batch) => batch.schedule.length > 0);
  const courseHref = course ? `/courses/${course.id}` : "/courses/new";

  const steps: SetupStep[] = [
    {
      id: "course",
      title: "Create a course",
      short: "Course",
      instruction: "Add the first course with its duration and fee. Enquiries and admissions use this catalogue.",
      action: "Create course",
      href: "/courses/new",
      done: data.courses.length > 0,
    },
    {
      id: "fees",
      title: "Add a fee plan",
      short: "Fee plan",
      instruction: "Say how the course fee is collected, such as one payment on joining or two instalments. A student cannot join without a plan.",
      action: "Add fee plan",
      href: course ? `${courseHref}/fees` : "/courses",
      done: Boolean(course?.feePlans.length),
    },
    {
      id: "syllabus",
      title: "Add the syllabus",
      short: "Syllabus",
      instruction: "List the topics taught on this course and the hours for each. Classes can follow this list.",
      action: "Add syllabus",
      href: course ? `${courseHref}/syllabus` : "/courses",
      done: Boolean(course?.syllabus.length),
    },
    {
      id: "batch",
      title: "Open a batch",
      short: "Batch",
      instruction: "Create the first batch with start and end dates. Students join into a batch.",
      action: "Open batch",
      href: course ? `${courseHref}/batches` : "/courses/batches",
      done: batches.length > 0,
    },
    {
      id: "classes",
      title: "Add the class timetable",
      short: "Classes",
      instruction: "Put the first class on the batch calendar, with the date, time, and topic.",
      action: "Add class",
      href: course ? `${courseHref}/classes` : "/courses/classes",
      done: hasClass,
    },
  ];

  const next = steps.find((step) => !step.done) ?? null;
  return {
    steps,
    next,
    course,
    complete: next === null,
    doneCount: steps.filter((step) => step.done).length,
  };
}

export function continueSetupAfter(
  data: Pick<AcademyData, "courses" | "batches">,
  completed: SetupStepId,
  courseId?: string,
) {
  const setup = academySetup(data);
  if (setup.complete || setup.next?.id !== completed) return null;
  if (courseId && setup.course && setup.course.id !== courseId) return null;
  return setupHrefAfter(completed, setup.course?.id ?? courseId ?? null);
}

function setupHrefAfter(completed: SetupStepId, courseId: string | null) {
  if (completed === "course") return courseId ? `/courses/${courseId}/fees` : "/courses/new";
  if (completed === "fees") return courseId ? `/courses/${courseId}/syllabus` : "/courses";
  if (completed === "syllabus") return courseId ? `/courses/${courseId}/batches` : "/courses/batches";
  if (completed === "batch") return courseId ? `/courses/${courseId}/classes` : "/courses/classes";
  return "/dashboard";
}

export function setupHighlight(active: boolean, surface: "light" | "dark" = "light") {
  if (!active) return "";
  return surface === "dark"
    ? "ring-2 ring-[color:var(--sidebar-primary)] ring-offset-2 ring-offset-[color:var(--sidebar)]"
    : "ring-2 ring-[color:var(--sidebar-primary)] ring-offset-2 ring-offset-background";
}

function focusCourse(data: Pick<AcademyData, "courses" | "batches">): CourseOffering | undefined {
  return (
    data.courses.find((course) => {
      const batches = data.batches.filter((batch) => batch.courseId === course.id);
      return course.feePlans.length === 0 || course.syllabus.length === 0 || batches.length === 0 || batches.every((batch) => batch.schedule.length === 0);
    }) ?? data.courses[0]
  );
}
