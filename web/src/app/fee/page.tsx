import { Suspense } from "react";

import { PublicFeeStatement } from "./public-fee-statement";

export default function PublicFeeStatementPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-lg items-center p-6">
          <p className="text-sm text-muted-foreground">Loading fee statement…</p>
        </main>
      }
    >
      <PublicFeeStatement />
    </Suspense>
  );
}