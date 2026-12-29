"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, apiMessage } from "@/lib/api";
import {
  ADMISSION_TO_API,
  ATTENDANCE_TO_API,
  CONSULTANCY_TO_API,
  KIND_TO_API,
  MODE_TO_API,
  PLACEMENT_TO_API,
  RANK_TO_API,
  SOURCE_TO_API,
  STATUS_TO_API,
  mapAudit,
  mapOperators,
  mapPlans,
  mapTenants,
  mapWorkspace,
} from "@/lib/api-map";
import { emptyAcademy } from "@/lib/empty-academy";
import type { CatalogPlan, PlatformOperator, SubscriptionStatus, SupportSession, TenantAccount } from "@/lib/platform";
import type {
  AcademyCreateInput,
  AttendanceInput,
  BatchInput,
  ConsultancyInput,
  CourseInput,
  DirectAdmissionInput,
  DiscontinueInput,
  EnquiryInput,
  ExpenseInput,
  FeePlanInput,
  FollowUpInput,
  JoinInput,
  LedgerInput,
  OperatorInput,
  OrganizationInput,
  PlacementInput,
  SalaryRevisionInput,
  SalaryTransferInput,
  ScheduleInput,
  StaffAttendanceInput,
  StaffBankInput,
  StaffInput,
  StudentProfileInput,
  SyllabusInput,
  TestInput,
  TestMarksInput,
  TestRemarksInput,
  TestScheduleInput,
} from "@/lib/schemas";
import { DEMO_PASSWORD } from "@/lib/seed";
import type {
  AcademyData,
  AccessLevel,
  AdmissionStatus,
  ConsultancyCandidate,
  CourseOffering,
  Enquiry,
  InternalPlacement,
  ModuleKey,
  Role,
  StaffUser,
} from "@/lib/types";

type Success<T = object> = { ok: true } & T;
type Failure = { ok: false; message: string };

interface AcademyState extends AcademyData {
  sessionUserId: string | null;
  platformUserId: string | null;
  operators: PlatformOperator[];
  plans: CatalogPlan[];
  tenants: TenantAccount[];
  platformAudit: AcademyData["audit"];
  support: SupportSession | null;
}

