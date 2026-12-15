import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  New: "bg-sky-100 text-sky-900",
  Contacted: "bg-slate-200 text-slate-800",
  "Follow-up": "bg-amber-100 text-amber-950",
  Interested: "bg-teal-100 text-teal-950",
  Joined: "bg-emerald-100 text-emerald-950",
  "Not interested": "bg-stone-200 text-stone-700",
  Closed: "bg-stone-200 text-stone-600",
  Eligible: "bg-sky-100 text-sky-900",
  "In process": "bg-amber-100 text-amber-950",
  Offered: "bg-teal-100 text-teal-950",
  "Joined company": "bg-emerald-100 text-emerald-950",
  "On hold": "bg-stone-200 text-stone-700",
  Sourced: "bg-slate-200 text-slate-800",
  Screening: "bg-sky-100 text-sky-900",
  Interview: "bg-amber-100 text-amber-950",
  Placed: "bg-emerald-100 text-emerald-950",
  Dropped: "bg-stone-200 text-stone-600",
  Active: "bg-emerald-100 text-emerald-950",
  Completed: "bg-teal-100 text-teal-950",
  Discontinued: "bg-rose-100 text-rose-900",
  Inactive: "bg-stone-200 text-stone-600",
  Teaching: "bg-sky-100 text-sky-900",
  "Non-teaching": "bg-slate-200 text-slate-800",
  payment: "bg-emerald-100 text-emerald-950",
  refund: "bg-rose-100 text-rose-900",
  Paid: "bg-emerald-100 text-emerald-950",
  Overdue: "bg-rose-100 text-rose-900",
  "Due soon": "bg-amber-100 text-amber-950",
  "Due today": "bg-amber-100 text-amber-950",
  "Due tomorrow": "bg-amber-100 text-amber-950",
  Conducted: "bg-emerald-100 text-emerald-950",
  Upcoming: "bg-sky-100 text-sky-900",
  Cancelled: "bg-rose-100 text-rose-900",
  Present: "bg-emerald-100 text-emerald-950",
  Absent: "bg-rose-100 text-rose-900",
  Late: "bg-amber-100 text-amber-950",
  "Not marked": "bg-stone-200 text-stone-600",
  Unreplied: "bg-stone-200 text-stone-700",
  "Awaiting approval": "bg-amber-100 text-amber-950",
  "Approval declined": "bg-rose-100 text-rose-900",
  "Pending on Google": "bg-sky-100 text-sky-900",
  Replied: "bg-emerald-100 text-emerald-950",
  "Rejected by Google": "bg-rose-100 text-rose-900",
  Trial: "bg-sky-100 text-sky-900",
  "Past due": "bg-amber-100 text-amber-950",
  Suspended: "bg-rose-100 text-rose-900",
  Connected: "bg-emerald-100 text-emerald-950",
  "Needs reconnection": "bg-amber-100 text-amber-950",
  Disconnected: "bg-stone-200 text-stone-700",
  Verified: "bg-emerald-100 text-emerald-950",
  "Not verified": "bg-stone-200 text-stone-700",
  Linked: "bg-emerald-100 text-emerald-950",
  "Not linked": "bg-stone-200 text-stone-700",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <Badge variant="outline" className={cn("border-transparent", TONES[value])}>
      {value === "payment" ? "Payment" : value === "refund" ? "Refund" : value}
    </Badge>
  );
}
