import 'dotenv/config';

import { hashPassword } from './auth/passwords.js';
import { db } from './prisma/db.js';
import { provisionTenantDesk } from './platform/provision.js';

const DEMO_PASSWORD = 'demo1234';

const PLANS = [
  {
    code: 'PLN-0001',
    name: 'Desk',
    summary: 'Enquiries, admissions, expenses, and reports for a small academy.',
    modules: ['enquiries', 'admissions', 'expenses', 'reports', 'staff', 'audit'],
    staffSeats: 8,
    storageMb: 2048,
    csvExport: false,
    priceInr: '8000.00',
    billingPeriod: 'month' as const,
    named: false,
  },
  {
    code: 'PLN-0002',
    name: 'Desk Plus',
    summary: 'Adds internal placements, consultancy, and CSV export.',
    modules: ['enquiries', 'admissions', 'expenses', 'placements', 'consultancy', 'reports', 'staff', 'audit'],
    staffSeats: 20,
    storageMb: 10240,
    csvExport: true,
    priceInr: '15000.00',
    billingPeriod: 'month' as const,
    named: false,
  },
  {
    code: 'PLN-0003',
    name: 'Tech Masters agreement',
    summary: 'Named subscription for the first academy, on the signed commercial terms.',
    modules: ['enquiries', 'admissions', 'expenses', 'placements', 'consultancy', 'reports', 'staff', 'audit'],
    staffSeats: 25,
    storageMb: 20480,
    csvExport: true,
    priceInr: '25000.00',
    billingPeriod: 'month' as const,
    named: true,
  },
];

const STAFF = [
  { code: 'STF-0001', name: 'Anjali Menon', email: 'admin@gotechmasters.com', role: 'Administrator', kind: 'nonTeaching' as const },
  { code: 'STF-0002', name: 'Rahul Krishnan', email: 'admissions@gotechmasters.com', role: 'Admissions', kind: 'nonTeaching' as const },
  { code: 'STF-0003', name: 'Meera Nair', email: 'finance@gotechmasters.com', role: 'Finance', kind: 'nonTeaching' as const },
  { code: 'STF-0004', name: 'Sandeep Kumar', email: 'placement@gotechmasters.com', role: 'Placement', kind: 'nonTeaching' as const },
  { code: 'STF-0005', name: 'Lakshmi Pillai', email: 'management@gotechmasters.com', role: 'Management', kind: 'nonTeaching' as const },
];

