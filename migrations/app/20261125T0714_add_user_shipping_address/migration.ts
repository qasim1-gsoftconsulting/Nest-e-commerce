#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/55b3c0d469e1d12c68ff6a6883f352ac226e27fcba4be47ef37ecfadac81f014/contract.js';
import startContract from '../../snapshots/55b3c0d469e1d12c68ff6a6883f352ac226e27fcba4be47ef37ecfadac81f014/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bc1b2571364a48288b899caec626ef2100d0200f5e5a3e9169b9495d3a55b6ff/contract.js';
import endContract from '../../snapshots/bc1b2571364a48288b899caec626ef2100d0200f5e5a3e9169b9495d3a55b6ff/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations():Migration<Start,End>['operations'] {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('shippingAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
