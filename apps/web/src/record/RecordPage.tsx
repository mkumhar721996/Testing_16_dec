import { useState } from 'react';
import { EditDrawer } from './EditDrawer';
import { formatDate, formatDateTime } from './format';
import { ConflictAlert, PatientNotice, ReviewFlagAlert, SavedAlert } from './RecordAlerts';
import { RecordSections } from './RecordSections';
import { DeniedState, ErrorAlert, LoadingState } from './states';
import { useHealthRecord } from './useHealthRecord';

export function RecordPage({ patientId }: { patientId: string }) {
  const { state, notice, save, reload, retry } = useHealthRecord(patientId);
  const [editing, setEditing] = useState(false);

  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'denied') return <DeniedState />;
  if (state.status === 'error') return <ErrorAlert onRetry={retry} />;

  const { record } = state;
  const { profile } = record.sections;
  const isPatient = record.viewerRole === 'patient';
  const canEdit = record.editableSections.includes('profile');

  return (
    <div className="stack">
      <div className="rec-head">
        <div className="stack-sm">
          <h1 style={{ margin: 0 }}>
            {profile.firstName} {profile.lastName}
          </h1>
          <div className="rec-meta">
            {record.mrn} · Born {formatDate(profile.dateOfBirth)} · Record version {record.version} · Last saved{' '}
            {formatDateTime(record.lastSavedAt)} by {record.lastSavedBy}
          </div>
        </div>
        <div className="cluster">
          {isPatient && <span className="badge badge-success">Your record</span>}
          {canEdit && (
            <button className="btn btn-primary" type="button" onClick={() => setEditing(true)}>
              {isPatient ? 'Edit contact details' : 'Edit record'}
            </button>
          )}
        </div>
      </div>

      {isPatient ? <PatientNotice /> : <ReviewFlagAlert flagged={Boolean(record.reviewFlag)} />}
      {notice === 'saved' && <SavedAlert version={record.version} />}
      {notice === 'conflict' && <ConflictAlert onReload={reload} />}

      <RecordSections record={record} />

      {editing && (
        <EditDrawer
          // A fresh form per version so reopening shows the latest saved values.
          key={record.version}
          record={record}
          onSave={save}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
