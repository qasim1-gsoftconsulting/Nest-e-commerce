#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/55b3c0d469e1d12c68ff6a6883f352ac226e27fcba4be47ef37ecfadac81f014/contract.js';
import endContract from '../../snapshots/55b3c0d469e1d12c68ff6a6883f352ac226e27fcba4be47ef37ecfadac81f014/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/9c8b1f60795e607b2bebe8951ede994bf93764903bd0cd53be433ed93862937b/contract.js';
import startContract from '../../snapshots/9c8b1f60795e607b2bebe8951ede994bf93764903bd0cd53be433ed93862937b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations():Migration<Start,End>['operations'] {
    return [this.setNotNull({ schema: 'public', table: 'Product', column: 'sku' })];
  }
}

MigrationCLI.run(import.meta.url, M);
