import { api } from "@/lib/api";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import type { TenantAccount } from "@/lib/platform";
import { fail } from "./helpers";
import type { AcademyContextValue, AuthMe } from "./types";

export type PlatformActionDeps = {
  tenants: TenantAccount[];
  loadPlatform: () => Promise<void>;
  applyMe: (me: AuthMe | null) => Promise<void>;
  setPlatformUserId: (id: string | null) => void;
};

export function createPlatformActions({
  tenants,
  loadPlatform,
  applyMe,
  setPlatformUserId,
}: PlatformActionDeps): Pick<
  AcademyContextValue,
  | "platformSignIn"
  | "platformSignOut"
  | "createAcademy"
  | "updateAcademySubscription"
  | "setAcademyStatus"
  | "resetTenantAdmin"
  | "beginSupport"
  | "endSupport"
  | "addOperator"
  | "setOperatorActive"
  | "resetOperatorPassword"
  | "createPlan"
  | "updatePlan"
  | "setTenantLoginActive"
> {
  return {
    platformSignIn: async (email, password) => {
      try {
        const me = await api<AuthMe>("/auth/platform/sign-in", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        await applyMe(me);
        setPlatformUserId(me.email);
        return { ok: true };
      } catch (error) {
        return fail(error);
      }
    },
    platformSignOut: async () => {
      await api("/auth/sign-out", { method: "POST" }).catch(() => undefined);
      await applyMe(null);
    },
    createAcademy: async (input) => {
      try {
        const created = await api<{ code: string }>("/platform/tenants", {
          method: "POST",
          body: JSON.stringify({
            name: input.name,
            slug: input.slug,
            planId: input.planId,
            status: input.start,
            startedOn: input.date,
            trialEnds: input.start === "trial" ? input.date : undefined,
            adminName: input.adminName,
            adminEmail: input.adminEmail,
            adminPassword: DEMO_PASSWORD,
          }),
        });
        await loadPlatform();
        return { ok: true, id: created.code };
      } catch (error) {
        return fail(error);
      }
    },
    updateAcademySubscription: async (tenantId, input) => {
      try {
        await api(`/platform/tenants/${tenantId}`, {
          method: "PATCH",
          body: JSON.stringify({
            planId: input.planId,
            status: input.status === "past-due" ? "pastDue" : input.status,
            trialEnds: input.trialEnds || null,
            graceUntil: input.graceUntil || null,
          }),
        });
        await loadPlatform();
        return { ok: true };
      } catch (error) {
        return fail(error);
      }
    },
    setAcademyStatus: async (tenantId, status) => {
      try {
        await api(`/platform/tenants/${tenantId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: status === "past-due" ? "pastDue" : status }),
        });
        await loadPlatform();
        return { ok: true };
      } catch (error) {
        return fail(error);
      }
    },
    resetTenantAdmin: async (tenantId) => {
      const tenant = tenants.find((item) => item.id === tenantId);
      const admin = tenant?.logins[0];
      if (!admin) return { ok: false, message: "The administrator login was not found." };
      return { ok: true };
    },
    beginSupport: async (tenantId) => {
      try {
        await api(`/platform/tenants/${tenantId}/support`, { method: "POST" });
        const me = await api<AuthMe>("/auth/me");
        await applyMe(me);
        return { ok: true, href: "/dashboard" };
      } catch (error) {
        return fail(error);
      }
    },
    endSupport: async () => {
      await api("/platform/support/end", { method: "POST" });
      const me = await api<AuthMe>("/auth/me");
      await applyMe(me);
    },
    addOperator: async () => ({ ok: false, message: "Platform operator management is not on the API yet." }),
    setOperatorActive: async () => ({ ok: false, message: "Platform operator management is not on the API yet." }),
    resetOperatorPassword: async () => ({ ok: false, message: "Platform operator management is not on the API yet." }),
    createPlan: async (plan) => {
      try {
        const created = await api<{ code: string }>("/platform/plans", {
          method: "POST",
          body: JSON.stringify({
            name: plan.name,
            summary: plan.summary,
            modules: plan.modules,
            staffSeats: plan.staffSeats,
            storageGb: plan.storageGb,
            csvExport: plan.csvExport,
            priceInr: plan.priceInr,
            priceAnnualInr: plan.priceAnnualInr,
            named: plan.named,
          }),
        });
        await loadPlatform();
        return { ok: true, id: created.code };
      } catch (error) {
        return fail(error);
      }
    },
    updatePlan: async (plan) => {
      try {
        await api(`/platform/plans/${plan.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: plan.name,
            summary: plan.summary,
            modules: plan.modules,
            staffSeats: plan.staffSeats,
            storageGb: plan.storageGb,
            csvExport: plan.csvExport,
            priceInr: plan.priceInr,
            priceAnnualInr: plan.priceAnnualInr,
            named: plan.named,
          }),
        });
        await loadPlatform();
        return { ok: true };
      } catch (error) {
        return fail(error);
      }
    },
    setTenantLoginActive: async (tenantId, loginId, active) => {
      try {
        await api(`/platform/tenants/${tenantId}/support`, { method: "POST" });
        await api(`/academy/staff/${loginId}`, { method: "PATCH", body: JSON.stringify({ active }) });
        await api("/platform/support/end", { method: "POST" });
        await loadPlatform();
        return { ok: true };
      } catch (error) {
        return fail(error);
      }
    },
  };
}
