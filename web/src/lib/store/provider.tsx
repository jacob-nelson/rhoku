"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api } from "@/lib/api";
import { mapAudit, mapOperators, mapPlans, mapTenants, mapWorkspace } from "@/lib/api-map";
import { emptyAcademy } from "@/lib/empty-academy";
import type { CatalogPlan, PlatformOperator, SupportSession, TenantAccount } from "@/lib/platform";
import type { AcademyData, StaffUser } from "@/lib/types";
import { createAcademyActions } from "./academy-actions";
import { createRun, fail } from "./helpers";
import { createPlatformActions } from "./platform-actions";
import type { AcademyContextValue, AuthMe } from "./types";

const AcademyContext = createContext<AcademyContextValue | null>(null);

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [academy, setAcademy] = useState<AcademyData>(emptyAcademy());
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [tenantSlug, setTenantSlug] = useState("");
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [platformUserId, setPlatformUserId] = useState<string | null>(null);
  const [operators, setOperators] = useState<PlatformOperator[]>([]);
  const [plans, setPlans] = useState<CatalogPlan[]>([]);
  const [tenants, setTenants] = useState<TenantAccount[]>([]);
  const [platformAudit, setPlatformAudit] = useState<AcademyData["audit"]>([]);
  const [support, setSupport] = useState<SupportSession | null>(null);

  const loadAcademy = useCallback(async () => {
    const workspace = await api<Record<string, unknown>>("/academy/workspace");
    setAcademy(mapWorkspace(workspace));
    setBranches(
      Array.isArray(workspace.branches)
        ? (workspace.branches as Array<{ id: string; name: string }>).map((branch) => ({
            id: branch.id,
            name: branch.name,
          }))
        : [],
    );
  }, []);

  const loadPlatform = useCallback(async () => {
    const workspace = await api<{
      plans: Record<string, unknown>[];
      tenants: Record<string, unknown>[];
      operators: Record<string, unknown>[];
      audit: Record<string, unknown>[];
    }>("/platform/workspace");
    setPlans(mapPlans(workspace.plans));
    setTenants(mapTenants(workspace.tenants));
    setOperators(mapOperators(workspace.operators));
    setPlatformAudit(workspace.audit.map(mapAudit));
  }, []);

  const applyMe = useCallback(
    async (me: AuthMe | null) => {
      if (!me) {
        setTenantSlug("");
        setSessionUserId(null);
        setPlatformUserId(null);
        setSupport(null);
        setAcademy(emptyAcademy());
        return;
      }
      if (me.kind === "platform") {
        setTenantSlug("");
        setPlatformUserId(me.email);
        setSessionUserId(null);
        setSupport(null);
        await loadPlatform();
        return;
      }
      if (me.kind === "support") {
        setPlatformUserId(me.email);
        setSupport({
          operatorId: me.operatorId ?? me.email,
          operatorName: me.name,
          operatorEmail: me.email,
          tenantId: me.tenantSlug ?? "",
          startedAt: new Date().toISOString(),
        });
        await loadAcademy();
        return;
      }
      setPlatformUserId(null);
      setSupport(null);
      setTenantSlug(me.tenantSlug ?? "");
      const workspace = await api<Record<string, unknown>>("/academy/workspace");
      const mapped = mapWorkspace(workspace);
      setAcademy(mapped);
      setBranches(
        Array.isArray(workspace.branches)
          ? (workspace.branches as Array<{ id: string; name: string }>).map((branch) => ({
              id: branch.id,
              name: branch.name,
            }))
          : [],
      );
      const staff = mapped.staff.find((person) => person.email.toLowerCase() === me.email.toLowerCase());
      setSessionUserId(staff?.id ?? mapped.staff.find((person) => person.role === "Administrator")?.id ?? null);
    },
    [loadAcademy, loadPlatform],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await api<AuthMe>("/auth/me");
        if (!cancelled) await applyMe(me);
      } catch {
        if (!cancelled) await applyMe(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyMe]);

  const refreshAcademy = useCallback(async () => {
    await loadAcademy();
  }, [loadAcademy]);

  const branchId = branches[0]?.id ?? "";

  const value = useMemo<AcademyContextValue>(() => {
    const staffUser = academy.staff.find((item) => item.id === sessionUserId && item.active) ?? null;
    const user =
      staffUser && support
        ? { ...staffUser, name: `${support.operatorName} (support)`, email: support.operatorEmail }
        : staffUser ??
          (support
            ? ({
                id: "support",
                name: `${support.operatorName} (support)`,
                email: support.operatorEmail,
                kind: "Non-teaching",
                role: "Administrator",
                active: true,
                password: "",
                photo: "",
                contact: "",
                gender: "",
                bloodGroup: "",
                qualifications: [],
                joinedOn: "",
                relievedOn: "",
                address: "",
                attendance: [],
                bank: { accountName: "", bankName: "", accountNumber: "", ifsc: "" },
                revisions: [],
                transfers: [],
              } satisfies StaffUser)
            : null);
    const platformUser =
      operators.find((item) => item.email === platformUserId && item.active) ??
      operators.find((item) => item.id === platformUserId) ??
      null;
    const run = createRun(refreshAcademy);

    return {
      ...academy,
      tenantSlug,
      sessionUserId,
      platformUserId,
      operators,
      plans,
      tenants,
      platformAudit,
      support,
      ready,
      user,
      platformUser,
      signIn: async (email, password, slug) => {
        try {
          const result = await api<AuthMe | { chooseAcademy: true; academies: Array<{ name: string; slug: string }> }>(
            "/auth/tenant/sign-in",
            {
              method: "POST",
              body: JSON.stringify({
                email,
                password,
                ...(slug ? { slug: slug.trim().toLowerCase() } : {}),
              }),
            },
          );
          if ("chooseAcademy" in result && result.chooseAcademy) {
            return { ok: true, academies: result.academies };
          }
          await applyMe(result as AuthMe);
          return { ok: true };
        } catch (error) {
          return fail(error);
        }
      },
      signOut: async () => {
        await api("/auth/sign-out", { method: "POST" }).catch(() => undefined);
        await applyMe(null);
      },
      resetPassword: async () => ({ ok: false, message: "Password reset is handled by the academy administrator." }),
      ...createAcademyActions({ academy, branchId, refreshAcademy, run }),
      ...createPlatformActions({ tenants, loadPlatform, applyMe, setPlatformUserId }),
    };
  }, [
    academy,
    tenantSlug,
    applyMe,
    branchId,
    loadPlatform,
    operators,
    plans,
    platformAudit,
    platformUserId,
    ready,
    refreshAcademy,
    sessionUserId,
    support,
    tenants,
  ]);

  return <AcademyContext.Provider value={value}>{children}</AcademyContext.Provider>;
}

export function useAcademy() {
  const context = useContext(AcademyContext);
  if (!context) throw new Error("useAcademy must be used within AcademyProvider");
  return context;
}
