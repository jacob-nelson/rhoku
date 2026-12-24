import type { Metadata } from "next";

import { PlatformSignInScreen } from "@/components/screens/platform-sign-in-screen";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return <PlatformSignInScreen />;
}
