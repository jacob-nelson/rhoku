"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { formatDate, formatInr } from "@/lib/format";

type FeeStatement = {
  academy: string;
  studentName: string;
  courseName: string;
  admissionCode: string;
  feePlanType: string;
  charges: number;
  discounts: number;
  paid: number;
  balance: number;
  history: Array<{
    id: string;
    kind: string;
    amount: number;
    date: string;
    mode: string;
    reference: string;
  }>;
};

export function PublicFeeStatement() {
  const params = useSearchParams();
  const slug = params.get("slug") ?? "";
  const token = params.get("token") ?? "";
  const [data, setData] = useState<FeeStatement | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug || !token) {
      setError("This link is incomplete.");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const statement = await api<FeeStatement>(
          `/academy/public/fees?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(token)}`,
        );
        if (!cancelled) setData(statement);
      } catch {
        if (!cancelled) setError("Fee statement not found.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, token]);

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg items-center p-6">
        <p className="text-sm text-muted-foreground">{error}</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg items-center p-6">
        <p className="text-sm text-muted-foreground">Loading fee statement…</p>
      </main>
    );
  }

  const totalDue = data.charges - data.discounts;

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-lg content-start gap-6 p-6">
      <div>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{data.academy}</p>
        <h1 className="text-xl font-semibold">{data.studentName}</h1>
        <p className="text-sm text-muted-foreground">
          {data.courseName} · {data.admissionCode}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Fee summary</CardTitle>
          <CardDescription>Balance updates when payments are recorded at the desk.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Total fee</p>
            <p className="tabular-nums">{formatInr(totalDue)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Paid</p>
            <p className="tabular-nums">{formatInr(data.paid)}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-muted-foreground">Balance</p>
            <p className="text-lg font-semibold tabular-nums">{formatInr(data.balance)}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {data.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments yet.</p>
          ) : (
            data.history.map((row) => (
              <div key={row.id} className="flex justify-between gap-3 text-sm">
                <span>
                  <span className="block font-medium">{formatDate(row.date)}</span>
                  <span className="text-xs text-muted-foreground capitalize">
                    {row.mode.replace(/([A-Z])/g, " $1").trim()}
                    {row.reference ? ` · ${row.reference}` : ""}
                  </span>
                </span>
                <span className="tabular-nums">{formatInr(row.kind === "refund" ? -row.amount : row.amount)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </main>
  );
}