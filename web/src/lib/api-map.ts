import { parseFeeCollectionRules } from "@/lib/fee-ledger";
import { copyPermissions, DEFAULT_EXPORT_ROLES } from "@/lib/permissions";
import type { CatalogPlan, PlatformOperator, SubscriptionStatus, TenantAccount } from "@/lib/platform";
import type {
  AcademyData,
  AccessLevel,
  Admission,
  AdmissionStatus,
  AttendanceMark,
  AuditEvent,
  Batch,
  ConsultancyStatus,
  CourseOffering,
  Enquiry,
  EnquiryStatus,
  GoogleConnection,
  GoogleLocation,
  GoogleReview,
  LedgerEntry,
  MockRank,
  ModuleKey,
  Organization,
  PaymentMode,
  PlacementStatus,
  Role,
  Source,
  StaffKind,
  StaffUser,
} from "@/lib/types";
import {
  parseLeadTemperatureSettings,
  shouldSuggestCooling,
  temperatureFromApi,
} from "@/lib/lead-temperature";
import { ROLES } from "@/lib/types";

type Row = Record<string, unknown>;

const SOURCE_TO_UI: Record<string, Source> = {
  walkIn: "Walk-in",
  phone: "Walk-in",
  website: "Website",
  referral: "Referral",
  instagram: "Instagram",
  google: "Google",
  whatsapp: "WhatsApp",
};

export const SOURCE_TO_API: Record<Source, string> = {
  "Walk-in": "walkIn",
  Website: "website",
  Referral: "referral",
  Instagram: "instagram",
  Google: "google",
  WhatsApp: "whatsapp",
};

const STATUS_TO_UI: Record<string, EnquiryStatus> = {
  new: "New",
  contacted: "Contacted",
  followUp: "Follow-up",
  interested: "Interested",
  joined: "Joined",
  notInterested: "Not interested",
  closed: "Closed",
};

export const STATUS_TO_API: Record<EnquiryStatus, string> = {
  New: "new",
  Contacted: "contacted",
  "Follow-up": "followUp",
  Interested: "interested",
  Joined: "joined",
  "Not interested": "notInterested",
  Closed: "closed",
};

const MODE_TO_UI: Record<string, PaymentMode> = {
  cash: "Cash",
  upi: "UPI",
  bankTransfer: "Bank transfer",
  card: "Card",
  cheque: "Bank transfer",
  online: "UPI",
};

export const MODE_TO_API: Record<PaymentMode, string> = {
  Cash: "cash",
  UPI: "upi",
  "Bank transfer": "bankTransfer",
  Card: "card",
};

