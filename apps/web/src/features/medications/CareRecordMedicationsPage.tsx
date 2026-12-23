import { useEffect, useRef, useState } from 'react';
import { MedicationRow } from './MedicationRow';
import type { GetAccessToken, Prescription } from './medicationsApi';
import { NewPrescriptionDrawer } from './NewPrescriptionDrawer';
import { PrescriptionDetailDrawer } from './PrescriptionDetailDrawer';
import { useMedications } from './useMedications';

export interface CareRecordMedicationsPageProps {
  patientId: string;
  getAccessToken: GetAccessToken;
  /** From the Patient Profiles epic; the patient bar and copy omit what is not given. */
  patientName?: string;
  allergies?: string[];
}

export function CareRecordMedicationsPage({
  patientId,
  getAccessToken,
  patientName,
  allergies,
}: CareRecordMedicationsPageProps) {
  const { state, items, reload, prepend } = useMedications(patientId, getAccessToken);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<Prescription | null>(null);
  const [toast, setToast] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const onSaved = (prescription: Prescription) => {
    prepend(prescription);
    setAdding(false);
    setToast(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(false), 5000);
  };

  const newPrescription = (
    <button className="btn btn-primary" type="button" onClick={() => setAdding(true)}>
      New prescription
    </button>
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>Care record</h1>
          <div className="note-meta">{patientName ? `${patientName} · Medications` : 'Medications'}</div>
        </div>
        <div className="cluster">{newPrescription}</div>
      </div>

      {allergies && (
        <div className="patient-bar stack stack-sm">
          <span className="text-bold">Allergies on record</span>
          <span>{allergies.length > 0 ? allergies.join(', ') : 'None recorded'}</span>
        </div>
      )}

      {state === 'loading' && (
        <div className="stack" role="status" aria-busy="true">
          <span className="note-meta">Loading medications…</span>
          <div className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
          <div className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
          <div className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
        </div>
      )}

      {state === 'error' && (
        <div className="alert alert-danger" role="alert">
          <p className="text-bold" style={{ margin: 0 }}>
            Medications did not load.
          </p>
          <p style={{ margin: 0 }}>
            The medication service did not respond. Nothing was changed, and you cannot check interactions until it
            loads. Try again in a moment.
          </p>
          <div className="cluster" style={{ marginTop: 'var(--space-2)' }}>
            <button className="btn btn-secondary btn-sm" type="button" onClick={reload}>
              Retry
            </button>
          </div>
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <div className="empty-state">
          <p className="text-bold">No medications recorded{patientName ? ` for ${patientName}` : ''} yet.</p>
          <p className="text-muted">
            Record a prescription to start the medication list. The patient sees it in their medications as soon as
            you save.
          </p>
          {newPrescription}
        </div>
      )}

      {state === 'ready' && items.length > 0 && (
        <div className="stack">
          <div className="note-meta" role="status">
            {items.length} active {items.length === 1 ? 'medication' : 'medications'}
          </div>
          <div>
            {items.map((p) => (
              <MedicationRow key={p.id} prescription={p} onView={setViewing} />
            ))}
          </div>
        </div>
      )}

      {adding && (
        <NewPrescriptionDrawer
          patientId={patientId}
          patientName={patientName}
          getAccessToken={getAccessToken}
          onSaved={onSaved}
          onClose={() => setAdding(false)}
        />
      )}
      {viewing && <PrescriptionDetailDrawer prescription={viewing} onClose={() => setViewing(null)} />}
      {toast && (
        <div className="toast" role="status">
          <span>Prescription saved to the care record.</span>
        </div>
      )}
    </div>
  );
}
