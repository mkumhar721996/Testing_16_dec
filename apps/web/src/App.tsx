import { RecordDocuments } from './documents/RecordDocuments';

const DOCUMENTS_PATH = /^\/patients\/([^/]+)\/documents$/;

export function App() {
  const match = DOCUMENTS_PATH.exec(window.location.pathname);
  if (match) {
    return (
      <main className="page">
        <RecordDocuments patientId={decodeURIComponent(match[1])} />
      </main>
    );
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  );
}
