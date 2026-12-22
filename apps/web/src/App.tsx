import { useEffect, useState } from 'react';
import { ClinicalBackgroundPage } from './clinical-background/ClinicalBackgroundPage';

const CLINICAL_BACKGROUND_ROUTE = /^#\/patients\/([^/]+)\/clinical-background$/;

// Sign-in is a separate item; until it exists the app has no token to give.
const noSignIn = async (): Promise<string> => {
  throw new Error('Sign-in is not available yet');
};

export function App({ getAccessToken = noSignIn }: { getAccessToken?: () => Promise<string> }) {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const match = CLINICAL_BACKGROUND_ROUTE.exec(hash);
  if (match) {
    return (
      <main className="mx-auto max-w-[var(--size-content-max)] p-[var(--space-4)]">
        <ClinicalBackgroundPage patientId={decodeURIComponent(match[1])} getAccessToken={getAccessToken} />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  );
}
