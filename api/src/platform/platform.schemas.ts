import { z } from 'zod';

export const planWriteSchema = z.object({
  code: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  modules: z.array(z.string()).min(1),
  staffSeats: z.number().int().positive(),
  storageGb: z.number().int().positive(),
  csvExport: z.boolean(),
  priceInr: z.number().nonnegative(),
  priceAnnualInr: z.number().nonnegative(),
  named: z.boolean().optional(),
});
export type PlanWriteDto = z.infer<typeof planWriteSchema>;

export const tenantCreateSchema = z.object({
  name: z.string().trim().min(1),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  planId: z.string().min(1),
  status: z.enum(['trial', 'active', 'pastDue', 'suspended', 'cancelled']).default('trial'),
  startedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  trialEnds: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  adminName: z.string().trim().min(1),
  adminEmail: z.email(),
  adminPassword: z.string().min(8),
});
export type TenantCreateDto = z.infer<typeof tenantCreateSchema>;

export const tenantUpdateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  planId: z.string().min(1).optional(),
  status: z.enum(['trial', 'active', 'pastDue', 'suspended', 'cancelled']).optional(),
  trialEnds: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  graceUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  reviewsEnabled: z.boolean().optional(),
});
export type TenantUpdateDto = z.infer<typeof tenantUpdateSchema>;
