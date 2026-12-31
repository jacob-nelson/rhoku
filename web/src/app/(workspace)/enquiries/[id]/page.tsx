import type { Metadata } from "next";
import { EnquiryProfileScreen } from "./enquiry-profile-screen";

export const metadata: Metadata = { title: "Enquiry" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EnquiryProfileScreen id={id} />;
}
