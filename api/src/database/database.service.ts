import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';

import { db, type Database, type Transaction } from '../prisma/db.js';
import { forceTenantRls } from './force-rls.js';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  readonly client: Database = db;

  async onModuleInit() {
    const forced = await forceTenantRls();
    this.logger.log(`Forced row-level security on ${forced} tenant tables`);
  }

  async onModuleDestroy() {
    await this.client.close();
  }

  platform() {
    return this.client;
  }

  async withTenant<T>(tenantId: string, fn: (tx: Transaction) => PromiseLike<T>): Promise<T> {
    return this.client.transaction(async (tx) => {
      await tx.query(
        tx.raw.sql`SELECT set_config('app.tenant_id', ${tenantId}, true) AS tenant_id`
          .returnsRow({ tenant_id: 'pg/text@1' })
          .build(),
      );
      return await fn(tx);
    });
  }
}
