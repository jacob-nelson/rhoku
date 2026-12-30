#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/68bde0ce25ceea7f63de04df0e09076e620a9f83cc76d674f490275e48d21ac1/contract';
import endContract from '../../snapshots/68bde0ce25ceea7f63de04df0e09076e620a9f83cc76d674f490275e48d21ac1/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b10830e2f0a790aa71692e592cdbb88dfd0ce359f145c5e801116f81aa12eec4/contract';
import startContract from '../../snapshots/b10830e2f0a790aa71692e592cdbb88dfd0ce359f145c5e801116f81aa12eec4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db, contract } = postgres({ contract: contractFromJson<End>(endContract) });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dataTransform(contract, 'convert-plan-storage-mb-to-gb', {
        check: () => db.public.plans.select('id').where((f, fns) => fns.gte(f.storageGb, 1024)).limit(1),
        run: [
          () => db.public.plans.update({ storageGb: 2 }).where((f, fns) => fns.eq(f.storageGb, 2048)),
          () => db.public.plans.update({ storageGb: 10 }).where((f, fns) => fns.eq(f.storageGb, 10240)),
          () => db.public.plans.update({ storageGb: 20 }).where((f, fns) => fns.eq(f.storageGb, 20480)),
        ],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'plans',
        constraint: 'storageGbPositive_b1f35055',
        expression: sql`"storageGb" > 0`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
