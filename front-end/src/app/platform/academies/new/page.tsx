import type { Metadata } from "next";

import { PlatformAcademyFormScreen } from "@/components/screens/platform-academy-form-screen";

export const metadata: Metadata = { title: "Create academy" };

export default function Page() {
  return <PlatformAcademyFormScreen />;
}
