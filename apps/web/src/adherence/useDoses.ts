import { useCallback, useEffect, useState } from 'react';
import { ApiError, Dose, getDoses, markDose, MarkValue } from './api';
import { dayOffset } from './dates';

export const LOCKED_MESSAGE = "Can't mark this dose: its day has passed.";
const SAVE_FAILED_MESSAGE = "Couldn't save your mark. Check your connection and try again.";

interface DosesState {
  status: 'loading' | 'error' | 'ready';
  today: Dose[];
  yesterday: Dose[];
}

export function useDoses() {
  const [state, setState] = useState<DosesState>({ status: 'loading', today: [], yesterday: [] });
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async (quiet: boolean) => {
    if (!quiet) setState((s) => ({ ...s, status: 'loading' }));
    try {
      const [today, yesterday] = await Promise.all([getDoses(dayOffset(0)), getDoses(dayOffset(-1))]);
      setState({ status: 'ready', today, yesterday });
    } catch {
      setState((s) => ({ ...s, status: 'error' }));
    }
  }, []);

  useEffect(() => {
    void refresh(false);
  }, [refresh]);

  const mark = useCallback(
    async (dose: Dose, value: MarkValue) => {
      if (!dose.markable) {
        setMessage(LOCKED_MESSAGE);
        return;
      }
      if (dose.mark === value) return;
      try {
        await markDose(dose.id, value);
        setMessage(`${dose.name} at ${dose.scheduledTime} marked ${value}.`);
      } catch (err) {
        setMessage(err instanceof ApiError && err.status === 409 ? LOCKED_MESSAGE : SAVE_FAILED_MESSAGE);
      }
      await refresh(true);
    },
    [refresh],
  );

  return {
    ...state,
    message,
    dismissMessage: () => setMessage(null),
    retry: () => void refresh(false),
    mark,
    showLocked: () => setMessage(LOCKED_MESSAGE),
  };
}
