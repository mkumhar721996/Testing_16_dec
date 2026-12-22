import { Inject, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { AuthGuard } from './auth.guard';
import { CLOCK, systemClock } from './clock';
import { DocumentCrypto } from './document-crypto';
import { DOCUMENT_REPOSITORY } from './document.repository';
import { DocumentsController } from './documents.controller';
import { DOCUMENT_CRYPTO, DocumentsService } from './documents.service';
import { PgDocumentRepository } from './pg-document.repository';
import { DenyAllRecordAccess, RECORD_ACCESS } from './record-access';

const PG_POOL = Symbol('PG_POOL');
const PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;

@Module({
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    AuthGuard,
    { provide: CLOCK, useValue: systemClock },
    {
      provide: PG_POOL,
      useFactory: () => {
        if (!process.env.DATABASE_URL) {
          throw new Error('DATABASE_URL is not set');
        }
        return new Pool({ connectionString: process.env.DATABASE_URL });
      },
    },
    { provide: DOCUMENT_CRYPTO, useFactory: () => DocumentCrypto.fromEnv(process.env) },
    { provide: DOCUMENT_REPOSITORY, useFactory: (pool: Pool) => new PgDocumentRepository(pool), inject: [PG_POOL] },
    // Deny by default until the record stories supply the real access rules.
    { provide: RECORD_ACCESS, useClass: DenyAllRecordAccess },
  ],
})
export class DocumentsModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly documents: DocumentsService,
    @Inject(PG_POOL) private readonly pool: Pool,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      this.documents.purgeExpired().catch((error) => console.error('Document purge failed', error));
    }, PURGE_INTERVAL_MS);
    this.timer.unref();
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.timer);
    await this.pool.end();
  }
}
