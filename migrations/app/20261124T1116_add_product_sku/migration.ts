#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7192be4590f837d8dc8a2295af5954377a575a4e663d613f1fab8692818daabb/contract.js';
import startContract from '../../snapshots/7192be4590f837d8dc8a2295af5954377a575a4e663d613f1fab8692818daabb/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/9c8b1f60795e607b2bebe8951ede994bf93764903bd0cd53be433ed93862937b/contract.js';
import endContract from '../../snapshots/9c8b1f60795e607b2bebe8951ede994bf93764903bd0cd53be433ed93862937b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations():Migration<Start,End>['operations'] {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Product',
        column: col('sku', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Product',
        constraint: 'Product_sku_key',
        columns: ['sku'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
