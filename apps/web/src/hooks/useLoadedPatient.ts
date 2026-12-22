import { useCallback, useEffect, useState } from 'react';
import type { Patient } from '../types/patient';

export type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; patient: Patient };

/** Loads a patient and lets the page replace it after a save or reload. */
export function useLoadedPatient(load: () => Promise<Patient>) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', patient: await load() });
    } catch {
      setState({ status: 'error' });
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const replace = useCallback(
    (patient: Patient) => setState({ status: 'ready', patient }),
    [],
  );

  return { state, reload, replace };
}
