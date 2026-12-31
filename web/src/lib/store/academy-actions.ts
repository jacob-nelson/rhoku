import { api } from "@/lib/api";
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
} from "@/lib/api-map";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import { temperatureToApi } from "@/lib/lead-temperature";
import type { FeeCollectionRulesInput, LeadTemperatureSettingsInput } from "@/lib/schemas";
import type { AcademyData, EnquiryTemperature } from "@/lib/types";
import { fail } from "./helpers";
import type { AcademyContextValue, Run } from "./types";

const GOOGLE_REVIEWS_OFF = "Google reviews is not connected on this academy yet.";

export type AcademyActionDeps = {
  academy: AcademyData;
  branchId: string;
  refreshAcademy: () => Promise<void>;
  run: Run;
};

export function createAcademyActions({
  academy,
  branchId,
  refreshAcademy,
  run,
}: AcademyActionDeps): Pick<
  AcademyContextValue,
  | "addEnquiry"
  | "updateEnquiry"
  | "setEnquiryTemperature"
  | "updateLeadTemperatureSettings"
  | "updateFeeCollectionRules"
  | "saveFollowUp"
  | "markJoined"
  | "recordAdmissionPayment"
  | "addExpense"
  | "updatePlacement"
  | "addCandidate"
  | "updateCandidate"
  | "recordConsultancyPayment"
  | "addStaff"
  | "updateStaff"
  | "recordStaffAttendance"
  | "removeStaffAttendance"
  | "updateStaffBank"
  | "reviseStaffSalary"
  | "updateStaffSalary"
  | "removeSalaryRevision"
  | "recordSalaryTransfer"
  | "removeSalaryTransfer"
  | "setStaffActive"
  | "setPermission"
  | "setExport"
  | "saveRolePermissions"
  | "addCourse"
  | "updateCourse"
  | "addSyllabusTopic"
  | "removeSyllabusTopic"
  | "addClassSlot"
  | "removeClassSlot"
  | "addFeePlan"
  | "removeFeePlan"
  | "addBatch"
  | "assignBatchStaff"
  | "removeBatchStaff"
  | "addAdmission"
  | "setAdmissionStatus"
  | "assignAdmissionBatch"
  | "detachAdmissionBatch"
  | "updateStudentProfile"
  | "recordAttendance"
  | "removeAttendance"
  | "recordTest"
  | "updateTestMarks"
  | "rescheduleTest"
  | "setTestCancelled"
  | "updateTestRemarks"
  | "removeTest"
  | "connectGoogle"
  | "disconnectGoogle"
  | "syncGoogleReviews"
  | "setReplyApproval"
  | "mapGoogleLocation"
  | "submitReviewReply"
  | "requestReviewReplyRemoval"
  | "approveReviewReply"
  | "declineReviewReply"
  | "withdrawReviewReply"
  | "updateOrganization"
  | "resetStaffAccess"
> {
  return {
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
    setEnquiryTemperature: async (enquiryId, temperature, note) => {
      await api(`/academy/enquiries/${enquiryId}/temperature`, {
        method: "PATCH",
        body: JSON.stringify({
          temperature: temperatureToApi(temperature),
          note,
        }),
      });
      await refreshAcademy();
    },
    updateLeadTemperatureSettings: async (input) =>
      run(() =>
        api("/academy/settings/lead-temperature", {
          method: "PATCH",
          body: JSON.stringify({
            ...input,
            whatsappTemplates: {
              hot: input.whatsappTemplates.hot,
              warm: input.whatsappTemplates.warm,
              cold: input.whatsappTemplates.cold,
            },
          }),
        }),
      ),
    updateFeeCollectionRules: async (input) =>
      run(async () => {
        await api("/academy/settings/fee-collection", {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        await refreshAcademy();
      }),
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
          temperature: temperatureToApi(input.temperature),
          temperatureNote: input.temperatureNote || undefined,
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
      run(async () => {
        await api(`/academy/admissions/${admissionId}/payments`, {
          method: "POST",
          body: JSON.stringify({
            amount: input.amount,
            date: input.date,
            mode: MODE_TO_API[input.mode],
            kind: input.kind,
            note: input.note,
            reference: input.reference,
          }),
        });
        await refreshAcademy();
      }),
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
            photo: input.photo,
            gender: input.gender,
            bloodGroup: input.bloodGroup,
            address: input.address,
            qualifications: input.qualifications.map((item) => item.title),
            joinedOn: input.joinedOn || null,
            relievedOn: input.relievedOn || null,
            active: input.active,
          }),
        });
        await api(`/academy/staff/${created.code}/bank`, {
          method: "PATCH",
          body: JSON.stringify(input.bank),
        });
        await api(`/academy/staff/${created.code}/revisions`, {
          method: "POST",
          body: JSON.stringify({
            effectiveOn: input.joinedOn,
            amount: input.offeredSalary,
            reason: "Offered salary",
          }),
        });
        for (const entry of input.attendance) {
          await api(`/academy/staff/${created.code}/attendance`, {
            method: "POST",
            body: JSON.stringify({
              date: entry.date,
              status: ATTENDANCE_TO_API[entry.status],
              note: entry.note,
            }),
          });
        }
        await refreshAcademy();
        return { ok: true, id: created.code, email: created.email };
      } catch (error) {
        return fail(error);
      }
    },
    updateStaff: async (staffId, input) =>
      run(() =>
        api(`/academy/staff/${staffId}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: input.name,
            email: input.email,
            kind: KIND_TO_API[input.kind],
            roleId: input.role,
            contact: input.contact,
            photo: input.photo,
            gender: input.gender,
            bloodGroup: input.bloodGroup,
            address: input.address,
            qualifications: input.qualifications.map((item) => item.title).filter(Boolean),
            joinedOn: input.joinedOn || null,
            relievedOn: input.relievedOn || null,
            active: input.active,
          }),
        }),
      ),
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
    updateStaffSalary: async (staffId, revisionId, input) =>
      run(() =>
        api(`/academy/staff/${staffId}/revisions/${revisionId}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        }),
      ),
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
    connectGoogle: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    disconnectGoogle: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    syncGoogleReviews: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    setReplyApproval: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    mapGoogleLocation: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    submitReviewReply: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    requestReviewReplyRemoval: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    approveReviewReply: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    declineReviewReply: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    withdrawReviewReply: async () => ({ ok: false, message: GOOGLE_REVIEWS_OFF }),
    updateOrganization: async (input) =>
      run(() => api("/academy/organization", { method: "PATCH", body: JSON.stringify(input) })),
    resetStaffAccess: async (userId) =>
      run(() =>
        api(`/academy/staff/${userId}/password`, {
          method: "POST",
          body: JSON.stringify({ password: DEMO_PASSWORD }),
        }),
      ),
  };
}
