import { Inject, Injectable } from '@nestjs/common';
import { NotificationPort, PatientNotice } from './notification.port';
import { PRIVACY_REQUEST_REPOSITORY, PrivacyRequestRepository } from './privacy-request.repository';

/** Records the notice on the request so the patient sees it in their request list. */
@Injectable()
export class InAppNotification implements NotificationPort {
  readonly sent: (PatientNotice & { patientId: string })[] = [];

  constructor(
    @Inject(PRIVACY_REQUEST_REPOSITORY) private readonly requests: PrivacyRequestRepository,
  ) {}

  async notifyPatient(patientId: string, notice: PatientNotice): Promise<void> {
    const request = await this.requests.findByReference(notice.reference);
    if (request) {
      request.notices.push({ sentAt: new Date(), kind: notice.kind, newDueAt: notice.newDueAt });
      await this.requests.save(request);
    }
    this.sent.push({ patientId, ...notice });
  }
}
