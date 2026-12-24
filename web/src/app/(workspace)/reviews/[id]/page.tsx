import type { Metadata } from "next";

import { ReviewScreen } from "@/components/screens/review-screen";

export const metadata: Metadata = { title: "Review" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewScreen id={id} />;
}
