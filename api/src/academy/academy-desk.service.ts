import { Injectable, NotFoundException } from '@nestjs/common';

import type { AuthUser } from '../auth/auth-user.js';
import { hashPassword } from '../auth/passwords.js';
import { nextCode } from '../database/codes.js';
import { DatabaseService } from '../database/database.service.js';
import { money } from '../database/money.js';
import type { Transaction } from '../prisma/db.js';
import { idOrCode } from './lookup.js';

@Injectable()
export class AcademyDeskService {
  constructor(private readonly database: DatabaseService) {}

  updatePlacement(user: AuthUser, id: string, body: Record<string, unknown>) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.InternalPlacement.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Placement not found');
      const placement = await tx.orm.public.InternalPlacement.where({ tenantId, id: current.id }).updateFirst({
        mockRank: body.mockRank as never,
        company: body.company as string | undefined,
        salary: body.salary as string | undefined,
        status: body.status as never,
        updatedOn: body.updatedOn as string | undefined,
        notes: body.notes as string | undefined,
      });
      await this.audit(tx, user, 'placements', 'update', `Updated placement ${current.code}`);
      return placement;
    });
  }

  updateConsultancy(user: AuthUser, id: string, body: Record<string, unknown>) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.ConsultancyCandidate.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Candidate not found');
      const candidate = await tx.orm.public.ConsultancyCandidate.where({ tenantId, id: current.id }).updateFirst({
        name: body.name as string | undefined,
        contact: body.contact as string | undefined,
        email: body.email as string | undefined,
        progress: body.progress as never,
        company: body.company as string | undefined,
        salary: body.salary as string | undefined,
        agreedFee: body.agreedFee === undefined ? undefined : money(body.agreedFee as number),
        notes: body.notes as string | undefined,
      });
      await this.audit(tx, user, 'consultancy', 'update', `Updated candidate ${current.code}`);
      return candidate;
    });
  }

  recordConsultancyPayment(user: AuthUser, id: string, body: { amount: number; date: string; mode: string; kind?: string; note?: string }) {
    return this.tenant(user, async (tx, tenantId) => {
      const candidate = await tx.orm.public.ConsultancyCandidate.where(idOrCode(tenantId, id)).first();
      if (!candidate) throw new NotFoundException('Candidate not found');
      const entry = await tx.orm.public.LedgerEntry.create({
        tenantId,
        code: await nextCode(tx, tenantId, 'ledger'),
        branchId: candidate.branchId,
        consultancyCandidateId: candidate.id,
        kind: (body.kind as 'payment' | 'refund') ?? 'payment',
        amount: money(body.amount),
        date: body.date,
        mode: body.mode as never,
        receivedByStaffId: user.staffId ?? null,
        note: body.note ?? '',
      });
      await this.audit(tx, user, 'consultancy', 'payment', `Recorded collection ${entry.code}`);
      return entry;
    });
  }

  updateCourse(user: AuthUser, id: string, body: Record<string, unknown>) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.Course.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Course not found');
      const course = await tx.orm.public.Course.where({ tenantId, id: current.id }).updateFirst({
        name: body.name as string | undefined,
        durationWeeks: body.durationWeeks as number | undefined,
        fee: body.fee === undefined ? undefined : money(body.fee as number),
        summary: body.summary as string | undefined,
        opensPlacement: body.opensPlacement as boolean | undefined,
      });
      await this.audit(tx, user, 'courses', 'update', `Updated course ${current.code}`);
      return course;
    });
  }

  addSyllabus(user: AuthUser, courseId: string, body: { title: string; hours: number }) {
    return this.tenant(user, async (tx, tenantId) => {
      const course = await tx.orm.public.Course.where(idOrCode(tenantId, courseId)).first();
      if (!course) throw new NotFoundException('Course not found');
      const existing = await tx.orm.public.SyllabusTopic.where({ tenantId, courseId: course.id }).all();
      const topic = await tx.orm.public.SyllabusTopic.create({
        tenantId,
        courseId: course.id,
        title: body.title,
        hours: body.hours,
        position: existing.length + 1,
      });
      await this.audit(tx, user, 'courses', 'syllabus', `Added syllabus topic to ${course.code}`);
      return topic;
    });
  }

  removeSyllabus(user: AuthUser, courseId: string, topicId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const course = await tx.orm.public.Course.where(idOrCode(tenantId, courseId)).first();
      if (!course) throw new NotFoundException('Course not found');
      await tx.orm.public.SyllabusTopic.where({ tenantId, id: topicId, courseId: course.id }).deleteFirst();
      await this.audit(tx, user, 'courses', 'syllabus', `Removed syllabus topic from ${course.code}`);
      return { removed: true };
    });
  }

  addFeePlan(user: AuthUser, courseId: string, body: { name: string; parts: Array<{ label: string; percent: number; dueOn: string }> }) {
    return this.tenant(user, async (tx, tenantId) => {
      const course = await tx.orm.public.Course.where(idOrCode(tenantId, courseId)).first();
      if (!course) throw new NotFoundException('Course not found');
      const plan = await tx.orm.public.FeePlan.create({ tenantId, courseId: course.id, name: body.name });
      for (const [index, part] of body.parts.entries()) {
        await tx.orm.public.FeePlanPart.create({
          tenantId,
          feePlanId: plan.id,
          label: part.label,
          percent: money(part.percent),
          dueOn: part.dueOn,
          position: index + 1,
        });
      }
      await this.audit(tx, user, 'courses', 'fee-plan', `Added fee plan ${plan.name}`);
      return plan;
    });
  }

  removeFeePlan(user: AuthUser, courseId: string, planId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const course = await tx.orm.public.Course.where(idOrCode(tenantId, courseId)).first();
      if (!course) throw new NotFoundException('Course not found');
      await tx.orm.public.FeePlanPart.where({ tenantId, feePlanId: planId }).deleteAll();
      await tx.orm.public.FeePlan.where({ tenantId, id: planId, courseId: course.id }).deleteFirst();
      await this.audit(tx, user, 'courses', 'fee-plan', `Removed fee plan from ${course.code}`);
      return { removed: true };
    });
  }

  addClassSlot(user: AuthUser, batchId: string, body: { date: string; start: string; end: string; topic: string }) {
    return this.tenant(user, async (tx, tenantId) => {
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchId)).first();
      if (!batch) throw new NotFoundException('Batch not found');
      const slot = await tx.orm.public.ClassSession.create({
        tenantId,
        batchId: batch.id,
        date: body.date,
        start: body.start,
        end: body.end,
        topic: body.topic,
      });
      await this.audit(tx, user, 'courses', 'class', `Added class to ${batch.code}`);
      return slot;
    });
  }

  removeClassSlot(user: AuthUser, batchId: string, slotId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchId)).first();
      if (!batch) throw new NotFoundException('Batch not found');
      await tx.orm.public.ClassSession.where({ tenantId, id: slotId, batchId: batch.id }).deleteFirst();
      return { removed: true };
    });
  }

  assignBatchStaff(user: AuthUser, batchId: string, staffId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchId)).first();
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!batch || !staff) throw new NotFoundException('Batch or staff not found');
      await tx.orm.public.BatchStaff.create({ tenantId, batchId: batch.id, staffId: staff.id });
      await this.audit(tx, user, 'courses', 'staff', `Assigned ${staff.code} to ${batch.code}`);
      return { assigned: true };
    });
  }

  removeBatchStaff(user: AuthUser, batchId: string, staffId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchId)).first();
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!batch || !staff) throw new NotFoundException('Batch or staff not found');
      await tx.orm.public.BatchStaff.where({ tenantId, batchId: batch.id, staffId: staff.id }).deleteFirst();
      return { removed: true };
    });
  }

  setAdmissionStatus(user: AuthUser, id: string, body: { status: string; discontinuedOn?: string; discontinueReason?: string }) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.Admission.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Admission not found');
      const admission = await tx.orm.public.Admission.where({ tenantId, id: current.id }).updateFirst({
        status: body.status as never,
        discontinuedOn: body.discontinuedOn ?? null,
        discontinueReason: body.discontinueReason ?? '',
      });
      await this.audit(tx, user, 'admissions', 'status', `Set ${current.code} to ${body.status}`);
      return admission;
    });
  }

  assignAdmissionBatch(user: AuthUser, admissionId: string, batchId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, admissionId)).first();
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchId)).first();
      if (!admission || !batch) throw new NotFoundException('Admission or batch not found');
      await tx.orm.public.AdmissionBatch.create({ tenantId, admissionId: admission.id, batchId: batch.id });
      return { assigned: true };
    });
  }

  detachAdmissionBatch(user: AuthUser, admissionId: string, batchId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, admissionId)).first();
      const batch = await tx.orm.public.Batch.where(idOrCode(tenantId, batchId)).first();
      if (!admission || !batch) throw new NotFoundException('Admission or batch not found');
      await tx.orm.public.AdmissionBatch.where({
        tenantId,
        admissionId: admission.id,
        batchId: batch.id,
      }).deleteFirst();
      return { removed: true };
    });
  }

  updateStudent(user: AuthUser, enquiryId: string, body: Record<string, unknown>) {
    return this.tenant(user, async (tx, tenantId) => {
      const enquiry = await tx.orm.public.Enquiry.where(idOrCode(tenantId, enquiryId)).first();
      if (!enquiry) throw new NotFoundException('Enquiry not found');
      const student = await tx.orm.public.Student.where({ tenantId, id: enquiry.studentId }).updateFirst({
        photoKey: (body.photo as string) ?? undefined,
        dateOfBirth: (body.dateOfBirth as string) || null,
        gender: body.gender as string | undefined,
        bloodGroup: body.bloodGroup as string | undefined,
        qualification: body.qualification as string | undefined,
        address: body.address as string | undefined,
        parentName: body.parentName as string | undefined,
        parentRelation: body.parentRelation as string | undefined,
        parentContact: body.parentContact as string | undefined,
        emergencyName: body.emergencyName as string | undefined,
        emergencyRelation: body.emergencyRelation as string | undefined,
        emergencyContact: body.emergencyContact as string | undefined,
        otherContactName: body.otherContactName as string | undefined,
        otherContact: body.otherContact as string | undefined,
        otherContactNote: body.otherContactNote as string | undefined,
        name: body.studentName as string | undefined,
        phone: body.contact as string | undefined,
        email: body.email as string | undefined,
      });
      await this.audit(tx, user, 'admissions', 'profile', `Updated student profile for ${enquiry.code}`);
      return student;
    });
  }

  removeAttendance(user: AuthUser, admissionId: string, entryId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, admissionId)).first();
      if (!admission) throw new NotFoundException('Admission not found');
      await tx.orm.public.Attendance.where({ tenantId, id: entryId, admissionId: admission.id }).deleteFirst();
      return { removed: true };
    });
  }

  updateAssessment(user: AuthUser, id: string, body: Record<string, unknown>) {
    return this.tenant(user, async (tx, tenantId) => {
      const current = await tx.orm.public.Assessment.where(idOrCode(tenantId, id)).first();
      if (!current) throw new NotFoundException('Assessment not found');
      return tx.orm.public.Assessment.where({ tenantId, id: current.id }).updateFirst({
        title: body.title as string | undefined,
        conductedOn: body.conductedOn as string | undefined,
        staffId: body.staffId as string | undefined,
        maxMarks: body.maxMarks as number | undefined,
        status: body.status as never,
        remarks: body.remarks as string | undefined,
      });
    });
  }

  saveAssessmentMarks(
    user: AuthUser,
    id: string,
    results: Array<{ admissionId: string; absent: boolean; marks: number | null; remarks: string }>,
  ) {
    return this.tenant(user, async (tx, tenantId) => {
      const assessment = await tx.orm.public.Assessment.where(idOrCode(tenantId, id)).first();
      if (!assessment) throw new NotFoundException('Assessment not found');
      for (const result of results) {
        const admission = await tx.orm.public.Admission.where(idOrCode(tenantId, result.admissionId)).first();
        if (!admission) continue;
        const existing = await tx.orm.public.AssessmentResult.where({
          tenantId,
          assessmentId: assessment.id,
          admissionId: admission.id,
        }).first();
        if (existing) {
          await tx.orm.public.AssessmentResult.where({ tenantId, id: existing.id }).updateFirst({
            absent: result.absent,
            marks: result.marks,
            remarks: result.remarks,
          });
        } else {
          await tx.orm.public.AssessmentResult.create({
            tenantId,
            assessmentId: assessment.id,
            admissionId: admission.id,
            absent: result.absent,
            marks: result.marks,
            remarks: result.remarks,
          });
        }
      }
      await this.audit(tx, user, 'courses', 'marks', `Saved marks for ${assessment.code}`);
      return { saved: true };
    });
  }

  removeAssessment(user: AuthUser, id: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const assessment = await tx.orm.public.Assessment.where(idOrCode(tenantId, id)).first();
      if (!assessment) throw new NotFoundException('Assessment not found');
      await tx.orm.public.AssessmentResult.where({ tenantId, assessmentId: assessment.id }).deleteAll();
      await tx.orm.public.Assessment.where({ tenantId, id: assessment.id }).deleteFirst();
      return { removed: true };
    });
  }

  recordStaffAttendance(user: AuthUser, staffId: string, body: { date: string; status: string; note?: string }) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      const existing = await tx.orm.public.StaffAttendance.where({ tenantId, staffId: staff.id, date: body.date }).first();
      if (existing) {
        return tx.orm.public.StaffAttendance.where({ tenantId, id: existing.id }).updateFirst({
          status: body.status as never,
          note: body.note ?? '',
        });
      }
      return tx.orm.public.StaffAttendance.create({
        tenantId,
        staffId: staff.id,
        date: body.date,
        status: body.status as never,
        note: body.note ?? '',
      });
    });
  }

  removeStaffAttendance(user: AuthUser, staffId: string, entryId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      await tx.orm.public.StaffAttendance.where({ tenantId, id: entryId, staffId: staff.id }).deleteFirst();
      return { removed: true };
    });
  }

  updateStaffBank(user: AuthUser, staffId: string, body: Record<string, string>) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      return tx.orm.public.Staff.where({ tenantId, id: staff.id }).updateFirst({
        accountName: body.accountName,
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        ifsc: body.ifsc,
      });
    });
  }

  reviseSalary(user: AuthUser, staffId: string, body: { effectiveOn: string; amount: number; reason: string }) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      return tx.orm.public.SalaryRevision.create({
        tenantId,
        staffId: staff.id,
        effectiveOn: body.effectiveOn,
        amount: money(body.amount),
        reason: body.reason,
      });
    });
  }

  updateSalaryRevision(
    user: AuthUser,
    staffId: string,
    revisionId: string,
    body: { effectiveOn: string; amount: number; reason: string },
  ) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      const revision = await tx.orm.public.SalaryRevision.where({
        tenantId,
        id: revisionId,
        staffId: staff.id,
      }).updateFirst({
        effectiveOn: body.effectiveOn,
        amount: money(body.amount),
        reason: body.reason,
      });
      if (!revision) throw new NotFoundException('Salary revision not found');
      return revision;
    });
  }

  removeSalaryRevision(user: AuthUser, staffId: string, revisionId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      await tx.orm.public.SalaryRevision.where({ tenantId, id: revisionId, staffId: staff.id }).deleteFirst();
      return { removed: true };
    });
  }

  recordSalaryTransfer(
    user: AuthUser,
    staffId: string,
    body: { paidOn: string; period: string; amount: number; mode: string; reference?: string; note?: string },
  ) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      return tx.orm.public.SalaryTransfer.create({
        tenantId,
        staffId: staff.id,
        paidOn: body.paidOn,
        period: body.period,
        amount: money(body.amount),
        mode: body.mode as never,
        reference: body.reference ?? '',
        note: body.note ?? '',
      });
    });
  }

  removeSalaryTransfer(user: AuthUser, staffId: string, transferId: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      await tx.orm.public.SalaryTransfer.where({ tenantId, id: transferId, staffId: staff.id }).deleteFirst();
      return { removed: true };
    });
  }

  resetStaffPassword(user: AuthUser, staffId: string, password: string) {
    return this.tenant(user, async (tx, tenantId) => {
      const staff = await tx.orm.public.Staff.where(idOrCode(tenantId, staffId)).first();
      if (!staff) throw new NotFoundException('Staff not found');
      await tx.orm.public.Staff.where({ tenantId, id: staff.id }).updateFirst({
        passwordHash: await hashPassword(password),
      });
      await this.audit(tx, user, 'staff', 'password', `Reset password for ${staff.code}`);
      return { reset: true };
    });
  }

  saveRoleMatrix(
    user: AuthUser,
    body: { permissions: Record<string, Record<string, string>>; exportRoleKeys: string[] },
  ) {
    return this.tenant(user, async (tx, tenantId) => {
      const roles = await tx.orm.public.Role.where({ tenantId }).all();
      for (const role of roles) {
        const matrix = body.permissions[role.key];
        if (!matrix) continue;
        for (const [module, level] of Object.entries(matrix)) {
          await tx.orm.public.RolePermission.where({ tenantId, roleId: role.id, module }).updateFirst({
            level: level as never,
          });
        }
      }
      await tx.orm.public.TenantSettings.where({ tenantId }).updateFirst({ exportRoleKeys: body.exportRoleKeys });
      await this.audit(tx, user, 'staff', 'permissions', 'Updated role permissions');
      return { saved: true };
    });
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
