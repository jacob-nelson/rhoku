import type { Metadata } from "next";

import { OrganizationScreen } from "@/components/screens/organization-screen";

export const metadata: Metadata = { title: "Organization" };

export default function Page() {
  return <OrganizationScreen />;
}
