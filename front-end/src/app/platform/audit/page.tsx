import type { Metadata } from "next";

import { PlatformAuditScreen } from "@/components/screens/platform-audit-screen";

export const metadata: Metadata = { title: "Audit" };

export default function Page() {
  return <PlatformAuditScreen />;
}
