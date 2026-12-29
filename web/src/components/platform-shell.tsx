"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  KeyRound,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  ScrollText,
} from "lucide-react";

import { PoweredByRhoku } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { formatDate } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import { useAcademy } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/platform", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/platform/academies", label: "Academies", icon: Building2, exact: false },
  { href: "/platform/plans", label: "Plans", icon: Library, exact: false },
  { href: "/platform/access", label: "Access", icon: KeyRound, exact: false },
  { href: "/platform/audit", label: "Audit", icon: ScrollText, exact: false },
];

function navClass(active: boolean) {
  return cn(
    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
    active
      ? "bg-sidebar-accent text-sidebar-accent-foreground"
      : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
  );
}

function Brand() {
  return (
    <Link href="/platform" className="flex items-center gap-3 px-4 py-5">
      <span className="grid size-9 place-items-center rounded-lg bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
        R
      </span>
      <span>
        <span className="block font-heading text-lg leading-none font-bold">Rhoku</span>
        <span className="text-xs leading-[18px] text-sidebar-foreground/65">Platform</span>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="grid gap-1 px-3">
      {NAV.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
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

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { ready, platformUser, support, tenants, platformSignOut, endSupport } = useAcademy();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const signingIn = pathname === "/platform/sign-in";

  useEffect(() => {
    if (!ready) return;
    if (!platformUser && !signingIn) router.replace("/platform/sign-in");
    if (platformUser && signingIn) router.replace("/platform");
  }, [ready, platformUser, signingIn, router]);

  if (signingIn) return children;

  if (!ready || !platformUser) {
    return (
      <div className="grid min-h-full place-items-center text-sm text-muted-foreground">
        Opening the platform…
      </div>
    );
  }

  const tenant = support
    ? tenants.find((item) => item.id === support.tenantId || item.slug === support.tenantId) ?? null
    : null;
  const deskHref =
    tenant?.kind === "live" ? "/dashboard" : tenant ? `/platform/support/${tenant.id}/access` : "/platform";
  const initials = platformUser.name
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
            Platform console connected to the live API.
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
            <SheetContent side="left" className="flex w-72 flex-col bg-sidebar p-0 text-sidebar-foreground">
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
                    <span className="block text-sm leading-none font-medium">{platformUser.name}</span>
                    <span className="text-xs text-muted-foreground">Platform admin</span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {platformUser.email}
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    Platform admin
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await platformSignOut();
                    router.replace("/platform/sign-in");
                  }}
                >
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {support && tenant ? (
          <div className="border-b bg-amber-50 px-4 py-3 text-sm text-amber-950 md:px-6">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
              <p>
                Support session open for {tenant.name}. Signed in as {support.operatorName}, labelled as
                support.
              </p>
              <div className="flex gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={deskHref}>Open the academy</Link>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const id = support.tenantId;
                    await endSupport();
                    router.push(`/platform/academies/${id}`);
                  }}
                >
                  End session
                </Button>
              </div>
            </div>
          </div>
        ) : null}
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
