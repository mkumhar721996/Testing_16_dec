import { MedicationsPage } from './medications/MedicationsPage';
import { SessionProvider, type Session } from './session/session';
import { AppShell } from './shell/AppShell';

// Placeholder until Auth0 sign-in lands: a token can be supplied for local runs.
const session: Session = {
  getAccessToken: async () => import.meta.env.VITE_DEV_ACCESS_TOKEN ?? '',
  subject: '',
};

export function App() {
  return (
    <SessionProvider value={session}>
      <AppShell>
        <MedicationsPage />
      </AppShell>
    </SessionProvider>
  );
}
