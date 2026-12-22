import { useEffect, useState, type ReactNode } from 'react';
import { AppShell } from './components/AppShell';
import { MyProfilePage } from './pages/MyProfilePage';
import { NewPatientPage } from './pages/NewPatientPage';
import { PatientRecordPage } from './pages/PatientRecordPage';

function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  );
}

function routeFor(hash: string): ReactNode {
  if (hash === '#/profile') return <MyProfilePage />;
  if (hash === '#/patients/new') return <NewPatientPage />;
  const record = /^#\/patients\/([^/]+)$/.exec(hash);
  if (record) return <PatientRecordPage key={record[1]} id={decodeURIComponent(record[1])} />;
  return null;
}

export function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const page = routeFor(hash);
  return page ? <AppShell>{page}</AppShell> : <Home />;
}
