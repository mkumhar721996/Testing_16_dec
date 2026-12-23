import { useState } from 'react';
import { AvailabilityPage } from './availability/AvailabilityPage';
import { Session } from './availability/availabilityClient';
import { sessionFromEnv } from './session';

export function App({ session = sessionFromEnv() }: { session?: Session }) {
  const [showAvailability, setShowAvailability] = useState(false);

  if (showAvailability && session) return <AvailabilityPage session={session} />;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
      <button type="button" className="btn btn-primary" onClick={() => setShowAvailability(true)}>
        Availability
      </button>
      {showAvailability && !session && (
        <p role="alert" className="alert alert-warning">
          Sign in to open availability.
        </p>
      )}
    </main>
  );
}
