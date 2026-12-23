import { useState } from 'react';
import { MedicationDrawer } from './MedicationDrawer';
import { MedicationRow } from './MedicationRow';
import type { MedicationList } from './medicationsApi';
import { useMedications } from './useMedications';

export function MedicationsPage() {
  const { state, reload } = useMedications();
  const [openId, setOpenId] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);

  const data = state.status === 'ready' ? state.data : null;
  const opened = data?.medications.find((m) => m.id === openId);

  return (
    <div className="stack">
      <div>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>My medications</h1>
        {data && (
          <div className="note-meta">
            {data.patient.name}, {data.patient.mrn}
          </div>
        )}
      </div>

      {state.status === 'loading' && (
        <div className="stack" role="status" aria-busy="true">
          <span className="note-meta">Loading your medications…</span>
          <div className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
          <div className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
          <div className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
        </div>
      )}

      {state.status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <p className="text-bold" style={{ margin: 0 }}>
            Your medications did not load.
          </p>
          <p style={{ margin: 0 }}>
            The medications service did not respond. Nothing has been changed. Try again in a moment.
          </p>
          <div className="cluster" style={{ marginTop: 'var(--space-2)' }}>
            <button className="btn btn-secondary btn-sm" type="button" onClick={reload}>
              Retry
            </button>
          </div>
        </div>
      )}

      {state.status === 'ready' && (!data || data.medications.length === 0) && (
        <div className="empty-state">
          <p className="text-bold">No medications are recorded.</p>
          <p className="text-muted">
            When a doctor prescribes a medication, it appears here with its dose and how often to take it. Questions
            about a medicine you take? Contact your clinic.
          </p>
          <button className="btn btn-secondary" type="button">
            Contact clinic
          </button>
        </div>
      )}

      {data && data.medications.length > 0 && (
        <MedicationListView
          data={data}
          refused={refused}
          onDismissRefusal={() => setRefused(false)}
          onOpen={setOpenId}
        />
      )}

      {opened && (
        <MedicationDrawer
          medication={opened}
          onClose={() => setOpenId(null)}
          onRequestChange={() => {
            setOpenId(null);
            setRefused(true);
          }}
        />
      )}
    </div>
  );
}

function MedicationListView({
  data,
  refused,
  onDismissRefusal,
  onOpen,
}: {
  data: MedicationList;
  refused: boolean;
  onDismissRefusal: () => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="stack">
      {refused ? (
        <div className="alert alert-danger" role="alert">
          <p className="text-bold" style={{ margin: 0 }}>
            Change not made.
          </p>
          <p style={{ margin: 0 }}>
            You cannot add, change or remove medications. Only your prescriber can update this list. Your medications
            are unchanged.
          </p>
          <div className="cluster" style={{ marginTop: 'var(--space-2)' }}>
            <button className="btn btn-secondary btn-sm" type="button" onClick={onDismissRefusal}>
              Back to my medications
            </button>
            <button className="btn btn-ghost btn-sm" type="button">
              Contact clinic
            </button>
          </div>
        </div>
      ) : data.patient.relationship === 'caregiver' ? (
        <div className="patient-bar stack stack-sm">
          <span className="text-bold">
            You are viewing {data.patient.name}&apos;s medications as her caregiver.
          </span>
          <span className="note-meta">You can view this list but not change it.</span>
        </div>
      ) : (
        <div className="alert alert-info" role="note">
          <p style={{ margin: 0 }}>
            Your medication list is read-only. To add, change or stop a medication, contact your clinic.
          </p>
        </div>
      )}
      <div className="note-meta" role="status">
        {data.medications.length} current medications
      </div>
      <div>
        {data.medications.map((medication) => (
          <MedicationRow key={medication.id} medication={medication} onOpen={() => onOpen(medication.id)} />
        ))}
      </div>
    </div>
  );
}
