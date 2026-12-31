import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { z } from 'zod';

import { RequireAccess } from '../auth/access.js';
import type { AuthUser } from '../auth/auth-user.js';
import {
  admissionWriteSchema,
  assessmentWriteSchema,
  attendanceWriteSchema,
  batchWriteSchema,
  consultancyWriteSchema,
  courseWriteSchema,
  enquiryTemperatureSchema,
  enquiryWriteSchema,
  expenseWriteSchema,
  feeCollectionRulesSchema,
  leadTemperatureSettingsSchema,
  organizationWriteSchema,
  paymentWriteSchema,
  placementWriteSchema,
  rolePermissionSchema,
  staffWriteSchema,
  type AdmissionWriteDto,
  type AssessmentWriteDto,
  type AttendanceWriteDto,
  type BatchWriteDto,
  type ConsultancyWriteDto,
  type CourseWriteDto,
  type EnquiryTemperatureDto,
  type EnquiryWriteDto,
  type ExpenseWriteDto,
  type FeeCollectionRulesDto,
  type LeadTemperatureSettingsDto,
  type OrganizationWriteDto,
  type PaymentWriteDto,
  type PlacementWriteDto,
  type RolePermissionDto,
  type StaffWriteDto,
} from './academy.schemas.js';
import { AcademyDeskService } from './academy-desk.service.js';
import { AcademyService } from './academy.service.js';

const cancelSchema = z.object({ reason: z.string().trim().min(1) });

@Controller('academy')
export class AcademyController {
  constructor(
    private readonly academy: AcademyService,
    private readonly desk: AcademyDeskService,
  ) {}

  @Public()
  @Get('public/fees')
  publicFeeStatement(@Query('slug') slug: string, @Query('token') token: string) {
    return this.academy.publicFeeStatement(slug, token);
  }

  @RequireAccess('organization', 'write')
  @Patch('settings/fee-collection')
  updateFeeCollectionRules(
    @CurrentUser() user: AuthUser,
    @Body({ schema: feeCollectionRulesSchema }) body: FeeCollectionRulesDto,
  ) {
    return this.academy.updateFeeCollectionRules(user, body);
  }

  @RequireAccess('dashboard', 'read')
  @Get('workspace')
  workspace(@CurrentUser() user: AuthUser) {
    return this.academy.workspace(user);
  }

  @RequireAccess('enquiries', 'read')
  @Get('enquiries')
  listEnquiries(@CurrentUser() user: AuthUser) {
    return this.academy.listEnquiries(user);
  }

  @RequireAccess('enquiries', 'write')
  @Post('enquiries')
  createEnquiry(@CurrentUser() user: AuthUser, @Body({ schema: enquiryWriteSchema }) body: EnquiryWriteDto) {
    return this.academy.createEnquiry(user, body);
  }

