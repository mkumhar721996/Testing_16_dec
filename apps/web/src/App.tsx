import { CareRecordMedicationsPage } from './features/medications/CareRecordMedicationsPage';
import type { GetAccessToken } from './features/medications/medicationsApi';
import { MyMedicationsPage } from './features/medications/MyMedicationsPage';

interface AppProps {
  /** Supplied by the sign-in of the Identity epic; until then requests carry no token. */
  getAccessToken?: GetAccessToken;
}

const noToken: GetAccessToken = async () => '';

export function App({ getAccessToken = noToken }: AppProps) {
  const path = window.location.pathname;
  const careRecord = path.match(/^\/patients\/([^/]+)\/medications\/?$/);

  if (careRecord) {
    return (
      <main className="stack" style={{ padding: 'var(--space-3)' }}>
        <CareRecordMedicationsPage patientId={decodeURIComponent(careRecord[1])} getAccessToken={getAccessToken} />
      </main>
    );
  }

  if (path === '/my-medications') {
    // The patient id comes from the signed-in patient; until Identity provides it, a query parameter stands in.
    const patientId = new URLSearchParams(window.location.search).get('patientId') ?? '';
    return (
      <main className="stack" style={{ padding: 'var(--space-3)' }}>
        <MyMedicationsPage patientId={patientId} getAccessToken={getAccessToken} />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  );
}
