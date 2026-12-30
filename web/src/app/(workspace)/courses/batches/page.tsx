import type { Metadata } from "next";

import { BatchesScreen } from "./batches-screen";

export const metadata: Metadata = { title: "Batches" };

export default function Page() {
  return <BatchesScreen />;
}