async function seed() {
  for (const plan of PLANS) {
    const existing = await db.orm.public.Plan.where({ code: plan.code }).first();
    if (!existing) await db.orm.public.Plan.create(plan);
  }

  const platform = await db.orm.public.PlatformUser.where({ email: 'platform@rhoku.app' }).first();
  if (!platform) {
    await db.orm.public.PlatformUser.create({
      code: 'PLT-0001',
      name: 'Devika Rao',
      email: 'platform@rhoku.app',
      passwordHash: await hashPassword(DEMO_PASSWORD),
    });
  }

  const plan = await db.orm.public.Plan.where({ code: 'PLN-0003' }).first();
  if (!plan) throw new Error('Named plan missing');

  let tenant = await db.orm.public.Tenant.where({ slug: 'tech-masters' }).first();
  if (!tenant) {
    tenant = await db.orm.public.Tenant.create({
      code: 'TNT-0001',
      name: 'Tech Masters',
      slug: 'tech-masters',
      planId: plan.id,
      status: 'active',
      startedOn: '2026-11-07',
      reviewsEnabled: true,
    });
  }

  await db.transaction(async (tx) => {
    await tx.query(
      tx.raw.sql`SELECT set_config('app.tenant_id', ${tenant.id}, true) AS tenant_id`
        .returnsRow({ tenant_id: 'pg/text@1' })
        .build(),
    );

    const settings = await tx.orm.public.TenantSettings.where({ tenantId: tenant.id }).first();
    if (!settings) {
      await provisionTenantDesk(tx, {
        tenantId: tenant.id,
        name: tenant.name,
        adminName: 'Anjali Menon',
        adminEmail: 'admin@gotechmasters.com',
        adminPassword: DEMO_PASSWORD,
      });
    }

    const roles = await tx.orm.public.Role.where({ tenantId: tenant.id }).all();
    const branch = await tx.orm.public.Branch.where({ tenantId: tenant.id }).first();
    if (!branch) throw new Error('Main branch missing');

    for (const person of STAFF) {
      const existing = await tx.orm.public.Staff.where({ tenantId: tenant.id, email: person.email }).first();
      if (existing) continue;
      const role = roles.find((row) => row.key === person.role);
      if (!role) throw new Error(`Role ${person.role} missing`);
      const staff = await tx.orm.public.Staff.create({
        tenantId: tenant.id,
        code: person.code,
        name: person.name,
        email: person.email,
        passwordHash: await hashPassword(DEMO_PASSWORD),
        kind: person.kind,
        roleId: role.id,
        qualifications: [],
      });
      await tx.orm.public.StaffBranch.create({ tenantId: tenant.id, staffId: staff.id, branchId: branch.id });
    }

    let course = await tx.orm.public.Course.where({ tenantId: tenant.id, code: 'CRS-0001' }).first();
    if (!course) {
      const created = await tx.orm.public.Course.create({
        tenantId: tenant.id,
        code: 'CRS-0001',
        name: 'Software Testing',
        durationWeeks: 16,
        fee: '55000.00',
        summary: 'Manual testing, automation, and a placement track.',
        opensPlacement: true,
      });
      await tx.orm.public.Batch.create({
        tenantId: tenant.id,
        courseId: created.id,
        branchId: branch.id,
        code: 'BAT-0001',
        name: 'ST-Sep-2026',
        startsOn: '2026-09-01',
        endsOn: '2026-12-21',
        capacity: 24,
      });
      await tx.orm.public.SyllabusTopic.create({
        tenantId: tenant.id,
        courseId: created.id,
        title: 'Testing fundamentals and test design',
        hours: 24,
        position: 1,
      });
      const plan = await tx.orm.public.FeePlan.create({
        tenantId: tenant.id,
        courseId: created.id,
        name: 'Full payment in advance',
      });
      await tx.orm.public.FeePlanPart.create({
        tenantId: tenant.id,
        feePlanId: plan.id,
        label: 'On joining',
        percent: '100.00',
        dueOn: '2026-09-01',
        position: 1,
      });
      course = created;
    }

    if (course && !(await tx.orm.public.FeePlan.where({ tenantId: tenant.id, courseId: course.id }).first())) {
      const plan = await tx.orm.public.FeePlan.create({
        tenantId: tenant.id,
        courseId: course.id,
        name: 'Full payment in advance',
      });
      await tx.orm.public.FeePlanPart.create({
        tenantId: tenant.id,
        feePlanId: plan.id,
        label: 'On joining',
        percent: '100.00',
        dueOn: '2026-09-01',
        position: 1,
      });
    }
    if (course && !(await tx.orm.public.SyllabusTopic.where({ tenantId: tenant.id, courseId: course.id }).first())) {
      await tx.orm.public.SyllabusTopic.create({
        tenantId: tenant.id,
        courseId: course.id,
        title: 'Testing fundamentals and test design',
        hours: 24,
        position: 1,
      });
    }

    await tx.orm.public.CodeSequence.where({ tenantId: tenant.id, kind: 'staff' }).updateFirst({ nextValue: 6 });
    const sequences = [
      ['student', 1],
      ['enquiry', 1001],
      ['admission', 1],
      ['expense', 1],
      ['placement', 1],
      ['consultancy', 1],
      ['course', 2],
      ['batch', 2],
      ['assessment', 1],
      ['ledger', 1],
      ['receipt', 1],
    ] as const;
    for (const [kind, nextValue] of sequences) {
      const existing = await tx.orm.public.CodeSequence.where({ tenantId: tenant.id, kind }).first();
      if (!existing) await tx.orm.public.CodeSequence.create({ tenantId: tenant.id, kind, nextValue });
    }
  });

  const northstarPlan = await db.orm.public.Plan.where({ code: 'PLN-0001' }).first();
  if (northstarPlan && !(await db.orm.public.Tenant.where({ slug: 'northstar' }).first())) {
    const northstar = await db.orm.public.Tenant.create({
      code: 'TNT-0002',
      name: 'Northstar Academy',
      slug: 'northstar',
      planId: northstarPlan.id,
      status: 'trial',
      startedOn: '2026-12-08',
      trialEnds: '2027-01-12',
    });
    await db.transaction(async (tx) => {
      await tx.query(
        tx.raw.sql`SELECT set_config('app.tenant_id', ${northstar.id}, true) AS tenant_id`
          .returnsRow({ tenant_id: 'pg/text@1' })
          .build(),
      );
      await provisionTenantDesk(tx, {
        tenantId: northstar.id,
        name: northstar.name,
        adminName: 'Nisha Thomas',
        adminEmail: 'nisha@northstar.example',
        adminPassword: DEMO_PASSWORD,
      });
    });
  }

  console.log('Seeded plans, platform admin, Tech Masters, and Northstar Academy.');
}

await seed();
await db.close();
