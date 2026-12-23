import { useCallback, useEffect, useState } from 'react';
import { GetAccessToken, listMedications, Prescription } from './medicationsApi';

export type MedicationsState = 'loading' | 'error' | 'ready';

export function useMedications(patientId: string, getAccessToken: GetAccessToken) {
  const [state, setState] = useState<MedicationsState>('loading');
  const [items, setItems] = useState<Prescription[]>([]);

  const load = useCallback(() => {
    let current = true;
    setState('loading');
    listMedications(patientId, getAccessToken).then(
      (list) => {
        if (!current) return;
        setItems(list);
        setState('ready');
      },
      () => current && setState('error'),
    );
    return () => {
      current = false;
    };
  }, [patientId, getAccessToken]);

  useEffect(() => load(), [load]);

  const prepend = useCallback((p: Prescription) => setItems((list) => [p, ...list]), []);

  return { state, items, reload: load, prepend };
}
