"use client";

import { AuditTrail } from "@/components/screens/audit-trail";
import { AccessDenied } from "@/components/states";
import { accessLevel } from "@/lib/permissions";
import { useAcademy } from "@/lib/store";

export function AuditScreen() {
  const { audit, user, permissions } = useAcademy();
  const level = user ? accessLevel(user.role, "audit", permissions) : "none";
  if (level === "none") return <AccessDenied />;
  return <AuditTrail events={audit} />;
}
