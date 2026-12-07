
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { db } from './db.js';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
    readonly db = db;
  async onModuleInit() {
    await db.connect();
    console.log('Database connected successfully');
  }

  async onModuleDestroy() {
    await db.close();
  }
}
