import type { Metadata } from "next";

import { PlatformAccessScreen } from "./platform-access-screen";

export const metadata: Metadata = { title: "Access" };

export default function Page() {
  return <PlatformAccessScreen />;
}
