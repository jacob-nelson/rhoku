import type { Metadata } from "next";

import { PlatformPlansScreen } from "./platform-plans-screen";

export const metadata: Metadata = { title: "Plans" };

export default function Page() {
  return <PlatformPlansScreen />;
}