export function mapWorkspace(payload: Row): AcademyData {
  const students = rows(payload.students);
  const courses = rows(payload.courses);
  const batches = rows(payload.batches);
  const enquiries = rows(payload.enquiries);
  const admissions = rows(payload.admissions);
  const staff = rows(payload.staff);
  const roles = rows(payload.roles);
  const permissions = rows(payload.permissions);
  const syllabus = rows(payload.syllabus);
  const feePlans = rows(payload.feePlans);
  const feePlanParts = rows(payload.feePlanParts);
  const batchStaff = rows(payload.batchStaff);
  const admissionBatches = rows(payload.admissionBatches);
  const classSessions = rows(payload.classSessions);
  const ledger = rows(payload.ledger);
  const attendance = rows(payload.attendance);
  const assessments = rows(payload.assessments);
  const results = rows(payload.results);
  const expenses = rows(payload.expenses);
  const placements = rows(payload.placements);
  const consultancy = rows(payload.consultancy);
  const staffAttendance = rows(payload.staffAttendance);
  const salaryRevisions = rows(payload.salaryRevisions);
  const salaryTransfers = rows(payload.salaryTransfers);
  const instalments = rows(payload.instalments);
  const settings = (payload.settings ?? {}) as Row;

  const studentById = index(students);
  const courseById = index(courses);
  const batchById = index(batches);
  const roleById = index(roles);
  const staffById = index(staff);
  const admissionById = index(admissions);

  const mappedCourses: CourseOffering[] = courses.map((course) => ({
    id: str(course.code),
    name: str(course.name),
    durationWeeks: num(course.durationWeeks),
    fee: num(course.fee),
    summary: str(course.summary),
    opensPlacement: Boolean(course.opensPlacement),
    syllabus: syllabus
      .filter((topic) => topic.courseId === course.id)
      .sort((a, b) => num(a.position) - num(b.position))
      .map((topic) => ({ id: str(topic.id), title: str(topic.title), hours: num(topic.hours) })),
    feePlans: feePlans
      .filter((plan) => plan.courseId === course.id)
      .map((plan) => ({
        id: str(plan.id),
        name: str(plan.name),
        parts: feePlanParts
          .filter((part) => part.feePlanId === plan.id)
          .sort((a, b) => num(a.position) - num(b.position))
          .map((part) => ({ label: str(part.label), percent: num(part.percent), dueOn: str(part.dueOn) })),
      })),
  }));

  const mappedBatches: Batch[] = batches.map((batch) => ({
    id: str(batch.code),
    courseId: str(courseById.get(str(batch.courseId))?.code),
    name: str(batch.name),
    startsOn: str(batch.startsOn),
    endsOn: str(batch.endsOn),
    schedule: classSessions
      .filter((slot) => slot.batchId === batch.id)
      .map((slot) => ({
        id: str(slot.id),
        date: str(slot.date),
        start: str(slot.start).slice(0, 5),
        end: str(slot.end).slice(0, 5),
        topic: str(slot.topic),
      })),
    staffIds: batchStaff
      .filter((row) => row.batchId === batch.id)
      .map((row) => str(staffById.get(str(row.staffId))?.code)),
  }));

  const leadTemperatureSettings = parseLeadTemperatureSettings(settings.leadTemperatureSettings);
  const feeCollectionRules = parseFeeCollectionRules(settings.feeRules);
  const enquiryCodeByUuid = new Map(enquiries.map((item) => [str(item.id), str(item.code)]));

  const mappedEnquiries: Enquiry[] = enquiries.map((enquiry) => {
    const student = studentById.get(str(enquiry.studentId)) ?? {};
    const course = courseById.get(str(enquiry.courseId));
    const temperature = temperatureFromApi(str(enquiry.temperature) || null);
    const lastActivityAt = str(enquiry.lastActivityAt);
    const temperatureUpdatedAt = str(enquiry.temperatureUpdatedAt);
    return {
      id: str(enquiry.code),
      enquiryDate: str(enquiry.enquiryDate),
      studentName: str(student.name),
      contact: str(student.phone),
      email: str(student.email),
      photo: str(student.photoKey),
      dateOfBirth: str(student.dateOfBirth),
      gender: (str(student.gender) as Enquiry["gender"]) || "",
      bloodGroup: (str(student.bloodGroup) as Enquiry["bloodGroup"]) || "",
      qualification: str(student.qualification),
      address: str(student.address),
      parentName: str(student.parentName),
      parentRelation: str(student.parentRelation),
      parentContact: str(student.parentContact),
      emergencyName: str(student.emergencyName),
      emergencyRelation: str(student.emergencyRelation),
      emergencyContact: str(student.emergencyContact),
      otherContactName: str(student.otherContactName),
      otherContact: str(student.otherContact),
      otherContactNote: str(student.otherContactNote),
      groupAdded: Boolean(enquiry.groupAdded),
      source: SOURCE_TO_UI[str(enquiry.source)] ?? "Walk-in",
      course: str(course?.name),
      status: STATUS_TO_UI[str(enquiry.status)] ?? "New",
      remarks: str(enquiry.remarks),
      followUpDate: str(enquiry.followUpDate),
      nextFollowUpAt: str(enquiry.nextFollowUpAt),
      nextActionDate: str(enquiry.nextActionDate),
      nextAction: str(enquiry.nextAction),
      temperature,
      temperatureNote: str(enquiry.temperatureNote),
      temperatureUpdatedAt,
      lastActivityAt,
      suggestCooling: shouldSuggestCooling({
        temperature,
        lastActivityAt,
        temperatureUpdatedAt,
        settings: leadTemperatureSettings,
      }),
    };
  });

  const mappedAdmissions: Admission[] = admissions.map((admission) => {
    const enquiry = enquiries.find((item) => item.id === admission.enquiryId);
    const batchIds = admissionBatches
      .filter((row) => row.admissionId === admission.id)
      .map((row) => str(batchById.get(str(row.batchId))?.code));
    const firstBatch = mappedBatches.find((batch) => batch.id === batchIds[0]);
    return {
      id: str(admission.code),
      enquiryId: str(enquiry?.code),
      batch: firstBatch?.name ?? "",
      batchId: firstBatch?.id ?? "",
      batchIds,
      status: admissionStatus(str(admission.status)),
      discontinuedOn: str(admission.discontinuedOn),
      discontinueReason: str(admission.discontinueReason),
      source: SOURCE_TO_UI[str(admission.source)] ?? "Walk-in",
      referralBonus: num(admission.referralBonus),
      referrerName: str(admission.referrerName),
      agreedFee: num(admission.agreedFee),
      discountAmount: num(admission.discountAmount),
      joinedOn: str(admission.joinedOn),
      feePlanName: str(admission.feePlanName),
      feePlanType: feePlanTypeFromApi(str(admission.feePlanType)),
      clearByDate: str(admission.clearByDate),
      feeStatementToken: str(admission.feeStatementToken),
      feeSchedule: instalments
        .filter((part) => part.admissionId === admission.id)
        .sort((a, b) => num(a.position) - num(b.position))
        .map((part) => ({ label: str(part.label), percent: num(part.percent), dueOn: str(part.dueOn) })),
      ledger: ledger
        .filter((entry) => entry.admissionId === admission.id)
        .map((entry) => mapLedger(entry, staffById)),
      instalments: ledger
        .filter((entry) => entry.admissionId === admission.id && (str(entry.kind) === "payment" || str(entry.kind) === "refund"))
        .map((entry) => mapLedger(entry, staffById)),
      attendance: attendance
        .filter((entry) => entry.admissionId === admission.id)
        .map((entry) => ({
          id: str(entry.id),
          date: str(entry.date),
          batchId: str(batchById.get(str(entry.batchId))?.code),
          status: attendanceMark(str(entry.status)),
          note: str(entry.note),
        })),
    };
  });

  const mappedStaff: StaffUser[] = staff.map((person) => {
    const role = roleById.get(str(person.roleId));
    return {
      id: str(person.code),
      name: str(person.name),
      email: str(person.email),
      kind: str(person.kind) === "teaching" ? "Teaching" : "Non-teaching",
      role: (str(role?.key) as Role) || "Faculty",
      active: Boolean(person.active),
      password: "",
      photo: str(person.photoKey),
      contact: str(person.contact),
      gender: (str(person.gender) as StaffUser["gender"]) || "",
      bloodGroup: (str(person.bloodGroup) as StaffUser["bloodGroup"]) || "",
      qualifications: Array.isArray(person.qualifications) ? (person.qualifications as string[]) : [],
      joinedOn: str(person.joinedOn),
      relievedOn: str(person.relievedOn),
      address: str(person.address),
      attendance: staffAttendance
        .filter((entry) => entry.staffId === person.id)
        .map((entry) => ({
          id: str(entry.id),
          date: str(entry.date),
          status: attendanceMark(str(entry.status)),
          note: str(entry.note),
        })),
      bank: {
        accountName: str(person.accountName),
        bankName: str(person.bankName),
        accountNumber: str(person.accountNumber),
        ifsc: str(person.ifsc),
      },
      revisions: salaryRevisions
        .filter((entry) => entry.staffId === person.id)
        .map((entry) => ({
          id: str(entry.id),
          effectiveOn: str(entry.effectiveOn),
          amount: num(entry.amount),
          reason: str(entry.reason),
        })),
      transfers: salaryTransfers
        .filter((entry) => entry.staffId === person.id)
        .map((entry) => ({
          id: str(entry.id),
          paidOn: str(entry.paidOn),
          period: str(entry.period),
          amount: num(entry.amount),
          mode: MODE_TO_UI[str(entry.mode)] ?? "Cash",
          reference: str(entry.reference),
          note: str(entry.note),
        })),
    };
  });

  const permissionMatrix = copyPermissions();
  for (const role of roles) {
    const key = str(role.key) as Role;
    if (!ROLES.includes(key)) continue;
    for (const row of permissions.filter((item) => item.roleId === role.id)) {
      permissionMatrix[key][str(row.module) as ModuleKey] = str(row.level) as AccessLevel;
    }
  }

  return {
    permissions: permissionMatrix,
    exportRoles: Array.isArray(settings.exportRoleKeys)
      ? (settings.exportRoleKeys as Role[])
      : DEFAULT_EXPORT_ROLES,
    courses: mappedCourses,
    batches: mappedBatches,
    enquiries: mappedEnquiries,
    admissions: mappedAdmissions,
    expenses: expenses.map((expense) => ({
      id: str(expense.code),
      date: str(expense.date),
      purpose: str(expense.purpose),
      amount: num(expense.amount),
      debitedBy: str(staffById.get(str(expense.debitedById))?.name),
      invoiceNumber: str(expense.invoiceNumber),
      notes: str(expense.notes),
      bills: [],
    })),
    placements: placements.map((placement) => ({
      id: str(placement.code),
      admissionId: str(admissionById.get(str(placement.admissionId))?.code),
      mockRank: mockRank(str(placement.mockRank)),
      company: str(placement.company),
      salary: str(placement.salary),
      status: placementStatus(str(placement.status)),
      updatedOn: str(placement.updatedOn),
      notes: str(placement.notes),
    })),
    consultancy: consultancy.map((candidate) => ({
      id: str(candidate.code),
      name: str(candidate.name),
      contact: str(candidate.contact),
      email: str(candidate.email),
      progress: consultancyStatus(str(candidate.progress)),
      company: str(candidate.company),
      salary: str(candidate.salary),
      agreedFee: num(candidate.agreedFee),
      addedOn: str(candidate.addedOn),
      notes: str(candidate.notes),
      collections: ledger
        .filter((entry) => entry.consultancyCandidateId === candidate.id)
        .map((entry) => mapLedger(entry, staffById)),
    })),
    staff: mappedStaff,
    tests: assessments.map((test) => ({
      id: str(test.code),
      batchId: str(batchById.get(str(test.batchId))?.code),
      title: str(test.title),
      conductedOn: str(test.conductedOn),
      staffId: str(staffById.get(str(test.staffId))?.code),
      maxMarks: num(test.maxMarks),
      status: str(test.status) === "cancelled" ? "cancelled" : "scheduled",
      remarks: str(test.remarks),
      results: results
        .filter((result) => result.assessmentId === test.id)
        .map((result) => ({
          admissionId: str(admissionById.get(str(result.admissionId))?.code),
          absent: Boolean(result.absent),
          marks: result.marks === null || result.marks === undefined ? null : num(result.marks),
          remarks: str(result.remarks),
        })),
    })),
    audit: rows(payload.audit).map(mapAudit),
    enquiryLogs: rows(payload.enquiryLogs).map(mapAudit),
    enquiryTemperatureHistory: rows(payload.enquiryTemperatureHistory).flatMap((row) => {
      const temperature = temperatureFromApi(str(row.temperature));
      if (!temperature) return [];
      return {
        id: str(row.id),
        enquiryId: enquiryCodeByUuid.get(str(row.enquiryId)) ?? str(row.enquiryId),
        temperature,
        note: str(row.note),
        changedAt: str(row.changedAt),
        actorName: str(row.actorName),
      };
    }),
    leadTemperatureSettings,
    feeCollectionRules,
    googleConnection: mapGoogle(payload.googleConnection as Row | null, settings),
    googleLocations: rows(payload.googleLocations).map(
      (location): GoogleLocation => ({
        id: str(location.id),
        title: str(location.title),
        address: str(location.address),
        branch: "",
        verified: Boolean(location.verified),
        linked: Boolean(location.linked),
      }),
    ),
    googleReviews: rows(payload.googleReviews).map(
      (review): GoogleReview => ({
        id: str(review.id),
        locationId: str(review.locationId),
        reviewerName: str(review.reviewerName),
        rating: num(review.rating),
        comment: str(review.comment),
        reviewedOn: str(review.reviewedOn),
        updatedOn: str(review.updatedOn),
        reply: str(review.reply),
        repliedOn: str(review.repliedOn),
        moderation: "",
        moderationReason: str(review.moderationReason),
        draftReply: "",
        draftKind: "",
        draftBy: "",
        draftAt: "",
        approval: "",
        approvalReason: "",
      }),
    ),
    organization: {
      name: str(settings.name) || "Academy",
      tagline: str(settings.tagline),
      address: str(settings.address),
      phone: str(settings.phone),
      email: str(settings.email),
      website: str(settings.website),
      logo: str(settings.logoKey),
    } satisfies Organization,
  };
}

