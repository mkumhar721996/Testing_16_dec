import type { Session } from './auth/session';
import { CareRecordPage } from './care-record/CareRecordPage';

interface Props {
  /** Supplied by sign-in (Identity epic); without one only the home page renders. */
  session?: Session;
  path?: string;
}

const CARE_RECORD_PATH = /^\/patients\/([^/]+)\/care-record\/?$/;

export function App({ session, path = window.location.pathname }: Props) {
  const patientId = CARE_RECORD_PATH.exec(path)?.[1];
  if (session && patientId) {
    return (
      <main className="mx-auto max-w-3xl p-4">
        <CareRecordPage patientId={decodeURIComponent(patientId)} session={session} />
      </main>
    );
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  );
}
