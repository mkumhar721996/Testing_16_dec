import type { Medication } from './medicationsApi';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-09-02' -> '2 Sep 2026' (fixed month names so the text does not vary with the ICU version). */
function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function MedicationDrawer({
  medication,
  onClose,
  onRequestChange,
}: {
  medication: Medication;
  onClose: () => void;
  onRequestChange: () => void;
}) {
  const since = medication.startedOn ? formatDate(medication.startedOn) : undefined;
  const prescribedBy = [medication.prescriber, since].filter(Boolean).join(', ');
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="med-title">
        <div className="drawer-head">
          <h2 id="med-title" style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
            {medication.name}
          </h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Close medication" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="drawer-body stack">
          <dl className="detail-grid">
            <dt>Dose</dt>
            <dd className="text-bold">{medication.dose}</dd>
            <dt>Frequency</dt>
            <dd className="text-bold">{medication.frequency}</dd>
            {medication.purpose && (
              <>
                <dt>Used for</dt>
                <dd>{medication.purpose}</dd>
              </>
            )}
            {prescribedBy && (
              <>
                <dt>Prescribed by</dt>
                <dd>{prescribedBy}</dd>
              </>
            )}
          </dl>
          {medication.instructions && (
            <div className="patient-bar stack stack-sm">
              <span className="text-bold">Instructions</span>
              <p style={{ margin: 0 }}>{medication.instructions}</p>
            </div>
          )}
        </div>
        <div className="drawer-foot">
          <button className="btn btn-ghost" type="button" onClick={onRequestChange}>
            Request a change
          </button>
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
