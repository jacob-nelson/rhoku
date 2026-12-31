import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import type { AuthUser } from '../auth/auth-user.js';
import { hashPassword } from '../auth/passwords.js';
import { nextCode } from '../database/codes.js';
import { DatabaseService } from '../database/database.service.js';
import { money } from '../database/money.js';
import type { Transaction } from '../prisma/db.js';
import { enquiryChanges, enquirySnapshot, enquiryStatusLabel } from './enquiry-log.js';
import {
  ensureAdmissionLedger,
  inferFeePlanType,
  newFeeStatementToken,
  parseFeeCollectionRules,
  summarizeFeeLedger,
  validatePayment,
} from './fee-ledger.js';
import {
  type LeadTemperature,
  nextFollowUpFromTemperature,
  parseLeadTemperatureSettings,
} from './lead-temperature.js';
import { idOrCode, idOrKey } from './lookup.js';
import type {
  AdmissionWriteDto,
  AssessmentWriteDto,
  AttendanceWriteDto,
  BatchWriteDto,
  ConsultancyWriteDto,
  CourseWriteDto,
  EnquiryTemperatureDto,
  EnquiryWriteDto,
  ExpenseWriteDto,
  FeeCollectionRulesDto,
  LeadTemperatureSettingsDto,
  OrganizationWriteDto,
  PaymentWriteDto,
  PlacementWriteDto,
  RolePermissionDto,
  StaffWriteDto,
} from './academy.schemas.js';

@Injectable()
export class AcademyService {
  constructor(private readonly database: DatabaseService) {}

  workspace(user: AuthUser) {
    return this.tenant(user, async (tx, tenantId) => {
      const [
        settings,
        branches,
        roles,
        permissions,
        staff,
        students,
        courses,
        batches,
        enquiries,
        admissions,
        instalments,
        ledger,
        receipts,
        expenses,
        placements,
        consultancy,
        attendance,
        assessments,
        results,
        audit,
        enquiryLogs,
        syllabus,
        feePlans,
        feePlanParts,
        batchStaff,
        admissionBatches,
        classSessions,
        staffAttendance,
        salaryRevisions,
        salaryTransfers,
        expenseBills,
        googleConnection,
        googleLocations,
        googleReviews,
        enquiryTemperatureHistory,
      ] = await Promise.all([
        tx.orm.public.TenantSettings.where({ tenantId }).first(),
        tx.orm.public.Branch.where({ tenantId }).all(),
        tx.orm.public.Role.where({ tenantId }).all(),
        tx.orm.public.RolePermission.where({ tenantId }).all(),
        tx.orm.public.Staff.where({ tenantId }).select(
          'id',
          'code',
          'name',
          'email',
          'kind',
          'roleId',
          'active',
          'contact',
          'photoKey',
          'gender',
          'bloodGroup',
          'qualifications',
          'joinedOn',
          'relievedOn',
          'address',
          'accountName',
          'bankName',
          'accountNumber',
          'ifsc',
        ).all(),
        tx.orm.public.Student.where({ tenantId }).all(),
        tx.orm.public.Course.where({ tenantId }).all(),
        tx.orm.public.Batch.where({ tenantId }).all(),
        tx.orm.public.Enquiry.where({ tenantId }).all(),
        tx.orm.public.Admission.where({ tenantId }).all(),
        tx.orm.public.FeeInstalment.where({ tenantId }).all(),
        tx.orm.public.LedgerEntry.where({ tenantId }).all(),
        tx.orm.public.Receipt.where({ tenantId }).all(),
        tx.orm.public.Expense.where({ tenantId }).all(),
        tx.orm.public.InternalPlacement.where({ tenantId }).all(),
        tx.orm.public.ConsultancyCandidate.where({ tenantId }).all(),
        tx.orm.public.Attendance.where({ tenantId }).all(),
        tx.orm.public.Assessment.where({ tenantId }).all(),
        tx.orm.public.AssessmentResult.where({ tenantId }).all(),
        tx.orm.public.TenantAuditEvent.where({ tenantId }).orderBy((event) => event.at.desc()).limit(200).all(),
        tx.orm.public.TenantAuditEvent.where({ tenantId, module: 'enquiries' }).orderBy((event) => event.at.desc()).all(),
        tx.orm.public.SyllabusTopic.where({ tenantId }).all(),
        tx.orm.public.FeePlan.where({ tenantId }).all(),
        tx.orm.public.FeePlanPart.where({ tenantId }).all(),
        tx.orm.public.BatchStaff.where({ tenantId }).all(),
        tx.orm.public.AdmissionBatch.where({ tenantId }).all(),
        tx.orm.public.ClassSession.where({ tenantId }).all(),
        tx.orm.public.StaffAttendance.where({ tenantId }).all(),
        tx.orm.public.SalaryRevision.where({ tenantId }).all(),
        tx.orm.public.SalaryTransfer.where({ tenantId }).all(),
        tx.orm.public.ExpenseBill.where({ tenantId }).all(),
        tx.orm.public.GoogleConnection.where({ tenantId }).first(),
        tx.orm.public.GoogleLocation.where({ tenantId }).all(),
        tx.orm.public.GoogleReview.where({ tenantId }).all(),
        tx.orm.public.EnquiryTemperatureHistory.where({ tenantId })
          .orderBy((row) => row.changedAt.desc())
          .all(),
      ]);

      return {
        settings,
        branches,
        roles,
        permissions,
        staff,
        students,
        courses,
        batches,
        enquiries,
        admissions,
        instalments,
        ledger,
        receipts,
        expenses,
        placements,
        consultancy,
        attendance,
        assessments,
        results,
        audit,
        enquiryLogs,
        syllabus,
        feePlans,
        feePlanParts,
        batchStaff,
        admissionBatches,
        classSessions,
        staffAttendance,
        salaryRevisions,
        salaryTransfers,
        expenseBills,
        googleConnection,
        googleLocations,
        googleReviews,
        enquiryTemperatureHistory,
      };
    });
  }

