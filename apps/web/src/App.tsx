import { AppShell } from './AppShell';
import { RecordPage } from './record/RecordPage';

const RECORD_ROUTE = /^\/patients\/([^/]+)\/record\/?$/;

export function App() {
  const match = RECORD_ROUTE.exec(window.location.pathname);
  return (
    <AppShell>
      {match ? <RecordPage patientId={decodeURIComponent(match[1])} /> : <p className="text-muted">Page not found.</p>}
    </AppShell>
  );
}
