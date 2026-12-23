import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';

/** Thin wrapper over a pg Pool, created on the first query so startup needs no DATABASE_URL. */
@Injectable()
export class Database implements OnModuleDestroy {
  private pool?: Pool;

  async query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
    if (!this.pool) {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) throw new Error('DATABASE_URL must be set');
      this.pool = new Pool({ connectionString });
    }
    return (await this.pool.query<T>(text, params)).rows;
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
    this.pool = undefined;
  }
}
