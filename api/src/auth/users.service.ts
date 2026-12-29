import { Injectable } from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';
import { parseUserId, type AccessLevel, type AuthUser } from './auth-user.js';

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService) {}

  async findById(userId: string): Promise<AuthUser | null> {
    const parsed = parseUserId(userId);
    if (!parsed) return null;

    if (parsed.kind === 'platform') {
      const user = await this.database.platform().orm.public.PlatformUser.where({ id: parsed.id }).first();
      if (!user?.active) return null;
      return {
        id: userId,
        kind: 'platform',
        name: user.name,
        email: user.email,
        permissions: {},
      };
    }

    if (parsed.kind === 'staff') {
      return this.database.withTenant(parsed.tenantId, async (tx) => {
        const staff = await tx.orm.public.Staff.where({ tenantId: parsed.tenantId, id: parsed.staffId }).first();
        if (!staff?.active) return null;
        const tenant = await this.database.platform().orm.public.Tenant.where({ id: parsed.tenantId }).first();
        if (!tenant || tenant.status === 'cancelled') return null;
        const role = await tx.orm.public.Role.where({ tenantId: parsed.tenantId, id: staff.roleId }).first();
        const permissions = await tx.orm.public.RolePermission.where({
          tenantId: parsed.tenantId,
          roleId: staff.roleId,
        }).all();
        return {
          id: userId,
          kind: 'staff' as const,
          name: staff.name,
          email: staff.email,
          tenantId: parsed.tenantId,
          tenantSlug: tenant.slug,
          staffId: staff.id,
          roleKey: role?.key,
          permissions: toPermissions(permissions),
          subscriptionStatus: tenant.status,
        };
      });
    }

    const operator = await this.database.platform().orm.public.PlatformUser.where({ id: parsed.operatorId }).first();
    if (!operator?.active) return null;
    const tenant = await this.database.platform().orm.public.Tenant.where({ id: parsed.tenantId }).first();
    if (!tenant) return null;
    const open = await this.database
      .platform()
      .orm.public.SupportSession.where({ operatorId: parsed.operatorId, tenantId: parsed.tenantId })
      .where((row) => row.endedAt.isNull())
      .first();
    if (!open) return null;
    return {
      id: userId,
      kind: 'support',
      name: operator.name,
      email: operator.email,
      tenantId: parsed.tenantId,
      tenantSlug: tenant.slug,
      operatorId: operator.id,
      roleKey: 'Administrator',
      permissions: administratorPermissions(),
      subscriptionStatus: tenant.status,
    };
  }
}

function toPermissions(rows: Array<{ module: string; level: AccessLevel }>) {
  return Object.fromEntries(rows.map((row) => [row.module, row.level]));
}

function administratorPermissions(): Record<string, AccessLevel> {
  return {
    dashboard: 'write',
    enquiries: 'write',
    courses: 'write',
    admissions: 'write',
    expenses: 'write',
    placements: 'write',
    consultancy: 'write',
    reports: 'write',
    reviews: 'write',
    staff: 'write',
    organization: 'write',
    audit: 'read',
  };
}
