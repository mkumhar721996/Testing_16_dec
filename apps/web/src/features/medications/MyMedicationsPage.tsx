import { useEffect, useState } from 'react';
import { MedicationRow } from './MedicationRow';
import { ApiError, GetAccessToken, PrescriptionInput, savePrescription } from './medicationsApi';
import { useMedications } from './useMedications';

export interface MyMedicationsPageProps {
  patientId: string;
  getAccessToken: GetAccessToken;
  /** A prescription the signed-in user tried to record; the API decides, and refuses a patient. */
  attempt?: PrescriptionInput;
}

export function MyMedicationsPage({ patientId, getAccessToken, attempt }: MyMedicationsPageProps) {
  const { state, items, reload } = useMedications(patientId, getAccessToken);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    if (!attempt) return;
    savePrescription(patientId, attempt, false, getAccessToken).catch((error) => {
      if (error instanceof ApiError && error.httpStatus === 403) setRefused(true);
    });
  }, [attempt, patientId, getAccessToken]);

  const contactClinic = (
    <button className="btn btn-secondary" type="button">
      Contact clinic
    </button>
  );

  return (
    <div className="stack">
      <h1 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>My medications</h1>

      {refused && (
        <div className="alert alert-danger" role="alert">
          <p className="text-bold" style={{ margin: 0 }}>
            Prescription not recorded.
          </p>
          <p style={{ margin: 0 }}>Only doctors can record prescriptions. Your medication list was not changed.</p>
          <div className="cluster" style={{ marginTop: 'var(--space-2)' }}>
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => setRefused(false)}>
              Back to my medications
            </button>
          </div>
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
          <p style={{ margin: 0 }}>Nothing was changed. Try again in a moment.</p>
          <div className="cluster" style={{ marginTop: 'var(--space-2)' }}>
            <button className="btn btn-secondary btn-sm" type="button" onClick={reload}>
              Retry
            </button>
          </div>
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <div className="empty-state">
          <p className="text-bold">No medications recorded.</p>
          <p className="text-muted">
            When your doctor prescribes a medication, it appears here. Questions? Contact your clinic.
          </p>
          {contactClinic}
        </div>
      )}

      {state === 'ready' && items.length > 0 && (
        <div className="stack">
          <div className="alert alert-info" role="note">
            <p style={{ margin: 0 }}>Your doctor records your prescriptions. To change one, contact your clinic.</p>
          </div>
          <div className="note-meta" role="status">
            {items.length} {items.length === 1 ? 'medication' : 'medications'}
          </div>
          <div>
            {items.map((p) => (
              <MedicationRow key={p.id} prescription={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
