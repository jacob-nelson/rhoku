import type { Metadata } from "next";

import { PlatformAcademiesScreen } from "./platform-academies-screen";

export const metadata: Metadata = { title: "Academies" };

export default function Page() {
  return <PlatformAcademiesScreen />;
}
