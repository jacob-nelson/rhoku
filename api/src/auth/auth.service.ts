import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SignInService } from '@nestjs/authentication';

import { DatabaseService } from '../database/database.service.js';
import { platformUserId, staffUserId, type AuthUser } from './auth-user.js';
import { verifyPassword } from './passwords.js';
import { UsersService } from './users.service.js';

type TenantMatch = {
  tenantId: string;
  staffId: string;
  name: string;
  slug: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly users: UsersService,
    private readonly signInService: SignInService,
  ) {}

  async signInPlatform(email: string, password: string) {
    const normalized = email.trim().toLowerCase();
    const row = await this.database.platform().orm.public.PlatformUser.where({ email: normalized }).first();
    const valid = row ? await verifyPassword(row.passwordHash, password) : false;
    if (!row || !valid || !row.active) throw new UnauthorizedException('Invalid email or password');
    const userId = platformUserId(row.id);
    await this.signInService.signIn(userId, { method: 'password' });
    return this.users.findById(userId);
  }

  async signInTenant(email: string, password: string, slug?: string) {
    const matches = slug
      ? await this.matchesForSlug(slug, email, password)
      : await this.matchesForEmail(email, password);
    if (matches.length === 0) throw new UnauthorizedException('Invalid email or password');
    if (matches.length > 1) {
      return {
        chooseAcademy: true as const,
        academies: matches.map((match) => ({ name: match.name, slug: match.slug })),
      };
    }
    return this.completeTenantSignIn(matches[0]);
  }

  me(user: AuthUser) {
    return user;
  }

  private async matchesForSlug(slug: string, email: string, password: string) {
    const tenant = await this.database.platform().orm.public.Tenant.where({ slug: slug.trim().toLowerCase() }).first();
    if (!tenant || tenant.status === 'cancelled') return [];
    const match = await this.matchStaff(tenant, email, password);
    return match ? [match] : [];
  }

  private async matchesForEmail(email: string, password: string) {
    const tenants = await this.database.platform().orm.public.Tenant.all();
    const matches: TenantMatch[] = [];
    for (const tenant of tenants) {
      if (tenant.status === 'cancelled') continue;
      const match = await this.matchStaff(tenant, email, password);
      if (match) matches.push(match);
    }
    return matches;
  }

  private async matchStaff(
    tenant: { id: string; name: string; slug: string },
    email: string,
    password: string,
  ): Promise<TenantMatch | null> {
    const staff = await this.database.withTenant(tenant.id, (tx) =>
      tx.orm.public.Staff.where({ tenantId: tenant.id, email: email.trim().toLowerCase() }).first(),
    );
    const valid = staff ? await verifyPassword(staff.passwordHash, password) : false;
    if (!staff || !valid || !staff.active) return null;
    return { tenantId: tenant.id, staffId: staff.id, name: tenant.name, slug: tenant.slug };
  }

  private async completeTenantSignIn(match: TenantMatch) {
    const userId = staffUserId(match.tenantId, match.staffId);
    await this.signInService.signIn(userId, { method: 'password' });
    return this.users.findById(userId);
  }
}