export function mapPlans(plans: Row[]): CatalogPlan[] {
  return plans.map((plan) => ({
    id: str(plan.code) || str(plan.id),
    name: str(plan.name),
    summary: str(plan.summary),
    modules: Array.isArray(plan.modules) ? (plan.modules as CatalogPlan["modules"]) : [],
    staffSeats: num(plan.staffSeats),
    storageGb: num(plan.storageGb),
    csvExport: Boolean(plan.csvExport),
    priceInr: num(plan.priceInr),
    priceAnnualInr: num(plan.priceAnnualInr),
    named: Boolean(plan.named),
  }));
}

export function mapTenants(tenants: Row[]): TenantAccount[] {
  return tenants.map((tenant) => ({
    id: str(tenant.code) || str(tenant.id),
    name: str(tenant.name),
    slug: str(tenant.slug),
    kind: "live",
    planId: str((tenant.plan as Row | undefined)?.code) || str(tenant.planId),
    status: subscriptionStatus(str(tenant.status)),
    startedOn: str(tenant.startedOn),
    trialEnds: str(tenant.trialEnds),
    graceUntil: str(tenant.graceUntil),
    storageMb: num(tenant.storageUsedMb),
    seatsUsed: num(tenant.seatsUsed),
    adminName: str(tenant.adminName),
    adminEmail: str(tenant.adminEmail),
    logins: Array.isArray(tenant.logins) ? (tenant.logins as TenantAccount["logins"]) : [],
    audit: [],
  }));
}

