"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Building2,
  Briefcase,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  ScrollText,
  Shield,
  Star,
  Users,
} from "lucide-react";

import { AcademyBrand, PoweredByRhoku } from "@/components/brand";
import { SetupBar } from "@/components/setup-guide";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatDate } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import { NAV_ITEMS, accessLevel } from "@/lib/permissions";
import { statusLabel, writesBlocked } from "@/lib/platform";
import { academySetup, setupHighlight } from "@/lib/setup";
import { useAcademy } from "@/lib/store";
import type { ModuleKey } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ModuleKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  enquiries: Inbox,
  courses: BookOpen,
  admissions: GraduationCap,
  expenses: Receipt,
  placements: Briefcase,
  consultancy: Users,
  reports: BarChart3,
  reviews: Star,
  staff: Shield,
  organization: Building2,
  audit: ScrollText,
};

const COURSE_MENU = [
  { href: "/courses/batches", label: "Batches", exact: false },
  { href: "/courses/classes", label: "Classes", exact: false },
  { href: "/courses/assessments", label: "Assessments", exact: false },
];

function navClass(active: boolean) {
  return cn(
    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
    active
      ? "bg-sidebar-accent text-sidebar-accent-foreground"
      : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const academy = useAcademy();
  const { user, permissions } = academy;
  const setup = academySetup(academy);
  if (!user) return null;

  return (
    <nav className="grid gap-1 px-3">
      {NAV_ITEMS.filter(
        (item) =>
          (!item.roles || item.roles.includes(user.role)) &&
          accessLevel(user.role, item.module, permissions) !== "none",
      ).map((item) => {
        const Icon = item.label === "Access" ? KeyRound : ICONS[item.module];
        if (item.href === "/courses") {
          const onCoursePage = COURSE_MENU.some((section) =>
            section.exact ? pathname === section.href : pathname.startsWith(section.href),
          );
          return (
            <div key={item.href} className="grid gap-0.5">
              <Link
                href="/courses"
                onClick={onNavigate}
                className={cn(
                  navClass(pathname.startsWith("/courses") && !onCoursePage),
                  setupHighlight(!setup.complete && setup.next?.id !== "batch", "dark"),
                )}
              >
                <Icon className="size-4" />
                {item.label}
                {!setup.complete && setup.next?.id !== "batch" ? (
                  <span className="ml-auto text-[10px] font-semibold tracking-wide text-[color:var(--sidebar-primary)] uppercase">
                    Setup
                  </span>
                ) : null}
              </Link>
              <div className="grid gap-0.5 pb-1">
                {COURSE_MENU.map((section) => {
                  const current = section.exact ? pathname === section.href : pathname.startsWith(section.href);
                  return (
                    <Link
                      key={section.href}
                      href={section.href}
                      onClick={onNavigate}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        navClass(current),
                        "py-1.5 pl-10",
                        setupHighlight(
                          !setup.complete &&
                            ((setup.next?.id === "batch" && section.href === "/courses/batches") ||
                              (setup.next?.id === "classes" && section.href === "/courses/classes")),
                          "dark",
                        ),
                      )}
                    >
                      {section.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        }
        const active =
          item.label === "Access"
            ? pathname.startsWith("/staff/roles")
            : item.href === "/staff"
              ? pathname === "/staff" ||
                (pathname.startsWith("/staff/") && !pathname.startsWith("/staff/roles"))
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} onClick={onNavigate} className={navClass(active)}>
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return <AcademyBrand href="/dashboard" className="px-4 py-5" />;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, user, signOut, support, tenants, endSupport } = useAcademy();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const live = tenants.find((tenant) => tenant.kind === "live") ?? null;
  const supporting = Boolean(support);

  useEffect(() => {
    if (!ready || user) return;
    const returnTo = sessionStorage.getItem("tm.supportReturn");
    if (returnTo) {
      sessionStorage.removeItem("tm.supportReturn");
      router.replace(`/platform/academies/${returnTo}`);
      return;
    }
    router.replace("/sign-in");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="grid min-h-full place-items-center text-sm text-muted-foreground">
        Opening the desk…
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <NavLinks />
        </div>
        <div className="grid gap-3 px-4 py-4">
          <PoweredByRhoku surface="dark" />
          <p className="text-xs leading-[18px] text-sidebar-foreground/55">
            Academy desk connected to the live API.
          </p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-white/90 px-4 backdrop-blur md:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="flex w-72 flex-col bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <Brand />
              <div className="flex-1 overflow-y-auto">
                <NavLinks onNavigate={() => setOpen(false)} />
              </div>
              <div className="px-4 py-4">
                <PoweredByRhoku surface="dark" />
              </div>
            </SheetContent>
          </Sheet>
          <p className="text-sm text-muted-foreground">{formatDate(isoDate(new Date()))}</p>
          <div className="ml-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 gap-2 px-2">
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
                    {initials}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block text-sm leading-none font-medium">{user.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {supporting ? "Platform support" : user.role}
                    </span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {user.email}
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    {supporting ? "Platform support" : user.role}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    if (supporting) {
                      sessionStorage.setItem("tm.supportReturn", live?.id ?? support?.tenantId ?? "");
                      await endSupport();
                      return;
                    }
                    await signOut();
                  }}
                >
                  <LogOut />
                  {supporting ? "End support session" : "Sign out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {supporting && support ? (
          <div className="border-b bg-amber-50 px-4 py-3 text-sm text-amber-950 md:px-6">
            Support session for {live?.name ?? "this academy"}. Signed in as {support.operatorName}, labelled as support.
          </div>
        ) : live && writesBlocked(live.status) ? (
          <div className="border-b bg-rose-50 px-4 py-3 text-sm text-rose-950 md:px-6">
            This academy is {statusLabel(live.status).toLowerCase()}. New enquiries and payments stay blocked. The
            administrator can review the subscription.
          </div>
        ) : live?.status === "past-due" ? (
          <div className="border-b bg-amber-50 px-4 py-3 text-sm text-amber-950 md:px-6">
            This subscription is past due.
            {live.graceUntil ? ` Access continues until ${formatDate(live.graceUntil)}.` : " Access continues through the grace window."}
          </div>
        ) : live?.status === "trial" ? (
          <div className="border-b bg-sky-50 px-4 py-3 text-sm text-sky-950 md:px-6">
            This academy is on a trial{live.trialEnds ? ` until ${formatDate(live.trialEnds)}` : ""}.
          </div>
        ) : null}
        <SetupBar />
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
