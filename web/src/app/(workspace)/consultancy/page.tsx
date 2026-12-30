import type { Metadata } from "next";
import { ConsultancyScreen } from "./consultancy-screen";

export const metadata: Metadata = { title: "Consultancy" };

export default function Page() {
  return <ConsultancyScreen />;
}
