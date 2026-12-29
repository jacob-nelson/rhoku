import 'dotenv/config';

import { db } from '../prisma/db.js';

describe('tenant row-level security', () => {
  it('hides another academy branch when app.tenant_id is set', async () => {
    const tenants = await db.orm.public.Tenant.all();
    if (tenants.length < 2) return;

    const [first, second] = tenants;
    const visible = await db.transaction(async (tx) => {
      await tx.query(
        tx.raw.sql`SELECT set_config('app.tenant_id', ${first.id}, true) AS tenant_id`
          .returnsRow({ tenant_id: 'pg/text@1' })
          .build(),
      );
      return tx.orm.public.Branch.all();
    });

    expect(visible.every((branch) => branch.tenantId === first.id)).toBe(true);
    expect(visible.some((branch) => branch.tenantId === second.id)).toBe(false);
  });
});