  listEnquiries(user: AuthUser) {
    return this.tenant(user, (tx, tenantId) => tx.orm.public.Enquiry.where({ tenantId }).all());
  }

  createEnquiry(user: AuthUser, body: EnquiryWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const branch = await tx.orm.public.Branch.where(idOrCode(tenantId, body.branchId)).first();
      if (!branch) throw new NotFoundException('Branch not found');
      const course = body.courseId
        ? await tx.orm.public.Course.where(idOrCode(tenantId, body.courseId)).first()
        : null;
      const counsellor = body.counsellorId
        ? await tx.orm.public.Staff.where(idOrCode(tenantId, body.counsellorId)).first()
        : null;
      const studentCode = await nextCode(tx, tenantId, 'student');
      const student = await tx.orm.public.Student.create({
        tenantId,
        code: studentCode,
        name: body.name,
        phone: body.phone,
        email: body.email ?? '',
      });
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).first();
      const leadSettings = parseLeadTemperatureSettings(settings?.leadTemperatureSettings);
      const now = new Date();
      const initialTemperature = body.temperature ?? null;
      const nextFollowUpAt =
        initialTemperature != null
          ? nextFollowUpFromTemperature(initialTemperature, leadSettings, body.enquiryDate)
          : body.followUpDate ?? null;

