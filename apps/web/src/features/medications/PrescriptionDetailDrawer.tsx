import { formatDate } from './MedicationRow';
import type { Prescription } from './medicationsApi';
import { useReturnFocus } from './useReturnFocus';

interface PrescriptionDetailDrawerProps {
  prescription: Prescription;
  onClose: () => void;
}

export function PrescriptionDetailDrawer({ prescription: p, onClose }: PrescriptionDetailDrawerProps) {
  useReturnFocus();
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="view-title">
        <div className="drawer-head">
          <h2 id="view-title" style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
            Prescription
          </h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Close prescription" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="drawer-body stack">
          <div>
            <div className="text-bold" style={{ fontSize: 'var(--font-size-lg)' }}>
              {p.medication}
            </div>
            <span className="badge badge-success">Active</span>
          </div>
          <dl className="stack stack-sm" style={{ margin: 0 }}>
            <Detail term="Dose" value={p.dose} />
            <Detail term="Frequency" value={p.frequency} />
            <Detail term="Started" value={formatDate(p.startedAt)} />
            <Detail term="Prescribed by" value={p.prescriberName} />
            <Detail term="Instructions" value={p.instructions || 'None recorded'} />
          </dl>
          <p className="note-meta" style={{ margin: 0 }}>
            Record only. This prescription is part of the medication list and is not sent to a pharmacy.
          </p>
        </div>
        <div className="drawer-foot">
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt className="note-meta">{term}</dt>
      <dd style={{ margin: 0 }}>{value}</dd>
    </div>
  );
}
