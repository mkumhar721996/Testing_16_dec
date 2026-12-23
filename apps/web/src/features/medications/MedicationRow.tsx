import type { Prescription } from './medicationsApi';

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

interface MedicationRowProps {
  prescription: Prescription;
  /** Omitted on the patient's own list, which has no View control. */
  onView?: (prescription: Prescription) => void;
}

export function MedicationRow({ prescription: p, onView }: MedicationRowProps) {
  return (
    <div className="note-row">
      <div className="med-row">
        <div>
          <div className="med-name">{p.medication}</div>
          <div className="note-meta">Prescribed by {p.prescriberName}</div>
        </div>
        <div>
          <div>{p.dose}</div>
          <div className="note-meta">{p.frequency}</div>
        </div>
        <div>{formatDate(p.startedAt)}</div>
        <div>
          <span className="badge badge-success">Active</span>
        </div>
        {onView ? (
          <button
            className="btn btn-secondary btn-sm"
            type="button"
            aria-label={`View prescription for ${p.medication}`}
            onClick={() => onView(p)}
          >
            View
          </button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
