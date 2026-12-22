import type { ReactNode } from 'react';

interface AlertProps {
  kind: 'success' | 'warning' | 'danger' | 'info';
  title: string;
  children?: ReactNode;
}

/** Persistent page feedback; errors and warnings interrupt (role=alert), the rest are polite. */
export function PageAlert({ kind, title, children }: AlertProps) {
  const urgent = kind === 'danger' || kind === 'warning';
  return (
    <div className={`alert alert-${kind}`} role={urgent ? 'alert' : 'status'}>
      <strong>{title}</strong>
      {children ? <> {children}</> : null}
    </div>
  );
}

export const LOAD_ERROR_TITLE = "We couldn't load your profile.";
export const EXPORT_DELETE_REFUSED =
  "Only an administrator can export or delete a patient's demographics or contact details.";
