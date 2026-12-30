import type { Metadata } from "next";
import { CoursesScreen } from "./courses-screen";

export const metadata: Metadata = { title: "Courses" };

export default function Page() {
  return <CoursesScreen />;
}
