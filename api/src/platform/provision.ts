import type { Transaction } from '../prisma/db.js';
import { DEFAULT_LEAD_TEMPERATURE_SETTINGS } from '../academy/lead-temperature.js';
import { DEFAULT_MATRIX, MODULES, ROLE_KEYS } from '../academy/permissions.js';
import { hashPassword } from '../auth/passwords.js';

export async function provisionTenantDesk(
  tx: Transaction,
  input: {
    tenantId: string;
    name: string;
    adminName: string;
    adminEmail: string;
    adminPassword: string;
  },
) {
  await tx.orm.public.TenantSettings.create({
    tenantId: input.tenantId,
    name: input.name,
    tagline: 'Academy desk',
    colours: {},
    reminderDays: [7, 3, 1],
    messageTemplates: {},
    leadTemperatureSettings: DEFAULT_LEAD_TEMPERATURE_SETTINGS,
    exportRoleKeys: ['Administrator', 'Finance', 'Management'],
    feeRules: {},
  });

  const branch = await tx.orm.public.Branch.create({
    tenantId: input.tenantId,
    name: 'Main',
  });

  const roles = [];
  for (const key of ROLE_KEYS) {
    const role = await tx.orm.public.Role.create({
      tenantId: input.tenantId,
      key,
      name: key,
      system: true,
    });
    roles.push(role);
    for (const module of MODULES) {
      await tx.orm.public.RolePermission.create({
        tenantId: input.tenantId,
        roleId: role.id,
        module,
        level: DEFAULT_MATRIX[key][module],
      });
    }
  }

  const administrator = roles.find((role) => role.key === 'Administrator');
  if (!administrator) throw new Error('Administrator role was not created');

  const staff = await tx.orm.public.Staff.create({
    tenantId: input.tenantId,
    code: 'STF-0001',
    name: input.adminName,
    email: input.adminEmail.trim().toLowerCase(),
    passwordHash: await hashPassword(input.adminPassword),
    kind: 'nonTeaching',
    roleId: administrator.id,
    qualifications: [],
  });

  await tx.orm.public.StaffBranch.create({
    tenantId: input.tenantId,
    staffId: staff.id,
    branchId: branch.id,
  });

  await tx.orm.public.CodeSequence.create({ tenantId: input.tenantId, kind: 'staff', nextValue: 2 });

  return { branch, staff };
}
