import { useEffect } from 'react';

/** Remembers the element focused when a drawer opens and focuses it again on close. */
export function useReturnFocus(): void {
  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    return () => trigger?.focus();
  }, []);
}
