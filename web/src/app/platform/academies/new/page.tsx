import type { Metadata } from "next";

import { PlatformAcademyFormScreen } from "./platform-academy-form-screen";

export const metadata: Metadata = { title: "Create academy" };

export default function Page() {
  return <PlatformAcademyFormScreen />;
}
