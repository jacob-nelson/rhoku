#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b10830e2f0a790aa71692e592cdbb88dfd0ce359f145c5e801116f81aa12eec4/contract';
import endContract from '../../snapshots/b10830e2f0a790aa71692e592cdbb88dfd0ce359f145c5e801116f81aa12eec4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cd8faddbec77493d6ad5286d402f3639348df07b334b9397693531b4bde2b46e/contract';
import startContract from '../../snapshots/cd8faddbec77493d6ad5286d402f3639348df07b334b9397693531b4bde2b46e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({
        schema: 'public',
        table: 'plans',
        column: 'storageMb',
        to: 'storageGb',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
