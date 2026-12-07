#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/5fcd64ec3e168e05fd3a9e7e057b9e8e3f3791fb1b2664fe2464fd2b09395e56/contract.js';
import endContract from '../../snapshots/5fcd64ec3e168e05fd3a9e7e057b9e8e3f3791fb1b2664fe2464fd2b09395e56/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/bc1b2571364a48288b899caec626ef2100d0200f5e5a3e9169b9495d3a55b6ff/contract.js';
import startContract from '../../snapshots/bc1b2571364a48288b899caec626ef2100d0200f5e5a3e9169b9495d3a55b6ff/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations():Migration<Start,End>['operations'] {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('resetPasswordExpiresAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('resetPasswordTokenHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
