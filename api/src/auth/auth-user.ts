export type AccessLevel = 'none' | 'read' | 'write';

export type AuthUser = {
  id: string;
  kind: 'platform' | 'staff' | 'support';
  name: string;
  email: string;
  tenantId?: string;
  tenantSlug?: string;
  staffId?: string;
  roleKey?: string;
  operatorId?: string;
  permissions: Record<string, AccessLevel>;
  subscriptionStatus?: string;
};

export function platformUserId(id: string) {
  return `platform:${id}`;
}

export function staffUserId(tenantId: string, staffId: string) {
  return `staff:${tenantId}:${staffId}`;
}

export function supportUserId(operatorId: string, tenantId: string) {
  return `support:${operatorId}:${tenantId}`;
}

export function parseUserId(userId: string) {
  const [kind, first, second] = userId.split(':');
  if (kind === 'platform' && first) return { kind, id: first } as const;
  if (kind === 'staff' && first && second) return { kind, tenantId: first, staffId: second } as const;
  if (kind === 'support' && first && second) return { kind, operatorId: first, tenantId: second } as const;
  return null;
}
