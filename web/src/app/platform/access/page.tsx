import type { Metadata } from "next";

import { PlatformAccessScreen } from "@/components/screens/platform-access-screen";

export const metadata: Metadata = { title: "Access" };

export default function Page() {
  return <PlatformAccessScreen />;
}
