import type { Metadata } from "next";

import { EnquiryActivityScreen } from "../enquiry-activity-screen";

export const metadata: Metadata = { title: "Activity" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EnquiryActivityScreen id={id} />;
}