      const enquiry = await tx.orm.public.Enquiry.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'enquiry'),
        studentId: student.id,
        branchId: branch.id,
        counsellorId: counsellor?.id ?? null,
        courseId: course?.id ?? null,
        groupAdded: body.groupAdded ?? false,
        enquiryDate: body.enquiryDate,
        source: body.source,
        status: body.status ?? 'new',
        remarks: body.remarks ?? '',
        followUpDate: body.followUpDate ?? nextFollowUpAt,
        nextFollowUpAt,
        nextActionDate: body.nextActionDate ?? null,
        nextAction: body.nextAction ?? '',
        temperature: initialTemperature,
        temperatureUpdatedAt: initialTemperature ? now : null,
        temperatureNote: body.temperatureNote ?? '',
        lastActivityAt: now,
      });
      if (initialTemperature) {
        await tx.orm.public.EnquiryTemperatureHistory.create({
          tenantId,
          enquiryId: enquiry.id,
          temperature: initialTemperature,
          note: body.temperatureNote ?? '',
          actorStaffId: user.staffId ?? null,
          actorName: user.name,
        });
      }
      await this.audit(tx, user, 'enquiries', 'create', `Created enquiry ${enquiry.code}`);
      return enquiry;
    });
  }

  updateEnquiry(user: AuthUser, id: string, body: Partial<EnquiryWriteDto>) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.Enquiry.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Enquiry not found');
      const student = await tx.orm.public.Student.where({ tenantId, id: current.studentId }).first();
      const currentCourse = current.courseId
        ? await tx.orm.public.Course.where({ tenantId, id: current.courseId }).first()
        : null;
      const course = body.courseId
        ? await tx.orm.public.Course.where(idOrCode(tenantId, body.courseId)).first()
        : null;
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).first();
      const leadSettings = parseLeadTemperatureSettings(settings?.leadTemperatureSettings);
      const before = enquirySnapshot({
        code: current.code,
        name: student?.name,
        phone: student?.phone,
        email: student?.email,
        course: currentCourse?.name,
        enquiryDate: current.enquiryDate,
        source: current.source,
        status: current.status,
        remarks: current.remarks,
        followUpDate: current.followUpDate,
        nextFollowUpAt: current.nextFollowUpAt,
        nextActionDate: current.nextActionDate,
        nextAction: current.nextAction,
        groupAdded: current.groupAdded,
        temperature: current.temperature,
        temperatureNote: current.temperatureNote,
      });
      const now = new Date();
      const todayIso = now.toISOString().slice(0, 10);
      const nextFollowUpAt = body.temperature
        ? nextFollowUpFromTemperature(body.temperature, leadSettings, todayIso)
        : body.followUpDate !== undefined
          ? body.followUpDate || null
          : undefined;
      const followUpDate =
        body.followUpDate !== undefined
          ? body.followUpDate || null
          : nextFollowUpAt !== undefined
            ? nextFollowUpAt
            : undefined;
      const temperaturePatch = await temperaturePatchForEnquiry(tx, tenantId, user, current, body);
      const enquiry = await tx.orm.public.Enquiry.where({ tenantId, id: current.id }).updateFirst({
        branchId: body.branchId,
        courseId: body.courseId ? course?.id : undefined,
        counsellorId: body.counsellorId,
        source: body.source,
        status: body.status,
        remarks: body.remarks,
        followUpDate,
        nextFollowUpAt,
        nextActionDate: body.nextActionDate,
        nextAction: body.nextAction,
        groupAdded: body.groupAdded,
        lastActivityAt: now,
        ...temperaturePatch,
      });
      if (!enquiry) throw new NotFoundException('Enquiry not found');
      if (body.name || body.phone || body.email) {
        await tx.orm.public.Student.where({ tenantId, id: enquiry.studentId }).updateFirst({
          name: body.name,
          phone: body.phone,
          email: body.email,
        });
      }
      const updatedStudent = await tx.orm.public.Student.where({ tenantId, id: enquiry.studentId }).first();
      const updatedCourse = enquiry.courseId
        ? await tx.orm.public.Course.where({ tenantId, id: enquiry.courseId }).first()
        : null;
      const after = enquirySnapshot({
        code: enquiry.code,
        name: updatedStudent?.name,
        phone: updatedStudent?.phone,
        email: updatedStudent?.email,
        course: updatedCourse?.name,
        enquiryDate: enquiry.enquiryDate,
        source: enquiry.source,
        status: enquiry.status,
        remarks: enquiry.remarks,
        followUpDate: enquiry.followUpDate,
        nextFollowUpAt: enquiry.nextFollowUpAt,
        nextActionDate: enquiry.nextActionDate,
        nextAction: enquiry.nextAction,
        groupAdded: enquiry.groupAdded,
        temperature: enquiry.temperature,
        temperatureNote: enquiry.temperatureNote,
      });
      const changes = enquiryChanges(before, after);
      if (changes.length === 0) {
        await this.audit(tx, user, 'enquiries', 'update', `Updated enquiry ${enquiry.code}`);
      } else {
        for (const change of changes) {
          await this.audit(tx, user, 'enquiries', change.action, `${enquiry.code}: ${change.detail}`);
        }
      }
      return enquiry;
    });
  }

  createAdmission(user: AuthUser, body: AdmissionWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const enquiry = await tx.orm.public.Enquiry.where(idOrCode(tenantId, body.enquiryId)).first();
      if (!enquiry) throw new NotFoundException('Enquiry not found');
      const existing = await tx.orm.public.Admission.where({ tenantId, enquiryId: enquiry.id }).first();
      if (existing) throw new ConflictException('This enquiry is already admitted');

      const course = await tx.orm.public.Course.where(idOrCode(tenantId, body.courseId)).first();
      const branch = await tx.orm.public.Branch.where(idOrCode(tenantId, body.branchId)).first();
      if (!course) throw new NotFoundException('Course not found');
      if (!branch) throw new NotFoundException('Branch not found');
      const feePlanType = inferFeePlanType(body.instalments.length, body.feePlanType);
      const admission = await tx.orm.public.Admission.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'admission'),
        studentId: enquiry.studentId,
        enquiryId: enquiry.id,
        courseId: course.id,
        branchId: branch.id,
        status: 'active',
        joinedOn: body.joinedOn,
        source: enquiry.source,
        agreedFee: money(body.agreedFee),
        discountAmount: money(body.discountAmount ?? 0),
        feePlanName: body.feePlanName ?? '',
        feePlanType,
        clearByDate: body.clearByDate ?? null,
        feeStatementToken: newFeeStatementToken(),
      });

      for (const [index, part] of body.instalments.entries()) {
        await tx.orm.public.FeeInstalment.create({
          tenantId,
          admissionId: admission.id,
          label: part.label,
          percent: money(part.percent),
          amount: money(part.amount),
          dueOn: part.dueOn,
          position: index + 1,
        });
      }

      for (const batchKey of body.batchIds ?? []) {
        const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchKey)).first();
        if (!batch) throw new NotFoundException('Batch not found');
        await tx.orm.public.AdmissionBatch.create({ tenantId, admissionId: admission.id, batchId: batch.id });
      }

      if (course.opensPlacement) {
        await tx.orm.public.InternalPlacement.create({
          tenantId,
          code: await nextCode(tx, tenantId, 'placement'),
          admissionId: admission.id,
          mockRank: 'unranked',
          status: 'eligible',
          updatedOn: body.joinedOn,
          notes: 'Opened automatically because this student joined a placement-track course.',
        });
      }

      await tx.orm.public.Enquiry.where({ tenantId, id: enquiry.id }).updateFirst({ status: 'joined' });
      if (enquiry.status !== 'joined') {
        await this.audit(
          tx,
          user,
          'enquiries',
          'status',
          `${enquiry.code}: Status changed from ${enquiryStatusLabel(enquiry.status)} to Joined`,
        );
      }
      await ensureAdmissionLedger(tx, tenantId, admission);
      await this.audit(tx, user, 'admissions', 'create', `Admitted ${admission.code}`);
      return admission;
    });
  }

  recordPayment(user: AuthUser, admissionId: string, body: PaymentWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, admissionId)).first();
      if (!admission) throw new NotFoundException('Admission not found');
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).first();
      const rules = parseFeeCollectionRules(settings?.feeRules);
      await ensureAdmissionLedger(tx, tenantId, admission);
      const ledger = await tx.orm.public.LedgerEntry.where({ tenantId, admissionId: admission.id }).all();
      const summary = summarizeFeeLedger(ledger, {
        agreedFee: Number(admission.agreedFee),
        discountAmount: Number(admission.discountAmount),
      });
      const kind = body.kind ?? 'payment';
      const paymentError = validatePayment({
        amount: body.amount,
        balance: summary.balance,
        paidSoFar: summary.paid,
        rules,
        isFirstPayment: summary.payments === 0,
        kind,
      });
      if (paymentError) throw new BadRequestException(paymentError);

      const entry = await tx.orm.public.LedgerEntry.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'ledger'),
        branchId: admission.branchId,
        admissionId: admission.id,
        instalmentId: body.instalmentId ?? null,
        kind,
        amount: money(body.amount),
        date: body.date,
        mode: body.mode,
        receivedByStaffId: user.staffId ?? null,
        note: body.note ?? '',
        reference: body.reference ?? '',
      });
      const after = summarizeFeeLedger([...ledger, entry], {
        agreedFee: Number(admission.agreedFee),
        discountAmount: Number(admission.discountAmount),
      });
      const receipt =
        kind === 'payment'
          ? await tx.orm.public.Receipt.create({
              tenantId,
              ledgerEntryId: entry.id,
              gstin: settings?.gstin ?? '',
              financialYear: financialYear(body.date),
              number: await nextCode(tx, tenantId, 'receipt'),
              documentType: settings?.receiptDocumentType ?? 'receiptVoucher',
              status: 'issued',
              issuedOn: body.date,
            })
          : null;
      await this.audit(
        tx,
        user,
        'admissions',
        kind,
        `Recorded ${kind} ${entry.code}. Balance ${after.balance}`,
      );
      return { entry, receipt, balance: after.balance, paid: after.paid };
    });
  }

  publicFeeStatement(slug: string, token: string) {
    return this.database.client.transaction(async (tx) => {
      const tenant = await tx.orm.public.Tenant.where({ slug }).first();
      if (!tenant) throw new NotFoundException('Academy not found');
      await tx.query(
        tx.raw.sql`SELECT set_config('app.tenant_id', ${tenant.id}, true) AS tenant_id`
          .returnsRow({ tenant_id: 'pg/text@1' })
          .build(),
      );
      const admission = await tx.orm.public.Admission.where({ tenantId: tenant.id, feeStatementToken: token }).first();
      if (!admission) throw new NotFoundException('Fee statement not found');
      const student = await tx.orm.public.Student.where({ tenantId: tenant.id, id: admission.studentId }).first();
      const course = await tx.orm.public.Course.where({ tenantId: tenant.id, id: admission.courseId }).first();
      await ensureAdmissionLedger(tx, tenant.id, admission);
      const ledger = await tx.orm.public.LedgerEntry.where({ tenantId: tenant.id, admissionId: admission.id }).all();
      const summary = summarizeFeeLedger(ledger, {
        agreedFee: Number(admission.agreedFee),
        discountAmount: Number(admission.discountAmount),
      });
      return {
        academy: tenant.name,
        studentName: student?.name ?? '',
        courseName: course?.name ?? '',
        admissionCode: admission.code,
        feePlanType: admission.feePlanType,
        ...summary,
        history: ledger
          .filter((row) => row.kind === 'payment' || row.kind === 'refund')
          .map((row) => ({
            id: row.code,
            kind: row.kind,
            amount: Number(row.amount),
            date: row.date,
            mode: row.mode,
            reference: row.reference,
          })),
      };
    });
  }

  updateFeeCollectionRules(user: AuthUser, body: FeeCollectionRulesDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).updateFirst({ feeRules: body });
      if (!settings) throw new NotFoundException('Organization settings not found');
      await this.audit(tx, user, 'organization', 'fee-rules', 'Updated fee collection rules');
      return settings;
    });
  }

  cancelReceipt(user: AuthUser, id: string, reason: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const receipt = await tx.orm.public.Receipt.where({ tenantId, id }).updateFirst({
        status: 'cancelled',
        cancelledOn: today(),
        cancelReason: reason,
      });
      if (!receipt) throw new NotFoundException('Receipt not found');
      await this.audit(tx, user, 'admissions', 'cancel', `Cancelled receipt ${receipt.number}`);
      return receipt;
    });
  }

  createExpense(user: AuthUser, body: ExpenseWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      if (!user.staffId) throw new NotFoundException('Staff record required');
      const branch = await tx.orm.public.Branch.where(idOrCode(tenantId, body.branchId)).first();
      if (!branch) throw new NotFoundException('Branch not found');
      const expense = await tx.orm.public.Expense.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'expense'),
        branchId: branch.id,
        date: body.date,
        purpose: body.purpose,
        amount: money(body.amount),
        debitedById: user.staffId,
        invoiceNumber: body.invoiceNumber ?? '',
        notes: body.notes ?? '',
      });
      await this.audit(tx, user, 'expenses', 'create', `Recorded expense ${expense.code}`);
      return expense;
    });
  }

  createPlacement(user: AuthUser, body: PlacementWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, body.admissionId)).first();
      if (!admission) throw new NotFoundException('Admission not found');
      const placement = await tx.orm.public.InternalPlacement.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'placement'),
        admissionId: admission.id,
        mockRank: body.mockRank,
        company: body.company ?? '',
        salary: body.salary ?? '',
        status: body.status,
        updatedOn: body.updatedOn,
        notes: body.notes ?? '',
      });
      await this.audit(tx, user, 'placements', 'create', `Recorded placement ${placement.code}`);
      return placement;
    });
  }

  createConsultancy(user: AuthUser, body: ConsultancyWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const branch = await tx.orm.public.Branch.where(idOrCode(tenantId, body.branchId)).first();
      if (!branch) throw new NotFoundException('Branch not found');
      const candidate = await tx.orm.public.ConsultancyCandidate.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'consultancy'),
        branchId: branch.id,
        name: body.name,
        contact: body.contact,
        email: body.email ?? '',
        progress: body.progress,
        company: body.company ?? '',
        salary: body.salary ?? '',
        agreedFee: money(body.agreedFee),
        addedOn: body.addedOn,
        notes: body.notes ?? '',
      });
      await this.audit(tx, user, 'consultancy', 'create', `Added candidate ${candidate.code}`);
      return candidate;
    });
  }

  createCourse(user: AuthUser, body: CourseWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const course = await tx.orm.public.Course.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'course'),
        name: body.name,
        durationWeeks: body.durationWeeks,
        fee: money(body.fee),
        summary: body.summary ?? '',
        opensPlacement: body.opensPlacement ?? false,
      });
      await this.audit(tx, user, 'courses', 'create', `Created course ${course.code}`);
      return course;
    });
  }

  createBatch(user: AuthUser, body: BatchWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const course = await tx.orm.public.Course.where(idOrCode(tenantId, body.courseId)).first();
      const branch = await tx.orm.public.Branch.where(idOrCode(tenantId, body.branchId)).first();
      if (!course) throw new NotFoundException('Course not found');
      if (!branch) throw new NotFoundException('Branch not found');
      const batch = await tx.orm.public.Batch.create({
        tenantId,
        courseId: course.id,
        branchId: branch.id,
        code: await nextCode(tx, tenantId, 'batch'),
        name: body.name,
        startsOn: body.startsOn,
        endsOn: body.endsOn,
        capacity: body.capacity ?? null,
      });
      await this.audit(tx, user, 'courses', 'create', `Created batch ${batch.code}`);
      return batch;
    });
  }

  createStaff(user: AuthUser, body: StaffWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      if (!body.password) throw new ConflictException('Password is required');
      const email = body.email.trim().toLowerCase();
      if (await tx.orm.public.Staff.where({ tenantId, email }).first()) {
        throw new ConflictException('This email is already used by another staff member');
      }
      const role = await tx.orm.public.Role.where(idOrKey(tenantId, body.roleId)).first();
      if (!role) throw new NotFoundException('Role not found');
      const staff = await tx.orm.public.Staff.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'staff'),
        name: body.name,
        email,
        passwordHash: await hashPassword(body.password),
        kind: body.kind,
        roleId: role.id,
        contact: body.contact ?? '',
        photoKey: body.photo ?? '',
        gender: body.gender ?? '',
        bloodGroup: body.bloodGroup ?? '',
        address: body.address ?? '',
        qualifications: body.qualifications ?? [],
        joinedOn: body.joinedOn ?? null,
        relievedOn: body.relievedOn ?? null,
        active: body.active ?? true,
      });
      await this.audit(tx, user, 'staff', 'create', `Added staff ${staff.code}`);
      const { passwordHash: _, ...safe } = staff;
      return safe;
    });
  }

  updateStaff(user: AuthUser, id: string, body: Partial<StaffWriteDto>) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.Staff.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Staff not found');
      const email = body.email?.trim().toLowerCase();
      if (email && email !== current.email) {
        const taken = await tx.orm.public.Staff.where({ tenantId, email }).first();
        if (taken) throw new ConflictException('This email is already used by another staff member');
      }
      const role = body.roleId ? await tx.orm.public.Role.where(idOrKey(tenantId, body.roleId)).first() : null;
      if (body.roleId && !role) throw new NotFoundException('Role not found');
      const staff = await tx.orm.public.Staff.where({ tenantId, id: current.id }).updateFirst({
        name: body.name,
        email,
        kind: body.kind,
        roleId: role?.id,
        contact: body.contact,
        photoKey: body.photo,
        gender: body.gender,
        bloodGroup: body.bloodGroup,
        address: body.address,
        qualifications: body.qualifications,
        joinedOn: body.joinedOn,
        relievedOn: body.relievedOn,
        active: body.active,
        passwordHash: body.password ? await hashPassword(body.password) : undefined,
      });
      if (!staff) throw new NotFoundException('Staff not found');
      await this.audit(tx, user, 'staff', 'update', `Updated staff ${staff.code}`);
      const { passwordHash: _, ...safe } = staff;
      return safe;
    });
  }

  updateRolePermissions(user: AuthUser, roleId: string, body: RolePermissionDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const role = await tx.orm.public.Role.where(idOrKey(tenantId, roleId)).first();
      if (!role) throw new NotFoundException('Role not found');
      for (const [module, level] of Object.entries(body.permissions)) {
        await tx.orm.public.RolePermission.where({ tenantId, roleId: role.id, module }).updateFirst({ level });
      }
      await this.audit(tx, user, 'staff', 'permissions', `Updated permissions for ${role.key}`);
      return tx.orm.public.RolePermission.where({ tenantId, roleId: role.id }).all();
    });
  }

  setEnquiryTemperature(user: AuthUser, id: string, body: EnquiryTemperatureDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.Enquiry.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Enquiry not found');
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).first();
      const leadSettings = parseLeadTemperatureSettings(settings?.leadTemperatureSettings);
      const now = new Date();
      const patch = await temperaturePatchForEnquiry(tx, tenantId, user, current, {
        temperature: body.temperature,
        temperatureNote: body.note,
      });
      const nextFollowUpAt = nextFollowUpFromTemperature(body.temperature, leadSettings);
      const enquiry = await tx.orm.public.Enquiry.where({ tenantId, id: current.id }).updateFirst({
        ...patch,
        nextFollowUpAt,
        followUpDate: nextFollowUpAt,
        lastActivityAt: now,
      });
      if (!enquiry) throw new NotFoundException('Enquiry not found');
      await this.audit(
        tx,
        user,
        'enquiries',
        'temperature',
        `${enquiry.code}: Temperature set to ${body.temperature}`,
      );
      return enquiry;
    });
  }

  updateLeadTemperatureSettings(user: AuthUser, body: LeadTemperatureSettingsDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).updateFirst({
        leadTemperatureSettings: body,
      });
      if (!settings) throw new NotFoundException('Organization settings not found');
      await this.audit(tx, user, 'enquiries', 'settings', 'Updated lead temperature settings');
      return settings;
    });
  }

  updateOrganization(user: AuthUser, body: OrganizationWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const settings = await tx.orm.public.TenantSettings.where({ tenantId }).updateFirst(body);
      if (!settings) throw new NotFoundException('Organization settings not found');
      await this.audit(tx, user, 'organization', 'update', 'Updated organization settings');
      return settings;
    });
  }

  markAttendance(user: AuthUser, body: AttendanceWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, body.admissionId)).first();
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, body.batchId)).first();
      if (!admission) throw new NotFoundException('Admission not found');
      if (!batch) throw new NotFoundException('Batch not found');
      const existing = await tx.orm.public.Attendance.where({
        tenantId,
        admissionId: admission.id,
        batchId: batch.id,
        date: body.date,
      }).first();
      const row = existing
        ? await tx.orm.public.Attendance.where({ tenantId, id: existing.id }).updateFirst({
            status: body.status,
            note: body.note ?? '',
          })
        : await tx.orm.public.Attendance.create({
            tenantId,
            admissionId: admission.id,
            batchId: batch.id,
            date: body.date,
            status: body.status,
            note: body.note ?? '',
          });
      await this.audit(tx, user, 'admissions', 'attendance', `Marked attendance on ${body.date}`);
      return row;
    });
  }

  createAssessment(user: AuthUser, body: AssessmentWriteDto) {
    return this.tenant(user, async (tx, tenantId) => {
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, body.batchId)).first();
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, body.staffId)).first();
      if (!batch) throw new NotFoundException('Batch not found');
      if (!staff) throw new NotFoundException('Staff not found');
      const assessment = await tx.orm.public.Assessment.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'assessment'),
        batchId: batch.id,
        title: body.title,
        conductedOn: body.conductedOn,
        staffId: staff.id,
        maxMarks: body.maxMarks,
        status: 'scheduled',
        remarks: body.remarks ?? '',
      });
      await this.audit(tx, user, 'courses', 'assessment', `Scheduled ${assessment.code}`);
      return assessment;
    });
  }

  listAudit(user: AuthUser) {
    return this.tenant(user, (tx, tenantId) =>
      tx.orm.public.TenantAuditEvent.where({ tenantId }).orderBy((event) => event.at.desc()).limit(200).all(),
    );
  }

  private tenant<T>(user: AuthUser, fn: (tx: Transaction, tenantId: string) => PromiseLike<T>) {
    if (!user.tenantId) throw new NotFoundException('Academy session required');
    return this.database.withTenant(user.tenantId, (tx) => fn(tx, user.tenantId!));
  }

  private audit(tx: Transaction, user: AuthUser, module: string, action: string, detail: string) {
    return tx.orm.public.TenantAuditEvent.create({
      tenantId: user.tenantId!,
      actorId: user.staffId ?? user.operatorId ?? null,
      actorName: user.name,
      supportSession: user.kind === 'support',
      module,
      action,
      detail,
    });
  }
}

async function temperaturePatchForEnquiry(
  tx: Transaction,
  tenantId: string,
  user: AuthUser,
  current: { id: string; temperature: LeadTemperature | null; temperatureNote?: string },
  body: { temperature?: LeadTemperature; temperatureNote?: string },
) {
  if (!body.temperature || body.temperature === current.temperature) {
    if (body.temperatureNote !== undefined && body.temperature) {
      return { temperatureNote: body.temperatureNote };
    }
    return {};
  }
  const now = new Date();
  await tx.orm.public.EnquiryTemperatureHistory.create({
    tenantId,
    enquiryId: current.id,
    temperature: body.temperature,
    note: body.temperatureNote ?? '',
    actorStaffId: user.staffId ?? null,
    actorName: user.name,
  });
  return {
    temperature: body.temperature,
    temperatureUpdatedAt: now,
    temperatureNote: body.temperatureNote ?? current.temperatureNote ?? '',
  };
}

function financialYear(date: string) {
  const [year, month] = date.split('-').map(Number);
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}
