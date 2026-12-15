import type { Metadata } from "next";

import { ReviewsScreen } from "@/components/screens/reviews-screen";

export const metadata: Metadata = { title: "Google reviews" };

export default function Page() {
  return <ReviewsScreen />;
}
