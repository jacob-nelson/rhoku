import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { SignInService } from '@nestjs/authentication';

import type { AuthUser } from '../auth/auth-user.js';
import { supportUserId } from '../auth/auth-user.js';
import { DatabaseService } from '../database/database.service.js';
import { money } from '../database/money.js';
import type { PlanWriteDto, TenantCreateDto, TenantUpdateDto } from './platform.schemas.js';
import { isUuid } from '../academy/lookup.js';
import { provisionTenantDesk } from './provision.js';

@Injectable()
export class PlatformService {
  constructor(
    private readonly database: DatabaseService,
    private readonly signInService: SignInService,
  ) {}

  listPlans() {
    return this.database.platform().orm.public.Plan.orderBy((plan) => plan.code.asc()).all();
  }

  async createPlan(actor: AuthUser, body: PlanWriteDto) {
    const code = body.code ?? (await this.nextPlanCode());
    const existing = await this.database.platform().orm.public.Plan.where({ code }).first();
    if (existing) throw new ConflictException('Plan code already exists');
    const plan = await this.database.platform().orm.public.Plan.create({
      ...body,
      code,
      priceInr: money(body.priceInr),
      priceAnnualInr: money(body.priceAnnualInr),
      named: body.named ?? false,
    });
    await this.audit(actor, 'plans', 'create', `Created plan ${plan.code}`);
    return plan;
  }

  private async nextPlanCode() {
    const plans = await this.database.platform().orm.public.Plan.all();
    const next =
      plans.reduce((highest, plan) => {
        const match = /^PLN-(\d+)$/.exec(plan.code);
        return match ? Math.max(highest, Number(match[1])) : highest;
      }, 0) + 1;
    return `PLN-${String(next).padStart(4, '0')}`;
  }

  async updatePlan(actor: AuthUser, id: string, body: Partial<PlanWriteDto>) {
    const current = await this.findPlan(id);
    if (!current) throw new NotFoundException('Plan not found');
    const plan = await this.database
      .platform()
      .orm.public.Plan.where({ id: current.id })
      .updateFirst({
        ...body,
        priceInr: body.priceInr === undefined ? undefined : money(body.priceInr),
        priceAnnualInr: body.priceAnnualInr === undefined ? undefined : money(body.priceAnnualInr),
      });
    if (!plan) throw new NotFoundException('Plan not found');
    await this.audit(actor, 'plans', 'update', `Updated plan ${plan.code}`);
    return plan;
  }

  async listTenants() {
    const tenants = await this.database
      .platform()
      .orm.public.Tenant.include('plan')
      .orderBy((tenant) => tenant.code.asc())
      .all();
    const detailed = [];
    for (const tenant of tenants) {
      const staff = await this.database.withTenant(tenant.id, (tx) =>
        tx.orm.public.Staff.where({ tenantId: tenant.id }).all(),
      );
      const admin = staff.find((person) => person.code === 'STF-0001') ?? staff[0];
      detailed.push({
        ...tenant,
        seatsUsed: staff.filter((person) => person.active).length,
        adminName: admin?.name ?? '',
        adminEmail: admin?.email ?? '',
        logins: staff.map((person) => ({
          id: person.code,
          name: person.name,
          email: person.email,
          role: 'Administrator' as const,
          active: person.active,
        })),
      });
    }
    return detailed;
  }

  listOperators() {
    return this.database.platform().orm.public.PlatformUser.select('id', 'code', 'name', 'email', 'active').all();
  }

  async catalog() {
    const [plans, tenants, operators, audit] = await Promise.all([
      this.listPlans(),
      this.listTenants(),
      this.listOperators(),
      this.listAudit(),
    ]);
    return { plans, tenants, operators, audit };
  }