export function mapOperators(operators: Row[]): PlatformOperator[] {
  return operators.map((operator) => ({
    id: str(operator.code) || str(operator.id),
    name: str(operator.name),
    email: str(operator.email),
    active: Boolean(operator.active),
    password: "",
  }));
}

export function mapAudit(event: Row): AuditEvent {
  const detail = str(event.detail);
  return {
    id: str(event.id),
    at: typeof event.at === "string" ? event.at : new Date(String(event.at ?? "")).toISOString(),
    actor: str(event.actorName) || str(event.actor),
    module: str(event.module),
    action: str(event.action),
    detail,
    enquiryCode: enquiryCodeFrom(event, detail),
  };
}

function enquiryCodeFrom(event: Row, detail: string) {
  const after = event.after && typeof event.after === "object" ? (event.after as Row) : null;
  const before = event.before && typeof event.before === "object" ? (event.before as Row) : null;
  const fromJson = str(after?.enquiryCode) || str(before?.enquiryCode);
  if (fromJson) return fromJson;
  const match = detail.match(/ENQ-\d+/);
  return match?.[0] ?? "";
}

function mapLedger(entry: Row, staffById: Map<string, Row>): LedgerEntry {
  const kind = str(entry.kind);
  const ledgerKind: LedgerEntry["kind"] =
    kind === "charge" || kind === "discount" || kind === "adjustment" || kind === "refund" ? kind : "payment";
  return {
    id: str(entry.code) || str(entry.id),
    kind: ledgerKind,
    amount: num(entry.amount),
    date: str(entry.date),
    mode: MODE_TO_UI[str(entry.mode)] ?? "Cash",
    receivedBy: str(staffById.get(str(entry.receivedByStaffId))?.name),
    note: str(entry.note),
    reference: str(entry.reference),
  };
}

