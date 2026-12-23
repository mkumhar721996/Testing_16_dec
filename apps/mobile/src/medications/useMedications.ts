import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../session/session';
import { fetchMedications, fetchPatients, type MedicationList } from './medicationsApi';

export type MedicationsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: MedicationList | null };

/** Loads the medications of the first patient the signed-in user may view. `data` is null when there is none. */
export function useMedications(): { state: MedicationsState; reload: () => void } {
  const session = useSession();
  const [state, setState] = useState<MedicationsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    (async () => {
      const token = await session.getAccessToken();
      const [patient] = await fetchPatients(token);
      const data = patient ? await fetchMedications(patient.id, token) : null;
      if (!cancelled) setState({ status: 'ready', data });
    })().catch(() => {
      if (!cancelled) setState({ status: 'error' });
    });
    return () => {
      cancelled = true;
    };
  }, [session, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
}
