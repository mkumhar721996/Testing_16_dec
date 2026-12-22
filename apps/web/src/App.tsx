import { useEffect, useState } from 'react';
import { PRIVACY_HASH, PrivacyRoutes } from './privacy/PrivacyRoutes';

export function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  if (hash.startsWith(PRIVACY_HASH)) {
    return (
      <main className="app-main">
        <PrivacyRoutes hash={hash} />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  );
}
