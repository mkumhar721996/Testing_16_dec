import type { Medication } from './medicationsApi';

export function MedicationRow({ medication, onOpen }: { medication: Medication; onOpen: () => void }) {
  return (
    <div className="note-row">
      <div className="med-row">
        <div>
          <div className="text-bold">{medication.name}</div>
          {medication.purpose && <div className="note-meta">{medication.purpose}</div>}
        </div>
        <div className="med-dose">{medication.dose}</div>
        <div>{medication.frequency}</div>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          aria-label={`View details for ${medication.name}`}
          onClick={onOpen}
        >
          View details
        </button>
      </div>
    </div>
  );
}
