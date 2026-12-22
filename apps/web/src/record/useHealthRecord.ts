import { useCallback, useEffect, useState } from 'react';
import { ApiError, fetchRecord, type HealthRecord, type RecordChanges, saveRecord } from './api';

export type RecordState =
  | { status: 'loading' }
  | { status: 'ready'; record: HealthRecord }
  | { status: 'denied' }
  | { status: 'error' };

export type Notice = 'saved' | 'conflict' | null;

export function useHealthRecord(patientId: string) {
  const [state, setState] = useState<RecordState>({ status: 'loading' });
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      setState({ status: 'ready', record: await fetchRecord(patientId) });
    } catch (err) {
      setState({ status: err instanceof ApiError && (err.status === 403 || err.status === 401) ? 'denied' : 'error' });
    }
  }, [patientId]);

  useEffect(() => {
    setState({ status: 'loading' });
    setNotice(null);
    void load();
  }, [load]);

  /** Refetches after an error or a refused save. */
  const reload = useCallback(async () => {
    setNotice(null);
    await load();
  }, [load]);

  const retry = useCallback(async () => {
    setState({ status: 'loading' });
    await load();
  }, [load]);

  const save = useCallback(
    async (changes: RecordChanges): Promise<'saved' | 'conflict' | 'error'> => {
      if (state.status !== 'ready') return 'error';
      try {
        const result = await saveRecord(patientId, state.record.version, changes);
        if (result.kind === 'conflict') {
          setNotice('conflict');
          return 'conflict';
        }
        setState({ status: 'ready', record: result.record });
        setNotice('saved');
        return 'saved';
      } catch {
        return 'error';
      }
    },
    [patientId, state],
  );

  return { state, notice, save, reload, retry };
}