  @RequireAccess('enquiries', 'write')
  @Patch('enquiries/:id')
  updateEnquiry(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: enquiryWriteSchema.partial() }) body: Partial<EnquiryWriteDto>,
  ) {
    return this.academy.updateEnquiry(user, id, body);
  }

  @RequireAccess('enquiries', 'write')
  @Patch('enquiries/:id/temperature')
  setEnquiryTemperature(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: enquiryTemperatureSchema }) body: EnquiryTemperatureDto,
  ) {
    return this.academy.setEnquiryTemperature(user, id, body);
  }

  @RequireAccess('enquiries', 'write')
  @Patch('settings/lead-temperature')
  updateLeadTemperatureSettings(
    @CurrentUser() user: AuthUser,
    @Body({ schema: leadTemperatureSettingsSchema }) body: LeadTemperatureSettingsDto,
  ) {
    return this.academy.updateLeadTemperatureSettings(user, body);
  }

  @RequireAccess('admissions', 'write')
  @Post('admissions')
  createAdmission(@CurrentUser() user: AuthUser, @Body({ schema: admissionWriteSchema }) body: AdmissionWriteDto) {
    return this.academy.createAdmission(user, body);
  }

  @RequireAccess('admissions', 'write')
  @Post('admissions/:id/payments')
  recordPayment(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: paymentWriteSchema }) body: PaymentWriteDto,
  ) {
    return this.academy.recordPayment(user, id, body);
  }

  @RequireAccess('admissions', 'write')
  @Post('receipts/:id/cancel')
  cancelReceipt(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: cancelSchema }) body: { reason: string },
  ) {
    return this.academy.cancelReceipt(user, id, body.reason);
  }

  @RequireAccess('expenses', 'write')
  @Post('expenses')
  createExpense(@CurrentUser() user: AuthUser, @Body({ schema: expenseWriteSchema }) body: ExpenseWriteDto) {
    return this.academy.createExpense(user, body);
  }

  @RequireAccess('placements', 'write')
  @Post('placements')
  createPlacement(@CurrentUser() user: AuthUser, @Body({ schema: placementWriteSchema }) body: PlacementWriteDto) {
    return this.academy.createPlacement(user, body);
  }

  @RequireAccess('consultancy', 'write')
  @Post('consultancy')
  createConsultancy(
    @CurrentUser() user: AuthUser,
    @Body({ schema: consultancyWriteSchema }) body: ConsultancyWriteDto,
  ) {
    return this.academy.createConsultancy(user, body);
  }

  @RequireAccess('courses', 'write')
  @Post('courses')
  createCourse(@CurrentUser() user: AuthUser, @Body({ schema: courseWriteSchema }) body: CourseWriteDto) {
    return this.academy.createCourse(user, body);
  }

  @RequireAccess('courses', 'write')
  @Post('batches')
  createBatch(@CurrentUser() user: AuthUser, @Body({ schema: batchWriteSchema }) body: BatchWriteDto) {
    return this.academy.createBatch(user, body);
  }

  @RequireAccess('staff', 'write')
  @Post('staff')
  createStaff(@CurrentUser() user: AuthUser, @Body({ schema: staffWriteSchema }) body: StaffWriteDto) {
    return this.academy.createStaff(user, body);
  }

  @RequireAccess('staff', 'write')
  @Patch('staff/:id')
  updateStaff(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: staffWriteSchema.partial() }) body: Partial<StaffWriteDto>,
  ) {
    return this.academy.updateStaff(user, id, body);
  }

  @RequireAccess('staff', 'write')
  @Patch('roles/:id/permissions')
  updateRolePermissions(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: rolePermissionSchema }) body: RolePermissionDto,
  ) {
    return this.academy.updateRolePermissions(user, id, body);
  }

  @RequireAccess('organization', 'write')
  @Patch('organization')
  updateOrganization(
    @CurrentUser() user: AuthUser,
    @Body({ schema: organizationWriteSchema }) body: OrganizationWriteDto,
  ) {
    return this.academy.updateOrganization(user, body);
  }

  @RequireAccess('admissions', 'write')
  @Post('attendance')
  markAttendance(@CurrentUser() user: AuthUser, @Body({ schema: attendanceWriteSchema }) body: AttendanceWriteDto) {
    return this.academy.markAttendance(user, body);
  }

  @RequireAccess('courses', 'write')
  @Post('assessments')
  createAssessment(
    @CurrentUser() user: AuthUser,
    @Body({ schema: assessmentWriteSchema }) body: AssessmentWriteDto,
  ) {
    return this.academy.createAssessment(user, body);
  }

  @RequireAccess('audit', 'read')
  @Get('audit')
  listAudit(@CurrentUser() user: AuthUser) {
    return this.academy.listAudit(user);
  }

  @RequireAccess('placements', 'write')
  @Patch('placements/:id')
  updatePlacement(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.desk.updatePlacement(user, id, body);
  }

  @RequireAccess('consultancy', 'write')
  @Patch('consultancy/:id')
  updateConsultancy(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.desk.updateConsultancy(user, id, body);
  }

  @RequireAccess('consultancy', 'write')
  @Post('consultancy/:id/payments')
  consultancyPayment(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { amount: number; date: string; mode: string; kind?: string; note?: string },
  ) {
    return this.desk.recordConsultancyPayment(user, id, body);
  }

  @RequireAccess('courses', 'write')
  @Patch('courses/:id')
  updateCourse(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.desk.updateCourse(user, id, body);
  }

  @RequireAccess('courses', 'write')
  @Post('courses/:id/syllabus')
  addSyllabus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { title: string; hours: number },
  ) {
    return this.desk.addSyllabus(user, id, body);
  }

  @RequireAccess('courses', 'write')
  @Delete('courses/:id/syllabus/:topicId')
  removeSyllabus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('topicId') topicId: string) {
    return this.desk.removeSyllabus(user, id, topicId);
  }

  @RequireAccess('courses', 'write')
  @Post('courses/:id/fee-plans')
  addFeePlan(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { name: string; parts: Array<{ label: string; percent: number; dueOn: string }> },
  ) {
    return this.desk.addFeePlan(user, id, body);
  }

  @RequireAccess('courses', 'write')
  @Delete('courses/:id/fee-plans/:planId')
  removeFeePlan(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('planId') planId: string) {
    return this.desk.removeFeePlan(user, id, planId);
  }

  @RequireAccess('courses', 'write')
  @Post('batches/:id/classes')
  addClassSlot(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { date: string; start: string; end: string; topic: string },
  ) {
    return this.desk.addClassSlot(user, id, body);
  }

  @RequireAccess('courses', 'write')
  @Delete('batches/:id/classes/:slotId')
  removeClassSlot(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('slotId') slotId: string) {
    return this.desk.removeClassSlot(user, id, slotId);
  }

  @RequireAccess('courses', 'write')
  @Post('batches/:id/staff/:staffId')
  assignBatchStaff(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('staffId') staffId: string) {
    return this.desk.assignBatchStaff(user, id, staffId);
  }

  @RequireAccess('courses', 'write')
  @Delete('batches/:id/staff/:staffId')
  removeBatchStaff(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('staffId') staffId: string) {
    return this.desk.removeBatchStaff(user, id, staffId);
  }

  @RequireAccess('admissions', 'write')
  @Patch('admissions/:id/status')
  setAdmissionStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { status: string; discontinuedOn?: string; discontinueReason?: string },
  ) {
    return this.desk.setAdmissionStatus(user, id, body);
  }

  @RequireAccess('admissions', 'write')
  @Post('admissions/:id/batches/:batchId')
  assignAdmissionBatch(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('batchId') batchId: string,
  ) {
    return this.desk.assignAdmissionBatch(user, id, batchId);
  }

  @RequireAccess('admissions', 'write')
  @Delete('admissions/:id/batches/:batchId')
  detachAdmissionBatch(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('batchId') batchId: string,
  ) {
    return this.desk.detachAdmissionBatch(user, id, batchId);
  }

  @RequireAccess('admissions', 'write')
  @Patch('enquiries/:id/profile')
  updateStudent(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.desk.updateStudent(user, id, body);
  }

  @RequireAccess('admissions', 'write')
  @Delete('admissions/:id/attendance/:entryId')
  removeAttendance(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('entryId') entryId: string) {
    return this.desk.removeAttendance(user, id, entryId);
  }

  @RequireAccess('courses', 'write')
  @Patch('assessments/:id')
  updateAssessment(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.desk.updateAssessment(user, id, body);
  }

  @RequireAccess('courses', 'write')
  @Post('assessments/:id/marks')
  saveMarks(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { results: Array<{ admissionId: string; absent: boolean; marks: number | null; remarks: string }> },
  ) {
    return this.desk.saveAssessmentMarks(user, id, body.results);
  }

  @RequireAccess('courses', 'write')
  @Delete('assessments/:id')
  removeAssessment(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.desk.removeAssessment(user, id);
  }

  @RequireAccess('staff', 'write')
  @Post('staff/:id/attendance')
  staffAttendance(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { date: string; status: string; note?: string },
  ) {
    return this.desk.recordStaffAttendance(user, id, body);
  }

  @RequireAccess('staff', 'write')
  @Delete('staff/:id/attendance/:entryId')
  removeStaffAttendance(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('entryId') entryId: string,
  ) {
    return this.desk.removeStaffAttendance(user, id, entryId);
  }

  @RequireAccess('staff', 'write')
  @Patch('staff/:id/bank')
  staffBank(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: Record<string, string>) {
    return this.desk.updateStaffBank(user, id, body);
  }

  @RequireAccess('staff', 'write')
  @Post('staff/:id/revisions')
  reviseSalary(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { effectiveOn: string; amount: number; reason: string },
  ) {
    return this.desk.reviseSalary(user, id, body);
  }

  @RequireAccess('staff', 'write')
  @Patch('staff/:id/revisions/:revisionId')
  updateRevision(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('revisionId') revisionId: string,
    @Body() body: { effectiveOn: string; amount: number; reason: string },
  ) {
    return this.desk.updateSalaryRevision(user, id, revisionId, body);
  }

  @RequireAccess('staff', 'write')
  @Delete('staff/:id/revisions/:revisionId')
  removeRevision(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('revisionId') revisionId: string,
  ) {
    return this.desk.removeSalaryRevision(user, id, revisionId);
  }

  @RequireAccess('staff', 'write')
  @Post('staff/:id/transfers')
  salaryTransfer(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { paidOn: string; period: string; amount: number; mode: string; reference?: string; note?: string },
  ) {
    return this.desk.recordSalaryTransfer(user, id, body);
  }

  @RequireAccess('staff', 'write')
  @Delete('staff/:id/transfers/:transferId')
  removeTransfer(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('transferId') transferId: string,
  ) {
    return this.desk.removeSalaryTransfer(user, id, transferId);
  }

  @RequireAccess('staff', 'write')
  @Post('staff/:id/password')
  resetStaffPassword(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { password: string },
  ) {
    return this.desk.resetStaffPassword(user, id, body.password);
  }

  @RequireAccess('staff', 'write')
  @Patch('roles/permissions')
  saveRoleMatrix(
    @CurrentUser() user: AuthUser,
    @Body() body: { permissions: Record<string, Record<string, string>>; exportRoleKeys: string[] },
  ) {
    return this.desk.saveRoleMatrix(user, body);
  }
}
