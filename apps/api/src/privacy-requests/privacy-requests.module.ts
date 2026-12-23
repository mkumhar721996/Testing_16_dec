import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { InAppNotification } from './in-app-notification';
import { InMemoryPrivacyRequestRepository } from './in-memory-privacy-request.repository';
import { InMemoryRecordContent } from './in-memory-record-content';
import { NOTIFICATION, NotificationPort } from './notification.port';
import { PRIVACY_REQUEST_REPOSITORY, PrivacyRequestRepository } from './privacy-request.repository';
import { PrivacyRequestsController } from './privacy-requests.controller';
import { Clock, PrivacyRequestsService } from './privacy-requests.service';
import { RecordDataController } from './record-data.controller';
import { RECORD_CONTENT, RecordContentPort } from './record-content.port';

const CLOCK = Symbol('CLOCK');

@Module({
  imports: [AuthModule],
  controllers: [PrivacyRequestsController, RecordDataController],
  providers: [
    { provide: PRIVACY_REQUEST_REPOSITORY, useClass: InMemoryPrivacyRequestRepository },
    // Replaced by the real record adapter once the record stories (031-034) land.
    { provide: RECORD_CONTENT, useClass: InMemoryRecordContent },
    { provide: NOTIFICATION, useClass: InAppNotification },
    { provide: CLOCK, useValue: { now: () => new Date() } satisfies Clock },
    {
      provide: PrivacyRequestsService,
      inject: [PRIVACY_REQUEST_REPOSITORY, RECORD_CONTENT, NOTIFICATION, CLOCK],
      useFactory: (
        repo: PrivacyRequestRepository,
        content: RecordContentPort,
        notifications: NotificationPort,
        clock: Clock,
      ) => new PrivacyRequestsService(repo, content, notifications, clock),
    },
  ],
})
export class PrivacyRequestsModule {}
