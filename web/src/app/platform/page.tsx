import type { Metadata } from "next";

import { PlatformOverviewScreen } from "./platform-overview-screen";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <PlatformOverviewScreen />;
}
