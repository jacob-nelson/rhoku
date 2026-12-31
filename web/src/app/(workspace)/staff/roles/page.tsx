import type { Metadata } from "next";

import { StaffRoles } from "@/components/screens/staff-roles";
import { StaffShell } from "@/components/screens/staff-shell";
import { StaffSubscriptionCard } from "@/components/screens/staff-subscription-card";

export const metadata: Metadata = { title: "Access" };

export default function Page() {
  return (
    <StaffShell>
      <div className="grid gap-6">
        <StaffSubscriptionCard />
        <StaffRoles />
      </div>
    </StaffShell>
  );
}