function feePlanTypeFromApi(value: string): Admission["feePlanType"] {
  if (value === "oneTime" || value === "flexible") return value;
  return "fixedInstalments";
}

function mapGoogle(connection: Row | null, settings: Row): GoogleConnection {
  const status = str(connection?.status);
  return {
    status: status === "connected" ? "connected" : status === "needsReconnection" ? "needs-reconnection" : "disconnected",
    accountEmail: str(connection?.accountEmail),
    connectedOn: str(connection?.connectedOn),
    connectedBy: "",
    lastSyncedAt: str(connection?.lastSyncedAt),
    requireReplyApproval: Boolean(settings.requireReplyApproval ?? true),
  };
}

function subscriptionStatus(value: string): SubscriptionStatus {
  if (value === "pastDue") return "past-due";
  if (value === "trial" || value === "active" || value === "suspended" || value === "cancelled") return value;
  return "trial";
}

function admissionStatus(value: string): AdmissionStatus {
  if (value === "completed") return "Completed";
  if (value === "discontinued") return "Discontinued";
  return "Active";
}

function attendanceMark(value: string): AttendanceMark {
  if (value === "absent") return "Absent";
  if (value === "late") return "Late";
  return "Present";
}

function mockRank(value: string): MockRank {
  if (value === "p1") return "P1";
  if (value === "p2") return "P2";
  if (value === "p3") return "P3";
  if (value === "p4") return "P4";
  return "Unranked";
}

