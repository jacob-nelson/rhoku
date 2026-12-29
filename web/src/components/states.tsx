import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
  action,
  plain = false,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  plain?: boolean;
}) {
  if (plain) {
    return (
      <div className="grid gap-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
        {action}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {action ? <CardContent>{action}</CardContent> : null}
    </Card>
  );
}

export function AccessDenied() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-heading text-2xl font-bold">This role does not open that module</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Sign in with another demo role if you want to walk through it.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}

export function MissingRecord({ href, label }: { href: string; label: string }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-heading text-2xl font-bold">That record is not on this desk</h1>
      <Button asChild variant="outline" className="mt-6">
        <Link href={href}>{label}</Link>
      </Button>
    </div>
  );
}
