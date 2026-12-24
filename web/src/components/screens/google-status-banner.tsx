import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { GoogleConnection } from "@/lib/types";

export function GoogleStatusBanner({
  connection,
  canManage,
}: {
  connection: GoogleConnection;
  canManage: boolean;
}) {
  if (connection.status === "connected") return null;

  const needsReconnect = connection.status === "needs-reconnection";
  return (
    <Card>
      <CardHeader>
        <CardTitle>{needsReconnect ? "Google needs to be connected again" : "Google is disconnected"}</CardTitle>
        <CardDescription>
          {needsReconnect
            ? "Google revoked access for this academy. Sync has stopped. An administrator connects the account again, and replies wait until then."
            : "Sync has stopped. Reviews already kept in rhoku stay on this list until an administrator deletes them."}
        </CardDescription>
      </CardHeader>
      {canManage ? (
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/reviews/connection">Open connection</Link>
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}
