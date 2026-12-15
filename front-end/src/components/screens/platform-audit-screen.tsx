"use client";

import { AuditTrail } from "@/components/screens/audit-screen";
import { useAcademy } from "@/lib/store";

export function PlatformAuditScreen() {
  const { platformAudit } = useAcademy();
  return (
    <AuditTrail
      events={platformAudit}
      eyebrow="Audit"
      title="Platform audit"
      description="Academy lifecycle, plan changes, billing status, and support sign-ins. Visible only on the platform."
    />
  );
}
