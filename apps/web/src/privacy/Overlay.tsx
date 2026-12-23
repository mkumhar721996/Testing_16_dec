import { ReactNode } from 'react';

interface OverlayProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

/** Right-hand drawer for creating something while the page stays visible. */
export function Drawer({ label, onClose, children }: OverlayProps) {
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" aria-label={label}>
        {children}
      </aside>
    </>
  );
}

/** Blocking dialog, only for confirming a consequential action. */
export function Modal({ label, onClose, children }: OverlayProps) {
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </>
  );
}
