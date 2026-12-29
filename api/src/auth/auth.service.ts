import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SignInService } from '@nestjs/authentication';

import { DatabaseService } from '../database/database.service.js';
import { platformUserId, staffUserId, type AuthUser } from './auth-user.js';
import { verifyPassword } from './passwords.js';
import { UsersService } from './users.service.js';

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

  async signInTenant(slug: string, email: string, password: string) {
    const tenant = await this.database.platform().orm.public.Tenant.where({ slug: slug.trim().toLowerCase() }).first();
    if (!tenant || tenant.status === 'cancelled') throw new UnauthorizedException('Invalid email or password');

    const staff = await this.database.withTenant(tenant.id, (tx) =>
      tx.orm.public.Staff.where({ tenantId: tenant.id, email: email.trim().toLowerCase() }).first(),
    );
    const valid = staff ? await verifyPassword(staff.passwordHash, password) : false;
    if (!staff || !valid || !staff.active) throw new UnauthorizedException('Invalid email or password');

    const userId = staffUserId(tenant.id, staff.id);
    await this.signInService.signIn(userId, { method: 'password' });
    return this.users.findById(userId);
  }

  me(user: AuthUser) {
    return user;
  }
}
