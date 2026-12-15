import type { Metadata } from "next";

import { PlatformAcademyScreen } from "@/components/screens/platform-academy-screen";

export const metadata: Metadata = { title: "Academy" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlatformAcademyScreen key={id} id={id} />;
}
