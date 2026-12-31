"use client";

import { toast } from "sonner";

import { LedgerForm } from "@/components/forms/ledger-form";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatInr } from "@/lib/format";
import { canRecordFees } from "@/lib/permissions";
import {
  admissionFeeSummary,
  instalmentTimings,
  scheduleAmounts,
  type InstalmentTiming,
} from "@/lib/records";
import { useAcademy } from "@/lib/store";

function timingLabel(timing: InstalmentTiming, days: number | null) {
  if (timing === "paid") return "Paid";
  if (timing === "overdue") return "Overdue";
  if (timing === "due-soon") {
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";
    return "Due soon";
  }
  return "";
}

function timingNote(part: { label: string; outstanding: number; days: number | null; timing: InstalmentTiming }) {
  if (part.timing === "overdue" && part.days !== null) {
    const late = Math.abs(part.days);
    return `${part.label} is overdue by ${late === 1 ? "1 day" : `${late} days`}. ${formatInr(part.outstanding)} is still unpaid.`;
  }
  if (part.timing === "due-soon" && part.days !== null) {
    const when = part.days === 0 ? "today" : part.days === 1 ? "tomorrow" : `in ${part.days} days`;
    return `${part.label} is due ${when}. ${formatInr(part.outstanding)} is still unpaid.`;
  }
  return "";
}

const FEE_PLAN_LABEL = {
  flexible: "Flexible",
  oneTime: "One-time",
  fixedInstalments: "Fixed instalments",
} as const;

export function AdmissionFees({ id }: { id: string }) {
  const data = useAcademy();
  const admission = data.admissions.find((item) => item.id === id);
  if (!admission || !data.user) return null;

  const summary = admissionFeeSummary(admission);
  const paid = summary.paid;
  const balance = summary.balance;
  const totalDue = summary.charges - summary.discounts;
  const schedule =
    admission.feePlanType === "flexible"
      ? []
      : instalmentTimings(scheduleAmounts(admission.agreedFee, admission.feeSchedule), paid);
  const width = totalDue > 0 ? Math.min(100, Math.max(0, (paid / totalDue) * 100)) : 0;
  const fees = canRecordFees(data.user.role, data.permissions);
  const slug = data.tenantSlug;
  const statementPath =
    slug && admission.feeStatementToken
      ? `/fee?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(admission.feeStatementToken)}`
      : "";
  const shareUrl =
    typeof window !== "undefined" && statementPath ? `${window.location.origin}${statementPath}` : statementPath;

  return (
    <div className="grid gap-6">
      {fees ? (
        <Card>
          <CardHeader>
            <CardTitle>Record a payment or refund</CardTitle>
            <CardDescription>
              Partial payments are allowed. Balance is calculated from the ledger.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LedgerForm
              key={`${paid}-${balance}-${data.feeCollectionRules.overpaymentPolicy}`}
              balance={balance}
              paid={paid}
              isFirstPayment={admission.instalments.length === 0}
              rules={data.feeCollectionRules}
              onSubmit={async (values) => {
                const result = await data.recordAdmissionPayment(admission.id, values, data.user!.name);
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }
                toast.success(values.kind === "refund" ? "Refund recorded" : "Payment recorded");
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">Finance records payments. This role can review the balance.</p>
      )}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Fee position</CardTitle>
            <CardDescription>
              {FEE_PLAN_LABEL[admission.feePlanType]}. Paid {formatInr(paid)} of {formatInr(totalDue)}.
            </CardDescription>
          </div>
          {statementPath ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                if (!shareUrl) return;
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  toast.success("Student fee link copied");
                } catch {
                  toast.error("Could not copy link");
                }
              }}
            >
              Copy student link
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary" style={{ width: `${width}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Charges</p>
              <p className="tabular-nums">{formatInr(summary.charges)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Discount</p>
              <p className="tabular-nums">{formatInr(summary.discounts)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="tabular-nums">{formatInr(paid)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Balance</p>
              <p className="tabular-nums">{formatInr(balance)}</p>
            </div>
          </div>
          {admission.clearByDate ? (
            <p className="text-xs text-muted-foreground">Clear by {formatDate(admission.clearByDate)}</p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Referral bonus
            {admission.referralBonus
              ? ` of ${formatInr(admission.referralBonus)} for ${admission.referrerName} is kept on the admission and is not deducted from the course fee.`
              : " is not recorded on this admission."}
          </p>
        </CardContent>
      </Card>
      {admission.feePlanType !== "flexible" ? (
        <Card>
          <CardHeader>
            <CardTitle>Payment schedule</CardTitle>
            <CardDescription>{admission.feePlanName || "Instalment plan for this admission."}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {admission.feeSchedule.length === 0 ? (
              <p className="text-sm text-muted-foreground">No instalment schedule on this admission.</p>
            ) : (
              <>
                {schedule
                  .filter((part) => part.timing === "overdue" || part.timing === "due-soon")
                  .sort((a, b) =>
                    a.timing === b.timing ? (a.days ?? 0) - (b.days ?? 0) : a.timing === "overdue" ? -1 : 1,
                  )
                  .map((part) => (
                    <p
                      key={`${part.label}-${part.timing}`}
                      className={
                        part.timing === "overdue"
                          ? "rounded-lg bg-rose-100 px-3 py-2 text-sm text-rose-900"
                          : "rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-950"
                      }
                    >
                      {timingNote(part)}
                    </p>
                  ))}
                <ul className="grid gap-2">
                  {schedule.map((part) => {
                    const label = timingLabel(part.timing, part.days);
                    return (
                      <li key={`${part.label}-${part.percent}`} className="flex items-center justify-between gap-3 text-sm">
                        <span>
                          {part.label}
                          <span className="ml-2 text-muted-foreground">{part.percent}%</span>
                          {part.dueOn ? (
                            <span className="ml-2 text-muted-foreground">Due {formatDate(part.dueOn)}</span>
                          ) : null}
                        </span>
                        <span className="flex items-center gap-2">
                          {label ? <StatusBadge value={label} /> : null}
                          <span className="tabular-nums">{formatInr(part.amount)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Flexible fees</CardTitle>
            <CardDescription>There is no fixed instalment schedule. Students can pay any amount at any time.</CardDescription>
          </CardHeader>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
          <CardDescription>Receipts cannot be edited. Cancel from the receipt list with a reason.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {admission.instalments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
          ) : (
            [...admission.instalments]
              .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
              .map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="block font-medium">{formatDate(entry.date)}</span>
                    <span className="text-xs text-muted-foreground">
                      {entry.mode} · {entry.receivedBy}
                      {entry.reference ? ` · Ref ${entry.reference}` : ""}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusBadge value={entry.kind} />
                    <span className="tabular-nums">{formatInr(entry.amount)}</span>
                  </span>
                </div>
              ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}