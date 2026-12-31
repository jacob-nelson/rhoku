#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/909c02d75552d331704d032dfefee21a46b119be6d959bbd390a3ca446492fd0/contract';
import startContract from '../../snapshots/909c02d75552d331704d032dfefee21a46b119be6d959bbd390a3ca446492fd0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b860c64c2f1a541077464b9086e37e99679e6f149e304fe086d28b83c136ac6e/contract';
import endContract from '../../snapshots/b860c64c2f1a541077464b9086e37e99679e6f149e304fe086d28b83c136ac6e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ledger_entries',
        constraint: 'ledger_entries_kind_check_37ce4c72',
      }),
      this.addColumn({
        schema: 'public',
        table: 'admissions',
        column: col('clearByDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'admissions',
        column: col('feePlanType', 'text', {
          notNull: true,
          default: lit('fixedInstalments'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ledger_entries',
        column: col('reference', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'admissions',
        column: 'feeStatementToken',
        type: 'text',
        temporaryDefault: sql`gen_random_uuid()::text`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'admissions',
        constraint: 'admissions_feePlanType_check_80f90ca3',
        expression: sql`"feePlanType" IN ('oneTime', 'fixedInstalments', 'flexible')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'admissions',
        constraint: 'admissions_feeStatementToken_key',
        columns: ['feeStatementToken'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ledger_entries',
        constraint: 'ledger_entries_kind_check_1f1df56c',
        expression: sql`"kind" IN ('charge', 'discount', 'payment', 'refund', 'adjustment')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
