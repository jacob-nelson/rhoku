import type { Metadata } from "next";

import { ReviewConnectionScreen } from "@/components/screens/review-connection-screen";

export const metadata: Metadata = { title: "Google connection" };

export default function Page() {
  return <ReviewConnectionScreen />;
}
