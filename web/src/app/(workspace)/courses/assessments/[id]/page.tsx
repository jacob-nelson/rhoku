import type { Metadata } from "next";

import { TestDetailScreen } from "./test-detail-screen";

export const metadata: Metadata = { title: "Assessment" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TestDetailScreen key={id} id={id} />;
}
