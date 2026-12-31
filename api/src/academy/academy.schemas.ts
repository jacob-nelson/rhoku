import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.number().nonnegative();

export const enquiryWriteSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().min(10),
  email: z.string().trim().optional(),
  branchId: z.string().min(1),
  courseId: z.string().min(1).optional(),
  counsellorId: z.string().min(1).optional(),
  groupAdded: z.boolean().optional(),
  enquiryDate: isoDate,
  source: z.enum(['walkIn', 'phone', 'website', 'referral', 'instagram', 'google', 'whatsapp']),
  status: z.enum(['new', 'contacted', 'followUp', 'interested', 'joined', 'notInterested', 'closed']).optional(),
  remarks: z.string().optional(),
  followUpDate: isoDate.optional(),
  nextActionDate: isoDate.optional(),
  nextAction: z.string().optional(),
  temperature: z.enum(['hot', 'warm', 'cold']).optional(),
  temperatureNote: z.string().optional(),
});
export type EnquiryWriteDto = z.infer<typeof enquiryWriteSchema>;

const leadLevelSchema = z.object({
  description: z.string().trim().min(1),
  followUpDays: z.number().int().positive(),
});

export const enquiryTemperatureSchema = z.object({
  temperature: z.enum(['hot', 'warm', 'cold']),
  note: z.string().trim().max(500).optional(),
});
export type EnquiryTemperatureDto = z.infer<typeof enquiryTemperatureSchema>;

export const leadTemperatureSettingsSchema = z.object({
  hot: leadLevelSchema,
  warm: leadLevelSchema,
  cold: leadLevelSchema,
  hotInactivityDays: z.number().int().positive(),
  whatsappTemplates: z.object({
    hot: z.string().trim().min(1),
    warm: z.string().trim().min(1),
    cold: z.string().trim().min(1),
  }),
});
export type LeadTemperatureSettingsDto = z.infer<typeof leadTemperatureSettingsSchema>;

export const admissionWriteSchema = z.object({
  enquiryId: z.string().min(1),
  courseId: z.string().min(1),
  branchId: z.string().min(1),
  joinedOn: isoDate,
  agreedFee: money,
  discountAmount: money.optional(),
  feePlanName: z.string().optional(),
  feePlanType: z.enum(['oneTime', 'fixedInstalments', 'flexible']).optional(),
  clearByDate: isoDate.optional(),
  batchIds: z.array(z.string().min(1)).optional(),
  instalments: z
    .array(
      z.object({
        label: z.string().min(1),
        percent: z.number().positive(),
        amount: money,
        dueOn: isoDate,
      }),
    )
    .default([]),
})
  .superRefine((value, ctx) => {
    const mode = value.feePlanType ?? (value.instalments.length <= 0 ? 'flexible' : value.instalments.length === 1 ? 'oneTime' : 'fixedInstalments');
    if (mode === 'fixedInstalments' && value.instalments.length < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['instalments'],
        message: 'Fixed instalments need at least two parts',
      });
    }
    if (mode !== 'flexible' && value.instalments.length < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['instalments'],
        message: 'Add an instalment schedule or choose flexible fees',
      });
    }
  });
export type AdmissionWriteDto = z.infer<typeof admissionWriteSchema>;

export const paymentWriteSchema = z.object({
  amount: money.positive(),
  date: isoDate,
  mode: z.enum(['cash', 'upi', 'bankTransfer', 'card', 'cheque', 'online']),
  instalmentId: z.string().min(1).optional(),
  kind: z.enum(['payment', 'refund']).optional(),
  reference: z.string().trim().max(80).optional(),
  note: z.string().optional(),
});
export type PaymentWriteDto = z.infer<typeof paymentWriteSchema>;

export const feeCollectionRulesSchema = z.object({
  minPaymentAmount: z.number().int().positive().nullable(),
  admissionMinimumAmount: z.number().int().positive().nullable(),
  clearByMode: z.enum(['off', 'courseEnd', 'fixedDate']),
  overpaymentPolicy: z.enum(['block', 'advance']),
  reminderInactiveDays: z.number().int().positive().nullable(),
  reminderBeforeClearByDays: z.number().int().positive().nullable(),
});
export type FeeCollectionRulesDto = z.infer<typeof feeCollectionRulesSchema>;