  async createTenant(actor: AuthUser, body: TenantCreateDto) {
    const db = this.database.platform();
    if (await db.orm.public.Tenant.where({ slug: body.slug }).first()) {
      throw new ConflictException('Academy slug already exists');
    }
    const plan = await this.findPlan(body.planId);
    if (!plan) throw new NotFoundException('Plan not found');

    const count = await db.orm.public.Tenant.all();
    const tenant = await db.orm.public.Tenant.create({
      code: `TNT-${String(count.length + 1).padStart(4, '0')}`,
      name: body.name,
      slug: body.slug,
      planId: plan.id,
      status: body.status,
      startedOn: body.startedOn,
      trialEnds: body.trialEnds ?? null,
    });

    await this.database.withTenant(tenant.id, (tx) =>
      provisionTenantDesk(tx, {
        tenantId: tenant.id,
        name: tenant.name,
        adminName: body.adminName,
        adminEmail: body.adminEmail,
        adminPassword: body.adminPassword,
      }),
    );

    await this.audit(actor, 'tenants', 'create', `Created academy ${tenant.slug}`, tenant.id);
    return tenant;
  }

  async updateTenant(actor: AuthUser, id: string, body: TenantUpdateDto) {
    const current = await this.findTenant(id);
    if (!current) throw new NotFoundException('Academy not found');
    const plan = body.planId ? await this.findPlan(body.planId) : null;
    const tenant = await this.database.platform().orm.public.Tenant.where({ id: current.id }).updateFirst({
      ...body,
      planId: plan?.id ?? body.planId,
      cancelledAt: body.status === 'cancelled' ? new Date() : undefined,
    });
    if (!tenant) throw new NotFoundException('Academy not found');
    await this.audit(actor, 'tenants', 'update', `Updated academy ${tenant.slug}`, tenant.id);
    return tenant;
  }

  listAudit() {
    return this.database.platform().orm.public.PlatformAuditEvent.orderBy((event) => event.at.desc()).limit(200).all();
  }

  async startSupport(actor: AuthUser, tenantId: string) {
    const tenant = await this.findTenant(tenantId);
    if (!tenant) throw new NotFoundException('Academy not found');
    const operatorId = actor.id.replace('platform:', '');
    const session = await this.database.platform().orm.public.SupportSession.create({
      operatorId,
      tenantId: tenant.id,
    });
    await this.audit(actor, 'support', 'start', `Opened support for ${tenant.slug}`, tenant.id);
    await this.signInService.signIn(supportUserId(operatorId, tenant.id), { method: 'password' });
    return { session, tenant };
  }

  async endSupport(actor: AuthUser) {
    if (actor.kind !== 'support' || !actor.operatorId || !actor.tenantId) {
      throw new NotFoundException('No support session is open');
    }
    await this.database
      .platform()
      .orm.public.SupportSession.where({ operatorId: actor.operatorId, tenantId: actor.tenantId })
      .where((row) => row.endedAt.isNull())
      .updateAll({ endedAt: new Date() });
    await this.audit(
      { ...actor, id: `platform:${actor.operatorId}`, kind: 'platform' },
      'support',
      'end',
      `Closed support for ${actor.tenantSlug ?? actor.tenantId}`,
      actor.tenantId,
    );
    await this.signInService.signIn(`platform:${actor.operatorId}`, { method: 'password' });
    return { ended: true };
  }

  private findPlan(id: string) {
    const plans = this.database.platform().orm.public.Plan;
    return isUuid(id) ? plans.where({ id }).first() : plans.where({ code: id }).first();
  }

  private findTenant(id: string) {
    const tenants = this.database.platform().orm.public.Tenant;
    return isUuid(id) ? tenants.where({ id }).first() : tenants.where({ code: id }).first();
  }

  private audit(actor: AuthUser, module: string, action: string, detail: string, tenantId?: string) {
    return this.database.platform().orm.public.PlatformAuditEvent.create({
      actorId: actor.kind === 'platform' ? actor.id.replace('platform:', '') : actor.operatorId ?? null,
      actorName: actor.name,
      module,
      action,
      detail,
      tenantId: tenantId ?? null,
    });
  }
}
