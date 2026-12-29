import type { Metadata } from "next";
import { Suspense } from "react";

import { CourseFormScreen } from "@/components/screens/course-form-screen";

export const metadata: Metadata = { title: "New course" };

export default function Page() {
  return (
    <Suspense>
      <CourseFormScreen />
    </Suspense>
  );
}
