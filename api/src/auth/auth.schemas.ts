import { z } from 'zod';

export const platformSignInSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
export type PlatformSignInDto = z.infer<typeof platformSignInSchema>;

export const tenantSignInSchema = z.object({
  slug: z.string().trim().min(1).optional(),
  email: z.email(),
  password: z.string().min(1),
});
export type TenantSignInDto = z.infer<typeof tenantSignInSchema>;
