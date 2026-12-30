#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/68bde0ce25ceea7f63de04df0e09076e620a9f83cc76d674f490275e48d21ac1/contract';
import startContract from '../../snapshots/68bde0ce25ceea7f63de04df0e09076e620a9f83cc76d674f490275e48d21ac1/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/6c9dd83c453034581d5c2167da52efd16c838bddbcb9a278cfa7dafad75b4c73/contract';
import endContract from '../../snapshots/6c9dd83c453034581d5c2167da52efd16c838bddbcb9a278cfa7dafad75b4c73/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db, contract } = postgres({ contract: contractFromJson<End>(endContract) });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'plans',
        constraint: 'plans_billingPeriod_check_bf9ccbf7',
      }),
      this.dropColumn({ schema: 'public', table: 'plans', column: 'billingPeriod' }),
      this.addColumn({
        schema: 'public',
        table: 'plans',
        column: col('priceAnnualInr', 'numeric(12,2)', {
          codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 12, scale: 2 } },
        }),
      }),
      this.dataTransform(contract, 'backfill-plans-priceAnnualInr', {
        backfillsColumn: { schema: 'public', table: 'plans', column: 'priceAnnualInr' },
        check: () => db.public.plans.select('id').where((f, fns) => fns.eq(f.priceAnnualInr, null)).limit(1),
        run: [
          () => db.public.plans.update({ priceAnnualInr: '96000.00' }).where((f, fns) => fns.eq(f.code, 'PLN-0001')),
          () => db.public.plans.update({ priceAnnualInr: '180000.00' }).where((f, fns) => fns.eq(f.code, 'PLN-0002')),
          () => db.public.plans.update({ priceAnnualInr: '300000.00' }).where((f, fns) => fns.eq(f.code, 'PLN-0003')),
          () => db.public.plans.update({ priceAnnualInr: '144000.00' }).where((f, fns) => fns.eq(f.code, 'PLN-0004')),
        ],
      }),
      this.setNotNull({ schema: 'public', table: 'plans', column: 'priceAnnualInr' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
