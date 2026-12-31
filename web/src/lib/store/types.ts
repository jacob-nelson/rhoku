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
  FeeCollectionRulesInput,
  LeadTemperatureSettingsInput,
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
  StaffEditInput,
  StaffInput,
  StudentProfileInput,
  SyllabusInput,
  TestInput,
  TestMarksInput,
  TestRemarksInput,
  TestScheduleInput,
} from "@/lib/schemas";
import type {
  AcademyData,
  AccessLevel,
  AdmissionStatus,
  ConsultancyCandidate,
  CourseOffering,
  Enquiry,
  EnquiryTemperature,
  InternalPlacement,
  ModuleKey,
  Role,
  StaffUser,
} from "@/lib/types";

export type Success<T = object> = { ok: true } & T;
export type Failure = { ok: false; message: string };
export type Run = <T>(fn: () => Promise<T>) => Promise<Success<T extends object ? T : object> | Failure>;

export type AuthMe = {
  kind: "platform" | "staff" | "support";
  name: string;
  email: string;
  staffId?: string;
  roleKey?: string;
  tenantSlug?: string;
  operatorId?: string;
};

export interface AcademyState extends AcademyData {
  tenantSlug: string;
  sessionUserId: string | null;
  platformUserId: string | null;
  operators: PlatformOperator[];
  plans: CatalogPlan[];
  tenants: TenantAccount[];
  platformAudit: AcademyData["audit"];
  support: SupportSession | null;
}

export interface AcademyContextValue extends AcademyState {
  ready: boolean;
  user: StaffUser | null;
  signIn: (
    email: string,
    password: string,
    slug?: string,
  ) => Promise<Success | Failure | { ok: true; academies: Array<{ name: string; slug: string }> }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string, password: string) => Promise<Success<{ active: boolean }> | Failure>;
  addEnquiry: (input: EnquiryInput, actor: string) => Promise<Success<{ id: string }> | Failure>;
  updateEnquiry: (enquiry: Enquiry, actor: string) => Promise<void>;
  setEnquiryTemperature: (
    enquiryId: string,
    temperature: EnquiryTemperature,
    note: string | undefined,
    actor: string,
  ) => Promise<void>;
  updateLeadTemperatureSettings: (
    input: LeadTemperatureSettingsInput,
    actor: string,
  ) => Promise<Success | Failure>;
  updateFeeCollectionRules: (
    input: FeeCollectionRulesInput,
    actor: string,
  ) => Promise<Success | Failure>;
  saveFollowUp: (enquiry: Enquiry, input: FollowUpInput, actor: string) => Promise<void>;
  markJoined: (enquiryId: string, input: JoinInput, actor: string) => Promise<Success<{ admissionId: string }> | Failure>;
  recordAdmissionPayment: (admissionId: string, input: LedgerInput, actor: string) => Promise<Success | Failure>;
  addExpense: (input: ExpenseInput, actor: string) => Promise<string>;
  updatePlacement: (placement: InternalPlacement, input: PlacementInput, actor: string) => Promise<void>;
  addCandidate: (input: ConsultancyInput, actor: string) => Promise<string>;
  updateCandidate: (candidate: ConsultancyCandidate, input: ConsultancyInput, actor: string) => Promise<void>;
  recordConsultancyPayment: (candidateId: string, input: LedgerInput, actor: string) => Promise<Success | Failure>;
  addStaff: (input: StaffInput, actor: string) => Promise<Success<{ id: string; email: string }> | Failure>;
  updateStaff: (staffId: string, input: StaffEditInput, actor: string) => Promise<Success | Failure>;
  recordStaffAttendance: (staffId: string, input: StaffAttendanceInput, actor: string) => Promise<Success | Failure>;
  removeStaffAttendance: (staffId: string, entryId: string, actor: string) => Promise<Success | Failure>;
  updateStaffBank: (staffId: string, input: StaffBankInput, actor: string) => Promise<Success | Failure>;
  reviseStaffSalary: (staffId: string, input: SalaryRevisionInput, actor: string) => Promise<Success | Failure>;
  updateStaffSalary: (
    staffId: string,
    revisionId: string,
    input: SalaryRevisionInput,
    actor: string,
  ) => Promise<Success | Failure>;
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
  createPlan: (plan: Omit<CatalogPlan, "id">) => Promise<Success<{ id: string }> | Failure>;
  updatePlan: (plan: CatalogPlan) => Promise<Success | Failure>;
  setTenantLoginActive: (tenantId: string, loginId: string, active: boolean) => Promise<Success | Failure>;
  resetStaffAccess: (userId: string, actor: string) => Promise<Success | Failure>;
}
