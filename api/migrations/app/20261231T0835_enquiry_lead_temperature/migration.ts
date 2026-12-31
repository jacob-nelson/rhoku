#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/6c9dd83c453034581d5c2167da52efd16c838bddbcb9a278cfa7dafad75b4c73/contract';
import startContract from '../../snapshots/6c9dd83c453034581d5c2167da52efd16c838bddbcb9a278cfa7dafad75b4c73/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/909c02d75552d331704d032dfefee21a46b119be6d959bbd390a3ca446492fd0/contract';
import endContract from '../../snapshots/909c02d75552d331704d032dfefee21a46b119be6d959bbd390a3ca446492fd0/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'enquiry_temp_history',
        columns: [
          col('actorName', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('actorStaffId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('changedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('enquiryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('note', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('temperature', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tenantId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['tenantId', 'id']),
          checkExpression(
            'enquiry_temp_history_temperature_check_b6b92d95',
            sql`"temperature" IN ('hot', 'warm', 'cold')`,
          ),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'enquiries',
        column: col('lastActivityAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'enquiries',
        column: col('nextFollowUpAt', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'enquiries',
        column: col('temperature', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'enquiries',
        column: col('temperatureNote', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'enquiries',
        column: col('temperatureUpdatedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'tenant_settings',
        column: 'leadTemperatureSettings',
        type: 'jsonb',
        temporaryDefault: sql`'{}'::jsonb`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'enquiries',
        constraint: 'enquiries_temperature_check_b6b92d95',
        expression: sql`"temperature" IN ('hot', 'warm', 'cold')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'enquiries',
        index: 'enquiries_tenantId_temperature_nextFollowUpAt_idx_1df2630f',
        columns: ['tenantId', 'temperature', 'nextFollowUpAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'enquiry_temp_history',
        index: 'enquiry_temp_history_tenantId_enquiryId_changedAt_idx_0b972bfc',
        columns: ['tenantId', 'enquiryId', 'changedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'enquiry_temp_history',
        index: 'enquiry_temp_history_tenantId_enquiryId_idx_974b46fe',
        columns: ['tenantId', 'enquiryId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'enquiry_temp_history',
        foreignKey: {
          name: 'enquiry_temp_history_tenantId_enquiryId_fkey',
          columns: ['tenantId', 'enquiryId'],
          references: { schema: 'public', table: 'enquiries', columns: ['tenantId', 'id'] },
        },
      }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'enquiry_temp_history' }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'enquiry_temp_history',
        policy: {
          naming: { kind: 'wire', prefix: 'enquiry_temp_history_tenant_isolation', hash: 'a7651617' },
          tableName: 'enquiry_temp_history',
          namespaceId: 'public',
          operation: 'all',
          roles: [],
          using: sql`"tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid`,
          withCheck: sql`"tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid`,
          permissive: true,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
