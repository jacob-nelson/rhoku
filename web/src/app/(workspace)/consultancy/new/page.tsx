import type { Metadata } from "next";
import { ConsultancyFormScreen } from "./consultancy-form-screen";

export const metadata: Metadata = { title: "New candidate" };

export default function Page() {
  return <ConsultancyFormScreen />;
}
