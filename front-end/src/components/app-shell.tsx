"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  ScrollText,
  Shield,
  Users,
} from "lucide-react";

import { AcademyBrand, PoweredByRhoku } from "@/components/brand";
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
  staff: Shield,
  audit: ScrollText,
};

const COURSE_MENU = [
  { href: "/courses/batches", label: "Batches", exact: false },
  { href: "/courses/classes", label: "Classes", exact: false },
  { href: "/courses/tests", label: "Tests", exact: false },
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
  const { user, permissions } = useAcademy();
  if (!user) return null;

  return (
    <nav className="grid gap-1 px-3">
      {NAV_ITEMS.filter(
        (item) =>
          (!item.roles || item.roles.includes(user.role)) &&
          accessLevel(user.role, item.module, permissions) !== "none",
      ).map((item) => {
        const Icon = ICONS[item.module];
        if (item.href === "/courses") {
          const onCoursePage = COURSE_MENU.some((section) =>
            section.exact ? pathname === section.href : pathname.startsWith(section.href),
          );
          return (
            <div key={item.href} className="grid gap-0.5">
              <Link
                href="/courses"
                onClick={onNavigate}
                className={navClass(pathname.startsWith("/courses") && !onCoursePage)}
              >
                <Icon className="size-4" />
                {item.label}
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
                      className={cn(navClass(current), "py-1.5 pl-10")}
                    >
                      {section.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        }
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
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
  const { ready, user, signOut } = useAcademy();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/sign-in");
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
            Clickable prototype. Records stay in this tab and clear when you refresh.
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
                    <span className="text-xs text-muted-foreground">{user.role}</span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {user.email}
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    {user.role}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut()}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
