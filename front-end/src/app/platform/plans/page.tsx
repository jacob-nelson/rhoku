import type { Metadata } from "next";

import { PlatformPlansScreen } from "@/components/screens/platform-plans-screen";

export const metadata: Metadata = { title: "Plans" };

export default function Page() {
  return <PlatformPlansScreen />;
}
