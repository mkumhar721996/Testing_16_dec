import { Global, Inject, Injectable, Module, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';

/** The pool connects lazily, so building it needs no running database. */
const poolProvider = {
  provide: Pool,
  useFactory: (): Pool => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString && process.env.NODE_ENV !== 'test') {
      throw new Error('DATABASE_URL is not set');
    }
    return new Pool({ connectionString });
  },
};

@Injectable()
class PoolShutdown implements OnApplicationShutdown {
  constructor(@Inject(Pool) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [poolProvider, PoolShutdown],
  exports: [Pool],
})
export class DatabaseModule {}
