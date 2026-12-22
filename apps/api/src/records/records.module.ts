import { Logger, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { InMemoryPatientRecordRepository } from './in-memory-patient-record.repository';
import { PATIENT_RECORD_REPOSITORY } from './patient-record.repository';
import { PgPatientRecordRepository } from './pg-patient-record.repository';
import { DenyAllPrincipalResolver, PRINCIPAL_RESOLVER, PrincipalGuard } from './principal.guard';
import { DenyAllRecordAccessPolicy, RECORD_ACCESS_POLICY } from './record-access.policy';
import { CARE_SOURCE, DOCUMENTS_SOURCE, EmptySectionSource } from './record-section-source';
import { RecordsController } from './records.controller';
import { RecordsService } from './records.service';

@Module({
  controllers: [RecordsController],
  providers: [
    RecordsService,
    PrincipalGuard,
    {
      provide: PATIENT_RECORD_REPOSITORY,
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (url) return new PgPatientRecordRepository(new Pool({ connectionString: url }));
        new Logger('RecordsModule').warn('DATABASE_URL is not set: patient records are kept in memory only.');
        return new InMemoryPatientRecordRepository();
      },
    },
    { provide: PRINCIPAL_RESOLVER, useClass: DenyAllPrincipalResolver },
    { provide: RECORD_ACCESS_POLICY, useClass: DenyAllRecordAccessPolicy },
    { provide: DOCUMENTS_SOURCE, useClass: EmptySectionSource },
    { provide: CARE_SOURCE, useClass: EmptySectionSource },
  ],
})
export class RecordsModule {}
