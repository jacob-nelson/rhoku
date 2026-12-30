import type { Metadata } from "next";
import { CourseBatch } from "./course-batch";

export const metadata: Metadata = { title: "Batch" };

export default async function Page({ params }: { params: Promise<{ id: string; batchId: string }> }) {
  const { id, batchId } = await params;
  return <CourseBatch id={id} batchId={batchId} />;
}
