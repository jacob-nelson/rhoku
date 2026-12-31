"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, Pencil } from "lucide-react";

import { EnquiryTemperaturePill } from "@/components/enquiry-temperature-pill";
import { Portrait } from "@/components/portrait";
import { StatusBadge } from "@/components/status-badge";
import { AccessDenied, MissingRecord } from "@/components/states";
import { Button } from "@/components/ui/button";
import { accessLevel } from "@/lib/permissions";
import { isOpenEnquiry } from "@/lib/records";
import { useAcademy } from "@/lib/store";
import { cn } from "@/lib/utils";

export function EnquiryMemberShell({ id, children }: { id: string; children: ReactNode }) {
  const data = useAcademy();
  const pathname = usePathname();
  const enquiry = data.enquiries.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "enquiries", data.permissions) : "none";
  const base = `/enquiries/${id}`;
  const editing = pathname === `${base}/edit`;

  if (level === "none") return <AccessDenied />;
  if (!enquiry || !data.user) return <MissingRecord href="/enquiries" label="Back to enquiries" />;

  const logs = data.enquiryLogs.filter(
    (event) => event.enquiryCode === enquiry.id || event.detail.includes(enquiry.id),
  );
  const tempHistory = data.enquiryTemperatureHistory.filter((row) => row.enquiryId === enquiry.id);
  const activityCount = logs.length + tempHistory.length;
  const open = isOpenEnquiry(enquiry.status);

  const sections = [
    { href: base, label: "Overview", exact: true },
    { href: `${base}/follow-up`, label: "Follow-up", exact: false },
    { href: `${base}/activity`, label: "Activity", exact: false, count: activityCount },
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4">
      <Link
        href="/enquiries"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to enquiries
      </Link>
      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-foreground/10">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <Portrait src={enquiry.photo} name={enquiry.studentName} className="size-16" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-[1.625rem] leading-[2.125rem] font-bold sm:text-[2rem] sm:leading-10">
                  {enquiry.studentName}
                </h1>
                <StatusBadge value={enquiry.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{enquiry.id}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {enquiry.temperature ? <EnquiryTemperaturePill value={enquiry.temperature} /> : null}
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {enquiry.course || "No course"}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {enquiry.source}
                </span>
              </div>
            </div>
          </div>
          {level === "write" && open && !editing ? (
            <Button asChild>
              <Link href={`${base}/edit`}>
                <Pencil />
                Edit enquiry
              </Link>
            </Button>
          ) : null}
        </div>
        <nav aria-label="Enquiry sections" className="flex gap-1 overflow-x-auto border-t px-3">
          {sections.map((section) => {
            const current = section.exact ? pathname === section.href : pathname.startsWith(section.href);
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium",
                  current
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {section.label}
                {"count" in section && section.count !== undefined ? (
                  <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
                    {section.count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </section>
      {children}
    </div>
  );
}