import type { Metadata } from "next";

import { AdmissionTests } from "@/components/screens/admission-tests-screen";

export const metadata: Metadata = { title: "Assessments" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdmissionTests id={id} />;
}
