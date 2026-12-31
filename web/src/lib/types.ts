export const ROLES = [
  "Administrator",
  "Admissions",
  "Finance",
  "Placement",
  "Management",
  "Faculty",
] as const;
export type Role = (typeof ROLES)[number];

export const STAFF_KINDS = ["Teaching", "Non-teaching"] as const;
export type StaffKind = (typeof STAFF_KINDS)[number];

export const SOURCES = [
  "Walk-in",
  "Website",
  "Referral",
  "Instagram",
  "Google",
  "WhatsApp",
] as const;
export type Source = (typeof SOURCES)[number];

export const ENQUIRY_STATUSES = [
  "New",
  "Contacted",
  "Follow-up",
  "Interested",
  "Joined",
  "Not interested",
  "Closed",
] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_TEMPERATURES = ["Hot", "Warm", "Cold"] as const;
export type EnquiryTemperature = (typeof ENQUIRY_TEMPERATURES)[number];

export const PAYMENT_MODES = ["Cash", "UPI", "Bank transfer", "Card"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const PLACEMENT_STATUSES = [
  "Eligible",
  "In process",
  "Offered",
  "Joined company",
  "On hold",
] as const;
export type PlacementStatus = (typeof PLACEMENT_STATUSES)[number];

export const MOCK_RANKS = ["P1", "P2", "P3", "P4", "Unranked"] as const;
export type MockRank = (typeof MOCK_RANKS)[number];

export const CONSULTANCY_STATUSES = [
  "Sourced",
  "Screening",
  "Interview",
  "Offered",
  "Placed",
  "Dropped",
] as const;
export type ConsultancyStatus = (typeof CONSULTANCY_STATUSES)[number];

export const ADMISSION_STATUSES = ["Active", "Completed", "Discontinued"] as const;
export type AdmissionStatus = (typeof ADMISSION_STATUSES)[number];

export const ATTENDANCE_MARKS = ["Present", "Absent", "Late"] as const;
export type AttendanceMark = (typeof ATTENDANCE_MARKS)[number];

export const GENDERS = ["Female", "Male", "Other"] as const;
export type Gender = (typeof GENDERS)[number];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export interface StudentProfile {
  photo: string;
  dateOfBirth: string;
  gender: Gender | "";
  bloodGroup: BloodGroup | "";
  qualification: string;
  address: string;
  parentName: string;
  parentRelation: string;
  parentContact: string;
  emergencyName: string;
  emergencyRelation: string;
  emergencyContact: string;
  otherContactName: string;
  otherContact: string;
  otherContactNote: string;
}

export interface AttendanceEntry {
  id: string;
  date: string;
  batchId: string;
  status: AttendanceMark;
  note: string;
}

export interface TestResult {
  admissionId: string;
  absent: boolean;
  marks: number | null;
  remarks: string;
}

export type TestStatus = "scheduled" | "cancelled";

export interface BatchTest {
  id: string;
  batchId: string;
  title: string;
  conductedOn: string;
  staffId: string;
  maxMarks: number;
  status: TestStatus;
  remarks: string;
  results: TestResult[];
}

export type ModuleKey =
  | "dashboard"
  | "enquiries"
  | "courses"
  | "admissions"
  | "expenses"
  | "placements"
  | "consultancy"
  | "reports"
  | "reviews"
  | "staff"
  | "organization"
  | "audit";

export type AccessLevel = "none" | "read" | "write";

export interface Enquiry extends StudentProfile {
  id: string;
  enquiryDate: string;
  studentName: string;
  contact: string;
  email: string;
  groupAdded: boolean;
  source: Source;
  course: string;
  status: EnquiryStatus;
  remarks: string;
  followUpDate: string;
  nextFollowUpAt: string;
  nextActionDate: string;
  nextAction: string;
  temperature: EnquiryTemperature | "";
  temperatureNote: string;
  temperatureUpdatedAt: string;
  lastActivityAt: string;
  suggestCooling: boolean;
}

export interface EnquiryTemperatureHistoryEntry {
  id: string;
  enquiryId: string;
  temperature: EnquiryTemperature;
  note: string;
  changedAt: string;
  actorName: string;
}

export interface LeadTemperatureLevelSettings {
  description: string;
  followUpDays: number;
}

export interface LeadTemperatureSettings {
  hot: LeadTemperatureLevelSettings;
  warm: LeadTemperatureLevelSettings;
  cold: LeadTemperatureLevelSettings;
  hotInactivityDays: number;
  whatsappTemplates: Record<"hot" | "warm" | "cold", string>;
}

export type LedgerKind = "charge" | "discount" | "payment" | "refund" | "adjustment";

export type AdmissionFeePlanType = "oneTime" | "fixedInstalments" | "flexible";

export interface LedgerEntry {
  id: string;
  kind: LedgerKind;
  amount: number;
  date: string;
  mode: PaymentMode;
  receivedBy: string;
  note: string;
  reference: string;
}

export interface FeeCollectionRules {
  minPaymentAmount: number | null;
  admissionMinimumAmount: number | null;
  clearByMode: "off" | "courseEnd" | "fixedDate";
  overpaymentPolicy: "block" | "advance";
  reminderInactiveDays: number | null;
  reminderBeforeClearByDays: number | null;
}

export interface SyllabusTopic {
  id: string;
  title: string;
  hours: number;
}

export interface FeePart {
  label: string;
  percent: number;
  dueOn: string;
}

export interface FeePlan {
  id: string;
  name: string;
  parts: FeePart[];
}

export interface ClassSlot {
  id: string;
  date: string;
  start: string;
  end: string;
  topic: string;
}

export interface CourseOffering {
  id: string;
  name: string;
  durationWeeks: number;
  fee: number;
  summary: string;
  opensPlacement: boolean;
  syllabus: SyllabusTopic[];
  feePlans: FeePlan[];
}

export interface Batch {
  id: string;
  courseId: string;
  name: string;
  startsOn: string;
  endsOn: string;
  schedule: ClassSlot[];
  staffIds: string[];
}

export interface Admission {
  id: string;
  enquiryId: string;
  batch: string;
  batchId: string;
  batchIds: string[];
  status: AdmissionStatus;
  discontinuedOn: string;
  discontinueReason: string;
  source: Source;
  referralBonus: number;
  referrerName: string;
  agreedFee: number;
  discountAmount: number;
  joinedOn: string;
  feePlanName: string;
  feePlanType: AdmissionFeePlanType;
  clearByDate: string;
  feeStatementToken: string;
  feeSchedule: FeePart[];
  ledger: LedgerEntry[];
  instalments: LedgerEntry[];
  attendance: AttendanceEntry[];
}

export interface BillFile {
  name: string;
  type: string;
  dataUrl: string;
}

export interface Expense {
  id: string;
  date: string;
  purpose: string;
  amount: number;
  debitedBy: string;
  invoiceNumber: string;
  notes: string;
  bills: BillFile[];
}

export interface InternalPlacement {
  id: string;
  admissionId: string;
  mockRank: MockRank;
  company: string;
  salary: string;
  status: PlacementStatus;
  updatedOn: string;
  notes: string;
}

export interface ConsultancyCandidate {
  id: string;
  name: string;
  contact: string;
  email: string;
  progress: ConsultancyStatus;
  company: string;
  salary: string;
  agreedFee: number;
  addedOn: string;
  notes: string;
  collections: LedgerEntry[];
}

export interface StaffAttendance {
  id: string;
  date: string;
  status: AttendanceMark;
  note: string;
}

export interface StaffBank {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
}

export interface SalaryRevision {
  id: string;
  effectiveOn: string;
  amount: number;
  reason: string;
}

export interface SalaryTransfer {
  id: string;
  paidOn: string;
  period: string;
  amount: number;
  mode: PaymentMode;
  reference: string;
  note: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  kind: StaffKind;
  role: Role;
  active: boolean;
  password: string;
  photo: string;
  contact: string;
  gender: Gender | "";
  bloodGroup: BloodGroup | "";
  qualifications: string[];
  joinedOn: string;
  relievedOn: string;
  address: string;
  attendance: StaffAttendance[];
  bank: StaffBank;
  revisions: SalaryRevision[];
  transfers: SalaryTransfer[];
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  module: string;
  action: string;
  detail: string;
  enquiryCode?: string;
}

export type GoogleConnectionStatus = "connected" | "needs-reconnection" | "disconnected";

export interface GoogleConnection {
  status: GoogleConnectionStatus;
  accountEmail: string;
  connectedOn: string;
  connectedBy: string;
  lastSyncedAt: string;
  requireReplyApproval: boolean;
}

export interface GoogleLocation {
  id: string;
  title: string;
  address: string;
  branch: string;
  verified: boolean;
  linked: boolean;
}

export type GoogleReplyModeration = "" | "pending" | "approved" | "rejected";
export type GoogleReplyDraftKind = "" | "post" | "edit" | "delete";
export type GoogleReplyApproval = "" | "pending" | "rejected";

export interface GoogleReview {
  id: string;
  locationId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  reviewedOn: string;
  updatedOn: string;
  reply: string;
  repliedOn: string;
  moderation: GoogleReplyModeration;
  moderationReason: string;
  draftReply: string;
  draftKind: GoogleReplyDraftKind;
  draftBy: string;
  draftAt: string;
  approval: GoogleReplyApproval;
  approvalReason: string;
}

export interface Organization {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  logo: string;
}

export interface AcademyData {
  permissions: Record<Role, Record<ModuleKey, AccessLevel>>;
  exportRoles: Role[];
  courses: CourseOffering[];
  batches: Batch[];
  enquiries: Enquiry[];
  admissions: Admission[];
  expenses: Expense[];
  placements: InternalPlacement[];
  consultancy: ConsultancyCandidate[];
  staff: StaffUser[];
  tests: BatchTest[];
  audit: AuditEvent[];
  enquiryLogs: AuditEvent[];
  enquiryTemperatureHistory: EnquiryTemperatureHistoryEntry[];
  leadTemperatureSettings: LeadTemperatureSettings;
  feeCollectionRules: FeeCollectionRules;
  googleConnection: GoogleConnection;
  googleLocations: GoogleLocation[];
  googleReviews: GoogleReview[];
  organization: Organization;
}
