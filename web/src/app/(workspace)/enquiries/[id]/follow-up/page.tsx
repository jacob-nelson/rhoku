import type { Metadata } from "next";

import { EnquiryFollowUpScreen } from "../enquiry-follow-up-screen";

export const metadata: Metadata = { title: "Follow-up" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EnquiryFollowUpScreen id={id} />;
}