export const expenseWriteSchema = z.object({
  branchId: z.string().min(1),
  date: isoDate,
  purpose: z.string().trim().min(1),
  amount: money.positive(),
  invoiceNumber: z.string().optional(),
  notes: z.string().optional(),
});
export type ExpenseWriteDto = z.infer<typeof expenseWriteSchema>;

export const placementWriteSchema = z.object({
  admissionId: z.string().min(1),
  mockRank: z.enum(['p1', 'p2', 'p3', 'p4', 'unranked']),
  company: z.string().optional(),
  salary: z.string().optional(),
  status: z.enum(['eligible', 'inProcess', 'offered', 'joinedCompany', 'onHold']),
  updatedOn: isoDate,
  notes: z.string().optional(),
});
export type PlacementWriteDto = z.infer<typeof placementWriteSchema>;

export const consultancyWriteSchema = z.object({
  branchId: z.string().min(1),
  name: z.string().trim().min(1),
  contact: z.string().trim().min(10),
  email: z.string().optional(),
  progress: z.enum(['sourced', 'screening', 'interview', 'offered', 'placed', 'dropped']),
  company: z.string().optional(),
  salary: z.string().optional(),
  agreedFee: money,
  addedOn: isoDate,
  notes: z.string().optional(),
});
export type ConsultancyWriteDto = z.infer<typeof consultancyWriteSchema>;

export const courseWriteSchema = z.object({
  name: z.string().trim().min(1),
  durationWeeks: z.number().int().positive(),
  fee: money,
  summary: z.string().optional(),
  opensPlacement: z.boolean().optional(),
});
export type CourseWriteDto = z.infer<typeof courseWriteSchema>;

export const batchWriteSchema = z.object({
  courseId: z.string().min(1),
  branchId: z.string().min(1),
  name: z.string().trim().min(1),
  startsOn: isoDate,
  endsOn: isoDate,
  capacity: z.number().int().positive().optional(),
});
export type BatchWriteDto = z.infer<typeof batchWriteSchema>;

export const staffWriteSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: z.string().min(8).optional(),
  kind: z.enum(['teaching', 'nonTeaching']),
  roleId: z.string().min(1),
  contact: z.string().optional(),
  active: z.boolean().optional(),
  photo: z.string().optional(),
  gender: z.string().optional(),
  bloodGroup: z.string().optional(),
  address: z.string().optional(),
  qualifications: z.array(z.string()).optional(),
  joinedOn: isoDate.nullable().optional(),
  relievedOn: isoDate.nullable().optional(),
});
export type StaffWriteDto = z.infer<typeof staffWriteSchema>;

export const attendanceWriteSchema = z.object({
  admissionId: z.string().min(1),
  batchId: z.string().min(1),
  date: isoDate,
  status: z.enum(['present', 'absent', 'late']),
  note: z.string().optional(),
});
export type AttendanceWriteDto = z.infer<typeof attendanceWriteSchema>;

export const assessmentWriteSchema = z.object({
  batchId: z.string().min(1),
  title: z.string().trim().min(1),
  conductedOn: isoDate,
  staffId: z.string().min(1),
  maxMarks: z.number().int().positive(),
  remarks: z.string().optional(),
});
export type AssessmentWriteDto = z.infer<typeof assessmentWriteSchema>;

export const organizationWriteSchema = z.object({
  name: z.string().trim().min(1).optional(),
  tagline: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  website: z.string().optional(),
});
export type OrganizationWriteDto = z.infer<typeof organizationWriteSchema>;

export const rolePermissionSchema = z.object({
  permissions: z.record(z.string(), z.enum(['none', 'read', 'write'])),
});
export type RolePermissionDto = z.infer<typeof rolePermissionSchema>;
