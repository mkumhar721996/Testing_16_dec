import { PrivacyRequestsPage } from './PrivacyRequestsPage';
import { RecordDataActionsPage } from './RecordDataActionsPage';
import { RequestQueuePage } from './RequestQueuePage';

export const PRIVACY_HASH = '#/privacy';

/** Hash routes: #/privacy (patient), #/privacy/queue (admin), #/privacy/record/<patientId>. */
export function PrivacyRoutes({ hash }: { hash: string }) {
  const [, , page, patientId] = hash.split('/');
  if (page === 'queue') return <RequestQueuePage />;
  if (page === 'record' && patientId) {
    return <RecordDataActionsPage patientId={decodeURIComponent(patientId)} />;
  }
  return <PrivacyRequestsPage />;
}