function placementStatus(value: string): PlacementStatus {
  if (value === "inProcess") return "In process";
  if (value === "offered") return "Offered";
  if (value === "joinedCompany") return "Joined company";
  if (value === "onHold") return "On hold";
  return "Eligible";
}

function consultancyStatus(value: string): ConsultancyStatus {
  if (value === "screening") return "Screening";
  if (value === "interview") return "Interview";
  if (value === "offered") return "Offered";
  if (value === "placed") return "Placed";
  if (value === "dropped") return "Dropped";
  return "Sourced";
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? (value as Row[]) : [];
}

function index(items: Row[]) {
  return new Map(items.map((item) => [str(item.id), item]));
}

function str(value: unknown) {
  return value == null ? "" : String(value);
}

function num(value: unknown) {
  return Number(value ?? 0);
}

export const PLACEMENT_TO_API: Record<PlacementStatus, string> = {
  Eligible: "eligible",
  "In process": "inProcess",
  Offered: "offered",
  "Joined company": "joinedCompany",
  "On hold": "onHold",
};

export const RANK_TO_API: Record<MockRank, string> = {
  P1: "p1",
  P2: "p2",
  P3: "p3",
  P4: "p4",
  Unranked: "unranked",
};

export const CONSULTANCY_TO_API: Record<ConsultancyStatus, string> = {
  Sourced: "sourced",
  Screening: "screening",
  Interview: "interview",
  Offered: "offered",
  Placed: "placed",
  Dropped: "dropped",
};

export const ADMISSION_TO_API: Record<AdmissionStatus, string> = {
  Active: "active",
  Completed: "completed",
  Discontinued: "discontinued",
};

export const ATTENDANCE_TO_API: Record<AttendanceMark, string> = {
  Present: "present",
  Absent: "absent",
  Late: "late",
};

export const KIND_TO_API: Record<StaffKind, string> = {
  Teaching: "teaching",
  "Non-teaching": "nonTeaching",
};
