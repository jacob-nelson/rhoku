import type { Metadata } from "next";
import { EnquiriesScreen } from "./enquiries-screen";

export const metadata: Metadata = { title: "Enquiries" };

export default function Page() {
  return <EnquiriesScreen />;
}
