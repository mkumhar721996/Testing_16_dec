import { Module } from '@nestjs/common';
import { InMemoryTargetRangeStore } from './in-memory-target-range.store';
import { ALERT_SENDER, PATIENT_ASSIGNMENTS, TARGET_RANGE_STORE } from './target-range.types';
import { TargetRangesService } from './target-ranges.service';

// PATIENT_ASSIGNMENTS (Identity, Roles & Access) and ALERT_SENDER (Notifications &
// Messaging) are placeholders until those items deliver real adapters.
@Module({
  providers: [
    TargetRangesService,
    { provide: TARGET_RANGE_STORE, useClass: InMemoryTargetRangeStore },
    {
      provide: PATIENT_ASSIGNMENTS,
      useValue: {
        isAssigned: async () => false,
        clinicianIdsFor: async () => [],
      },
    },
    { provide: ALERT_SENDER, useValue: { send: async () => undefined } },
  ],
  exports: [TargetRangesService],
})
export class TargetRangesModule {}
