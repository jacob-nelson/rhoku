import type { Metadata } from "next";

import { ReviewsScreen } from "./reviews-screen";

export const metadata: Metadata = { title: "Google reviews" };

export default function Page() {
  return <ReviewsScreen />;
}
