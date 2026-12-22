import { useCallback, useState } from 'react';
import { RecordChangedError, RefusedError, ValidationError } from '../api/errors';
import { patientsApi, type PatientsApi } from '../api/patientsApi';
import { DetailCards } from '../components/DetailCards';
import { EditDrawer } from '../components/EditDrawer';
import { LOAD_ERROR_TITLE, PageAlert } from '../components/ProfileAlerts';
import { useLoadedPatient } from '../hooks/useLoadedPatient';
import {
  displayValue,
  FIELD_LABELS,
  type EditableField,
  type PatientChanges,
} from '../types/patient';

type Notice =
  | { kind: 'saved'; field: EditableField; value: string }
  | { kind: 'refused' }
  | { kind: 'changed' }
  | { kind: 'failed' }
  | null;

export function MyProfilePage({ api = patientsApi }: { api?: PatientsApi }) {
  const load = useCallback(() => api.getMe(), [api]);
  const { state, reload, replace } = useLoadedPatient(load);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function save(version: number, changes: PatientChanges) {
    if (Object.keys(changes).length === 0) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      const saved = await api.updateMe(version, changes);
      const field = Object.keys(changes)[0] as EditableField | undefined;
      replace(saved);
      setNotice(field ? { kind: 'saved', field, value: displayValue(field, saved[field]) } : null);
      setEditing(false);
    } catch (error) {
      if (error instanceof ValidationError) {
        setFieldErrors(error.errors);
      } else if (error instanceof RefusedError) {
        setNotice({ kind: 'refused' });
        setEditing(false);
      } else if (error instanceof RecordChangedError) {
        replace(error.current);
        setNotice({ kind: 'changed' });
        setEditing(false);
      } else {
        setNotice({ kind: 'failed' });
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <div className="cluster cluster-between">
        <div>
          <h1>My profile</h1>
          <p className="field-hint">
            Keep these details current so your record starts from the right basics.
          </p>
        </div>
        {state.status === 'ready' ? (
          <button className="btn btn-primary" type="button" onClick={() => setEditing(true)}>
            Edit my details
          </button>
        ) : null}
      </div>

      {state.status === 'loading' ? (
        <div className="two" aria-busy="true">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : null}

      {state.status === 'error' ? (
        <div className="alert alert-danger" role="alert">
          <strong>{LOAD_ERROR_TITLE}</strong> Check your connection and try again.
          <div>
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => void reload()}>
              Retry
            </button>
          </div>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>
          {notice?.kind === 'saved' ? (
            <PageAlert kind="success" title="Profile saved.">
              Your {FIELD_LABELS[notice.field].toLowerCase()} now shows {notice.value}.
            </PageAlert>
          ) : null}
          {notice?.kind === 'refused' ? (
            <PageAlert kind="danger" title="Edit refused.">
              You can only change your own details. Nothing was changed.
            </PageAlert>
          ) : null}
          {notice?.kind === 'changed' ? (
            <PageAlert kind="warning" title="Your profile changed while you were editing.">
              It has been reloaded. Enter your change again.
            </PageAlert>
          ) : null}
          {notice?.kind === 'failed' ? (
            <PageAlert kind="danger" title="We couldn't save your changes.">
              Check your connection and try again.
            </PageAlert>
          ) : null}
          <DetailCards patient={state.patient} />
          <p className="field-hint">
            You can only change your own details. To request a copy or deletion of your data,
            contact an administrator.
          </p>
          {editing ? (
            <EditDrawer
              title="Edit my details"
              patient={state.patient}
              saving={saving}
              fieldErrors={fieldErrors}
              onSave={(changes) => void save(state.patient.version, changes)}
              onCancel={() => {
                setEditing(false);
                setFieldErrors({});
              }}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