interface AcademyContextValue extends AcademyState {
  ready: boolean;
  user: StaffUser | null;
  signIn: (slug: string, email: string, password: string) => Promise<Success | Failure>;
  signOut: () => Promise<void>;
  resetPassword: (email: string, password: string) => Promise<Success<{ active: boolean }> | Failure>;
  addEnquiry: (input: EnquiryInput, actor: string) => Promise<Success<{ id: string }> | Failure>;
  updateEnquiry: (enquiry: Enquiry, actor: string) => Promise<void>;
  saveFollowUp: (enquiry: Enquiry, input: FollowUpInput, actor: string) => Promise<void>;
  markJoined: (enquiryId: string, input: JoinInput, actor: string) => Promise<Success<{ admissionId: string }> | Failure>;
  recordAdmissionPayment: (admissionId: string, input: LedgerInput, actor: string) => Promise<Success | Failure>;
  addExpense: (input: ExpenseInput, actor: string) => Promise<string>;
  updatePlacement: (placement: InternalPlacement, input: PlacementInput, actor: string) => Promise<void>;
  addCandidate: (input: ConsultancyInput, actor: string) => Promise<string>;
  updateCandidate: (candidate: ConsultancyCandidate, input: ConsultancyInput, actor: string) => Promise<void>;
  recordConsultancyPayment: (candidateId: string, input: LedgerInput, actor: string) => Promise<Success | Failure>;
  addStaff: (input: StaffInput, actor: string) => Promise<Success<{ id: string; email: string }> | Failure>;
  recordStaffAttendance: (staffId: string, input: StaffAttendanceInput, actor: string) => Promise<Success | Failure>;
  removeStaffAttendance: (staffId: string, entryId: string, actor: string) => Promise<Success | Failure>;
  updateStaffBank: (staffId: string, input: StaffBankInput, actor: string) => Promise<Success | Failure>;
  reviseStaffSalary: (staffId: string, input: SalaryRevisionInput, actor: string) => Promise<Success | Failure>;
  removeSalaryRevision: (staffId: string, revisionId: string, actor: string) => Promise<Success | Failure>;
  recordSalaryTransfer: (staffId: string, input: SalaryTransferInput, actor: string) => Promise<Success | Failure>;
  removeSalaryTransfer: (staffId: string, transferId: string, actor: string) => Promise<Success | Failure>;
  setStaffActive: (userId: string, active: boolean, actor: string) => Promise<Success | Failure>;
  setPermission: (role: Role, module: ModuleKey, level: AccessLevel, actor: string) => Promise<Success | Failure>;
  setExport: (role: Role, allowed: boolean, actor: string) => Promise<Success | Failure>;
  saveRolePermissions: (
    permissions: Record<Role, Record<ModuleKey, AccessLevel>>,
    exportRoles: Role[],
    actor: string,
  ) => Promise<Success | Failure>;
  addCourse: (input: CourseInput, actor: string) => Promise<Success<{ id: string }> | Failure>;
  updateCourse: (course: CourseOffering, input: CourseInput, actor: string) => Promise<Success | Failure>;
  addSyllabusTopic: (courseId: string, input: SyllabusInput, actor: string) => Promise<Success | Failure>;
  removeSyllabusTopic: (courseId: string, topicId: string, actor: string) => Promise<void>;
  addClassSlot: (batchId: string, input: ScheduleInput, actor: string) => Promise<Success | Failure>;
  removeClassSlot: (batchId: string, slotId: string, actor: string) => Promise<void>;
  addFeePlan: (courseId: string, input: FeePlanInput, actor: string) => Promise<Success | Failure>;
  removeFeePlan: (courseId: string, planId: string, actor: string) => Promise<void>;
  addBatch: (courseId: string, input: BatchInput, actor: string) => Promise<Success<{ id: string }> | Failure>;
  assignBatchStaff: (batchId: string, staffId: string, actor: string) => Promise<Success | Failure>;
  removeBatchStaff: (batchId: string, staffId: string, actor: string) => Promise<Success | Failure>;
  addAdmission: (input: DirectAdmissionInput, actor: string) => Promise<Success<{ admissionId: string }> | Failure>;
  setAdmissionStatus: (
    admissionId: string,
    status: AdmissionStatus,
    input: DiscontinueInput | null,
    actor: string,
  ) => Promise<Success | Failure>;
  assignAdmissionBatch: (admissionId: string, batchId: string, actor: string) => Promise<Success | Failure>;
  detachAdmissionBatch: (admissionId: string, batchId: string, actor: string) => Promise<Success | Failure>;
  updateStudentProfile: (enquiryId: string, input: StudentProfileInput, actor: string) => Promise<Success | Failure>;
  recordAttendance: (admissionId: string, input: AttendanceInput, actor: string) => Promise<Success | Failure>;
  removeAttendance: (admissionId: string, entryId: string, actor: string) => Promise<Success | Failure>;
  recordTest: (batchId: string, input: TestInput, actor: string) => Promise<Success | Failure>;
  updateTestMarks: (testId: string, input: TestMarksInput, actor: string) => Promise<Success | Failure>;
  rescheduleTest: (testId: string, input: TestScheduleInput, actor: string) => Promise<Success | Failure>;
  setTestCancelled: (testId: string, cancelled: boolean, actor: string) => Promise<Success | Failure>;
  updateTestRemarks: (testId: string, input: TestRemarksInput, actor: string) => Promise<Success | Failure>;
  removeTest: (testId: string, actor: string) => Promise<Success | Failure>;
  connectGoogle: (actor: string) => Promise<Success | Failure>;
  disconnectGoogle: (deleteCache: boolean, actor: string) => Promise<Success | Failure>;
  syncGoogleReviews: (actor: string) => Promise<Success | Failure>;
  setReplyApproval: (required: boolean, actor: string) => Promise<Success | Failure>;
  mapGoogleLocation: (locationId: string, branch: string, linked: boolean, actor: string) => Promise<Success | Failure>;
  submitReviewReply: (reviewId: string, text: string, actor: string) => Promise<Success | Failure>;
  requestReviewReplyRemoval: (reviewId: string, actor: string) => Promise<Success | Failure>;
  approveReviewReply: (reviewId: string, actor: string) => Promise<Success | Failure>;
  declineReviewReply: (reviewId: string, reason: string, actor: string) => Promise<Success | Failure>;
  withdrawReviewReply: (reviewId: string, actor: string) => Promise<Success | Failure>;
  updateOrganization: (input: OrganizationInput, actor: string) => Promise<Success | Failure>;
  platformUser: PlatformOperator | null;
  platformSignIn: (email: string, password: string) => Promise<Success | Failure>;
  platformSignOut: () => Promise<void>;
  createAcademy: (input: AcademyCreateInput) => Promise<Success<{ id: string }> | Failure>;
  updateAcademySubscription: (
    tenantId: string,
    input: { planId: string; status: SubscriptionStatus; trialEnds: string; graceUntil: string },
  ) => Promise<Success | Failure>;
  setAcademyStatus: (tenantId: string, status: SubscriptionStatus) => Promise<Success | Failure>;
  resetTenantAdmin: (tenantId: string) => Promise<Success | Failure>;
  beginSupport: (tenantId: string) => Promise<Success<{ href: string }> | Failure>;
  endSupport: () => Promise<void>;
  addOperator: (input: OperatorInput) => Promise<Success | Failure>;
  setOperatorActive: (operatorId: string, active: boolean) => Promise<Success | Failure>;
  resetOperatorPassword: (operatorId: string) => Promise<Success | Failure>;
  updatePlan: (plan: CatalogPlan) => Promise<Success | Failure>;
  setTenantLoginActive: (tenantId: string, loginId: string, active: boolean) => Promise<Success | Failure>;
  resetStaffAccess: (userId: string, actor: string) => Promise<Success | Failure>;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

type AuthMe = {
  kind: "platform" | "staff" | "support";
  name: string;
  email: string;
  staffId?: string;
  roleKey?: string;
  tenantSlug?: string;
  operatorId?: string;
};

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [academy, setAcademy] = useState<AcademyData>(emptyAcademy());
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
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
        setSessionUserId(null);
        setPlatformUserId(null);
        setSupport(null);
        setAcademy(emptyAcademy());
        return;
      }
      if (me.kind === "platform") {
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

  const fail = (error: unknown): Failure => ({ ok: false, message: apiMessage(error) });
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
    const platformUser = operators.find((item) => item.email === platformUserId && item.active) ?? operators.find((item) => item.id === platformUserId) ?? null;

    const run = async <T,>(fn: () => Promise<T>): Promise<Success<T extends object ? T : object> | Failure> => {
      try {
        const result = await fn();
        await refreshAcademy();
        return { ok: true, ...(typeof result === "object" && result ? result : {}) } as Success<T extends object ? T : object>;
      } catch (error) {
        return fail(error);
      }
    };

    return {
      ...academy,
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
      signIn: async (slug, email, password) => {
        try {
          const me = await api<AuthMe>("/auth/tenant/sign-in", {
            method: "POST",
            body: JSON.stringify({ slug: slug.trim().toLowerCase(), email, password }),
          });
          await applyMe(me);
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
      addEnquiry: async (input) => {
        try {
          const course = academy.courses.find((item) => item.name === input.course);
          const created = await api<{ code: string }>("/academy/enquiries", {
            method: "POST",
            body: JSON.stringify({
              name: input.studentName,
              phone: input.contact,
              email: input.email,
              branchId,
              courseId: course?.id,
              enquiryDate: input.enquiryDate,
              source: SOURCE_TO_API[input.source],
              status: STATUS_TO_API[input.status],
              remarks: input.remarks,
              followUpDate: input.followUpDate || undefined,
              nextActionDate: input.nextActionDate || undefined,
              nextAction: input.nextAction,
              groupAdded: input.groupAdded,
            }),
          });
          await refreshAcademy();
          return { ok: true, id: created.code };
        } catch (error) {
          return fail(error);
        }
      },
      updateEnquiry: async (enquiry) => {
        const course = academy.courses.find((item) => item.name === enquiry.course);
        await api(`/academy/enquiries/${enquiry.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: enquiry.studentName,
            phone: enquiry.contact,
            email: enquiry.email,
            courseId: course?.id,
            source: SOURCE_TO_API[enquiry.source],
            status: STATUS_TO_API[enquiry.status],
            remarks: enquiry.remarks,
            followUpDate: enquiry.followUpDate || undefined,
            nextActionDate: enquiry.nextActionDate || undefined,
            nextAction: enquiry.nextAction,
            groupAdded: enquiry.groupAdded,
          }),
        });
        await refreshAcademy();
      },
      saveFollowUp: async (enquiry, input) => {
        await api(`/academy/enquiries/${enquiry.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            remarks: input.remarks,
            followUpDate: input.followUpDate || undefined,
            nextActionDate: input.nextActionDate || undefined,
            nextAction: input.nextAction,
            groupAdded: input.groupAdded,
          }),
        });
        await refreshAcademy();
      },
      markJoined: async (enquiryId, input) => {
        try {
          const enquiry = academy.enquiries.find((item) => item.id === enquiryId);
          const course = academy.courses.find((item) => item.name === enquiry?.course);
          const batch = academy.batches.find((item) => item.name === input.batch);
          if (!enquiry || !course || !batch) return { ok: false, message: "Choose a batch that belongs to this course." };
          const plan = course.feePlans.find((item) => item.id === input.feePlanId);
          const created = await api<{ code: string }>("/academy/admissions", {
            method: "POST",
            body: JSON.stringify({
              enquiryId,
              courseId: course.id,
              branchId,
              joinedOn: input.joinedOn,
              agreedFee: input.agreedFee,
              feePlanName: plan?.name ?? "",
              batchIds: [batch.id],
              instalments: (plan?.parts.length ? plan.parts : [{ label: "On joining", percent: 100, dueOn: input.joinedOn }]).map(
                (part) => ({
                  label: part.label,
                  percent: part.percent,
                  amount: Math.round((input.agreedFee * part.percent) / 100),
                  dueOn: part.dueOn,
                }),
              ),
            }),
          });
          await refreshAcademy();
          return { ok: true, admissionId: created.code };
        } catch (error) {
          return fail(error);
        }
      },
      recordAdmissionPayment: async (admissionId, input) =>
        run(() =>
          api(`/academy/admissions/${admissionId}/payments`, {
            method: "POST",
            body: JSON.stringify({
              amount: input.amount,
              date: input.date,
              mode: MODE_TO_API[input.mode],
              kind: input.kind,
              note: input.note,
            }),
          }),
        ),
      addExpense: async (input) => {
        const created = await api<{ code: string }>("/academy/expenses", {
          method: "POST",
          body: JSON.stringify({
            branchId,
            date: input.date,
            purpose: input.purpose,
            amount: input.amount,
            invoiceNumber: input.invoiceNumber,
            notes: input.notes,
          }),
        });
        await refreshAcademy();
        return created.code;
      },
      updatePlacement: async (placement, input) => {
        await api(`/academy/placements/${placement.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            mockRank: RANK_TO_API[input.mockRank],
            company: input.company,
            salary: input.salary,
            status: PLACEMENT_TO_API[input.status],
            updatedOn: input.updatedOn,
            notes: input.notes,
          }),
        });
        await refreshAcademy();
      },
      addCandidate: async (input) => {
        const created = await api<{ code: string }>("/academy/consultancy", {
          method: "POST",
          body: JSON.stringify({
            branchId,
            name: input.name,
            contact: input.contact,
            email: input.email,
            progress: CONSULTANCY_TO_API[input.progress],
            company: input.company,
            salary: input.salary,
            agreedFee: input.agreedFee,
            addedOn: input.addedOn,
            notes: input.notes,
          }),
        });
        await refreshAcademy();
        return created.code;
      },
      updateCandidate: async (candidate, input) => {
        await api(`/academy/consultancy/${candidate.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: input.name,
            contact: input.contact,
            email: input.email,
            progress: CONSULTANCY_TO_API[input.progress],
            company: input.company,
            salary: input.salary,
            agreedFee: input.agreedFee,
            notes: input.notes,
          }),
        });
        await refreshAcademy();
      },
      recordConsultancyPayment: async (candidateId, input) =>
        run(() =>
          api(`/academy/consultancy/${candidateId}/payments`, {
            method: "POST",
            body: JSON.stringify({
              amount: input.amount,
              date: input.date,
              mode: MODE_TO_API[input.mode],
              kind: input.kind,
              note: input.note,
            }),
          }),
        ),
      addStaff: async (input) => {
        try {
          const created = await api<{ code: string; email: string }>("/academy/staff", {
            method: "POST",
            body: JSON.stringify({
              name: input.name,
              email: input.email,
              password: input.password,
              kind: KIND_TO_API[input.kind],
              roleId: input.role,
              contact: input.contact,
            }),
          });
          await refreshAcademy();
          return { ok: true, id: created.code, email: created.email };
        } catch (error) {
          return fail(error);
        }
      },
      recordStaffAttendance: async (staffId, input) =>
        run(() =>
          api(`/academy/staff/${staffId}/attendance`, {
            method: "POST",
            body: JSON.stringify({ date: input.date, status: ATTENDANCE_TO_API[input.status], note: input.note }),
          }),
        ),
      removeStaffAttendance: async (staffId, entryId) =>
        run(() => api(`/academy/staff/${staffId}/attendance/${entryId}`, { method: "DELETE" })),
      updateStaffBank: async (staffId, input) =>
        run(() => api(`/academy/staff/${staffId}/bank`, { method: "PATCH", body: JSON.stringify(input) })),
      reviseStaffSalary: async (staffId, input) =>
        run(() => api(`/academy/staff/${staffId}/revisions`, { method: "POST", body: JSON.stringify(input) })),
      removeSalaryRevision: async (staffId, revisionId) =>
        run(() => api(`/academy/staff/${staffId}/revisions/${revisionId}`, { method: "DELETE" })),
      recordSalaryTransfer: async (staffId, input) =>
        run(() =>
          api(`/academy/staff/${staffId}/transfers`, {
            method: "POST",
            body: JSON.stringify({ ...input, mode: MODE_TO_API[input.mode] }),
          }),
        ),
      removeSalaryTransfer: async (staffId, transferId) =>
        run(() => api(`/academy/staff/${staffId}/transfers/${transferId}`, { method: "DELETE" })),
      setStaffActive: async (userId, active) =>
        run(() => api(`/academy/staff/${userId}`, { method: "PATCH", body: JSON.stringify({ active }) })),
      setPermission: async (role, module, level) =>
        run(() =>
          api("/academy/roles/permissions", {
            method: "PATCH",
            body: JSON.stringify({
              permissions: { ...academy.permissions, [role]: { ...academy.permissions[role], [module]: level } },
              exportRoleKeys: academy.exportRoles,
            }),
          }),
        ),
      setExport: async (role, allowed) =>
        run(() =>
          api("/academy/roles/permissions", {
            method: "PATCH",
            body: JSON.stringify({
              permissions: academy.permissions,
              exportRoleKeys: allowed
                ? [...new Set([...academy.exportRoles, role])]
                : academy.exportRoles.filter((item) => item !== role),
            }),
          }),
        ),
      saveRolePermissions: async (permissions, exportRoles) =>
        run(() =>
          api("/academy/roles/permissions", {
            method: "PATCH",
            body: JSON.stringify({ permissions, exportRoleKeys: exportRoles }),
          }),
        ),
      addCourse: async (input) => {
        try {
          const created = await api<{ code: string }>("/academy/courses", {
            method: "POST",
            body: JSON.stringify(input),
          });
          await refreshAcademy();
          return { ok: true, id: created.code };
        } catch (error) {
          return fail(error);
        }
      },
      updateCourse: async (course, input) =>
        run(() => api(`/academy/courses/${course.id}`, { method: "PATCH", body: JSON.stringify(input) })),
      addSyllabusTopic: async (courseId, input) =>
        run(() => api(`/academy/courses/${courseId}/syllabus`, { method: "POST", body: JSON.stringify(input) })),
      removeSyllabusTopic: async (courseId, topicId) => {
        await api(`/academy/courses/${courseId}/syllabus/${topicId}`, { method: "DELETE" });
        await refreshAcademy();
      },
      addClassSlot: async (batchId, input) =>
        run(() => api(`/academy/batches/${batchId}/classes`, { method: "POST", body: JSON.stringify(input) })),
      removeClassSlot: async (batchId, slotId) => {
        await api(`/academy/batches/${batchId}/classes/${slotId}`, { method: "DELETE" });
        await refreshAcademy();
      },
      addFeePlan: async (courseId, input) =>
        run(() => api(`/academy/courses/${courseId}/fee-plans`, { method: "POST", body: JSON.stringify(input) })),
      removeFeePlan: async (courseId, planId) => {
        await api(`/academy/courses/${courseId}/fee-plans/${planId}`, { method: "DELETE" });
        await refreshAcademy();
      },
      addBatch: async (courseId, input) => {
        try {
          const created = await api<{ code: string }>("/academy/batches", {
            method: "POST",
            body: JSON.stringify({
              courseId,
              branchId,
              name: input.name,
              startsOn: input.startsOn,
              endsOn: input.endsOn,
            }),
          });
          await refreshAcademy();
          return { ok: true, id: created.code };
        } catch (error) {
          return fail(error);
        }
      },
      assignBatchStaff: async (batchId, staffId) =>
        run(() => api(`/academy/batches/${batchId}/staff/${staffId}`, { method: "POST" })),
      removeBatchStaff: async (batchId, staffId) =>
        run(() => api(`/academy/batches/${batchId}/staff/${staffId}`, { method: "DELETE" })),
      addAdmission: async (input) => {
        try {
          const enquiry = await api<{ code: string }>("/academy/enquiries", {
            method: "POST",
            body: JSON.stringify({
              name: input.studentName,
              phone: input.contact,
              email: input.email,
              branchId,
              courseId: input.courseId,
              enquiryDate: input.joinedOn,
              source: SOURCE_TO_API[input.source],
              status: "joined",
            }),
          });
          const course = academy.courses.find((item) => item.id === input.courseId);
          const plan = course?.feePlans.find((item) => item.id === input.feePlanId);
          const created = await api<{ code: string }>("/academy/admissions", {
            method: "POST",
            body: JSON.stringify({
              enquiryId: enquiry.code,
              courseId: input.courseId,
              branchId,
              joinedOn: input.joinedOn,
              agreedFee: input.agreedFee,
              feePlanName: plan?.name ?? "",
              batchIds: input.batchIds,
              instalments: (plan?.parts.length ? plan.parts : [{ label: "On joining", percent: 100, dueOn: input.joinedOn }]).map(
                (part) => ({
                  label: part.label,
                  percent: part.percent,
                  amount: Math.round((input.agreedFee * part.percent) / 100),
                  dueOn: part.dueOn,
                }),
              ),
            }),
          });
          await api(`/academy/enquiries/${enquiry.code}/profile`, { method: "PATCH", body: JSON.stringify(input) });
          await refreshAcademy();
          return { ok: true, admissionId: created.code };
        } catch (error) {
          return fail(error);
        }
      },
      setAdmissionStatus: async (admissionId, status, input) =>
        run(() =>
          api(`/academy/admissions/${admissionId}/status`, {
            method: "PATCH",
            body: JSON.stringify({
              status: ADMISSION_TO_API[status],
              discontinuedOn: input?.discontinuedOn,
              discontinueReason: input?.discontinueReason,
            }),
          }),
        ),
      assignAdmissionBatch: async (admissionId, batchId) =>
        run(() => api(`/academy/admissions/${admissionId}/batches/${batchId}`, { method: "POST" })),
      detachAdmissionBatch: async (admissionId, batchId) =>
        run(() => api(`/academy/admissions/${admissionId}/batches/${batchId}`, { method: "DELETE" })),
      updateStudentProfile: async (enquiryId, input) =>
        run(() => api(`/academy/enquiries/${enquiryId}/profile`, { method: "PATCH", body: JSON.stringify(input) })),
      recordAttendance: async (admissionId, input) =>
        run(() =>
          api("/academy/attendance", {
            method: "POST",
            body: JSON.stringify({
              admissionId,
              batchId: input.batchId,
              date: input.date,
              status: ATTENDANCE_TO_API[input.status],
              note: input.note,
            }),
          }),
        ),
      removeAttendance: async (admissionId, entryId) =>
        run(() => api(`/academy/admissions/${admissionId}/attendance/${entryId}`, { method: "DELETE" })),
      recordTest: async (batchId, input) =>
        run(() =>
          api("/academy/assessments", {
            method: "POST",
            body: JSON.stringify({ ...input, batchId }),
          }),
        ),
      updateTestMarks: async (testId, input) =>
        run(() => api(`/academy/assessments/${testId}/marks`, { method: "POST", body: JSON.stringify(input) })),
      rescheduleTest: async (testId, input) =>
        run(() => api(`/academy/assessments/${testId}`, { method: "PATCH", body: JSON.stringify(input) })),
      setTestCancelled: async (testId, cancelled) =>
        run(() =>
          api(`/academy/assessments/${testId}`, {
            method: "PATCH",
            body: JSON.stringify({ status: cancelled ? "cancelled" : "scheduled" }),
          }),
        ),
      updateTestRemarks: async (testId, input) =>
        run(() => api(`/academy/assessments/${testId}`, { method: "PATCH", body: JSON.stringify(input) })),
      removeTest: async (testId) => run(() => api(`/academy/assessments/${testId}`, { method: "DELETE" })),
      connectGoogle: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      disconnectGoogle: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      syncGoogleReviews: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      setReplyApproval: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      mapGoogleLocation: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      submitReviewReply: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      requestReviewReplyRemoval: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      approveReviewReply: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      declineReviewReply: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      withdrawReviewReply: async () => ({ ok: false, message: "Google reviews is not connected on this academy yet." }),
      updateOrganization: async (input) =>
        run(() => api("/academy/organization", { method: "PATCH", body: JSON.stringify(input) })),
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
      updatePlan: async (plan) => {
        try {
          await api(`/platform/plans/${plan.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              name: plan.name,
              summary: plan.summary,
              modules: plan.modules,
              staffSeats: plan.staffSeats,
              storageMb: plan.storageMb,
              csvExport: plan.csvExport,
              priceInr: plan.priceInr,
              billingPeriod: plan.billingPeriod,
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
      resetStaffAccess: async (userId) =>
        run(() =>
          api(`/academy/staff/${userId}/password`, {
            method: "POST",
            body: JSON.stringify({ password: DEMO_PASSWORD }),
          }),
        ),
    };
  }, [
    academy,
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
