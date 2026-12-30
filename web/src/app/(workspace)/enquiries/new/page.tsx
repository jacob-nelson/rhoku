import type { Metadata } from "next";
import { EnquiryFormScreen } from "./enquiry-form-screen";

export const metadata: Metadata = { title: "New enquiry" };

export default function Page() {
  return <EnquiryFormScreen />;
}
