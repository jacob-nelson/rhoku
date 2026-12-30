import type { Metadata } from "next";

import { StaffEditScreen } from "./staff-edit-screen";

export const metadata: Metadata = { title: "Edit staff" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StaffEditScreen id={id} />;
}
