"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, Pencil } from "lucide-react";

import { Portrait } from "@/components/portrait";
import { AccessDenied, MissingRecord } from "@/components/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { accessLevel } from "@/lib/permissions";
import { useAcademy } from "@/lib/store";

export function StaffMemberShell({ id, children }: { id: string; children: ReactNode }) {
  const data = useAcademy();
  const pathname = usePathname();
  const person = data.staff.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "staff", data.permissions) : "none";
  const base = `/staff/${id}`;
  const editing = pathname === `${base}/edit`;

  if (level === "none") return <AccessDenied />;
  if (!person || !data.user) return <MissingRecord href="/staff" label="Back to staff" />;

  const sections = [
    { href: base, label: "Profile", exact: true },
    { href: `${base}/salary`, label: "Salary", exact: false, count: person.transfers.length },
    { href: `${base}/attendance`, label: "Attendance", exact: false, count: person.attendance.length },
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4">
      <Link
        href="/staff"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to staff
      </Link>
      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-foreground/10">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <Portrait src={person.photo} name={person.name} className="size-16" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-[1.625rem] leading-[2.125rem] font-bold sm:text-[2rem] sm:leading-10">
                  {person.name}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-sm font-medium",
                    person.active ? "text-emerald-700" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      person.active ? "bg-emerald-500" : "bg-muted-foreground",
                    )}
                  />
                  {person.active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {person.kind}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {person.role}
                </span>
              </div>
            </div>
          </div>
          {level === "write" && !editing ? (
            <Button asChild>
              <Link href={`${base}/edit`}>
                <Pencil />
                Edit profile
              </Link>
            </Button>
          ) : null}
        </div>
        <nav aria-label="Staff member sections" className="flex gap-1 overflow-x-auto border-t px-3">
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
