import type { Metadata } from "next";

import { PlatformSupportScreen } from "@/components/screens/platform-support-screen";

export const metadata: Metadata = { title: "Access" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlatformSupportScreen id={id} section="access" />;
}
