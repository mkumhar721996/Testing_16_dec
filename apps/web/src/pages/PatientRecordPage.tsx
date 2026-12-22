import { useCallback, useState } from 'react';
import { RecordChangedError, RefusedError, ValidationError } from '../api/errors';
import { patientsApi, type PatientsApi } from '../api/patientsApi';
import { DetailCards } from '../components/DetailCards';
import { EditDrawer } from '../components/EditDrawer';
import { EXPORT_DELETE_REFUSED, LOAD_ERROR_TITLE, PageAlert } from '../components/ProfileAlerts';
import { useLoadedPatient } from '../hooks/useLoadedPatient';
import {
  displayValue,
  EDITABLE_FIELDS,
  FIELD_LABELS,
  fullName,
  type EditableField,
  type PatientChanges,
} from '../types/patient';

interface Conflict {
  error: RecordChangedError;
  attempted: PatientChanges;
}

type Notice = { kind: 'refused' } | { kind: 'failed' } | null;

const MENU_ACTIONS = [
  { id: 'export', label: 'Export patient data' },
  { id: 'delete', label: 'Delete patient data' },
] as const;

const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function PatientRecordPage({ id, api = patientsApi }: { id: string; api?: PatientsApi }) {
  const load = useCallback(() => api.getById(id), [api, id]);
  const { state, reload, replace } = useLoadedPatient(load);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function save(version: number, changes: PatientChanges) {
    if (Object.keys(changes).length === 0) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      replace(await api.update(id, version, changes));
      setNotice(null);
      setEditing(false);
    } catch (error) {
      if (error instanceof ValidationError) {
        setFieldErrors(error.errors);
      } else if (error instanceof RecordChangedError) {
        setConflict({ error, attempted: changes });
        setEditing(false);
      } else {
        setNotice({ kind: error instanceof RefusedError ? 'refused' : 'failed' });
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  }

  async function runAction(actionId: (typeof MENU_ACTIONS)[number]['id']) {
    setMenuOpen(false);
    try {
      await (actionId === 'export' ? api.exportData(id) : api.deleteData(id));
      setNotice(null);
    } catch (error) {
      setNotice({ kind: error instanceof RefusedError ? 'refused' : 'failed' });
    }
  }

  async function reloadRecord() {
    setConflict(null);
    await reload();
  }

  if (state.status === 'loading') {
    return (
      <div className="stack" aria-busy="true">
        <div className="two">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="alert alert-danger" role="alert">
        <strong>{LOAD_ERROR_TITLE.replace('your profile', 'this record')}</strong> Check your
        connection and try again.
        <div>
          <button className="btn btn-secondary btn-sm" type="button" onClick={() => void reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const patient = state.patient;
  const attemptedFields = conflict
    ? EDITABLE_FIELDS.filter((f): f is EditableField => conflict.attempted[f] !== undefined)
    : [];

  return (
    <div className="stack">
      <div className="cluster cluster-between">
        <div className="cluster">
          <h1>{fullName(patient)}</h1>
          {patient.reviewFlag ? <span className="badge">Marked for review</span> : null}
        </div>
        <div className="cluster">
          <button
            className="btn btn-secondary"
            type="button"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            More actions
          </button>
          {conflict ? null : (
            <button className="btn btn-primary" type="button" onClick={() => setEditing(true)}>
              Edit details
            </button>
          )}
        </div>
      </div>

      {menuOpen ? (
        <div className="menu" role="menu">
          {MENU_ACTIONS.map((action) => (
            <button
              key={action.id}
              className="btn btn-ghost"
              type="button"
              role="menuitem"
              onClick={() => void runAction(action.id)}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}

      {notice?.kind === 'refused' ? (
        <PageAlert kind="danger" title="Request refused.">
          {EXPORT_DELETE_REFUSED} Ask an administrator to do this.
        </PageAlert>
      ) : null}
      {notice?.kind === 'failed' ? (
        <PageAlert kind="danger" title="We couldn't complete that request.">
          Try again later.
        </PageAlert>
      ) : null}

      {conflict ? (
        <>
          <PageAlert kind="warning" title="This record changed while you were editing.">
            {conflict.error.changedBy ?? 'Someone else'} saved a change at{' '}
            {timeOf(conflict.error.changedAt)}. Your change was not saved. Reload the record to see
            it, then re-enter yours.
          </PageAlert>
          <section className="card stack">
            <h2 className="card-title">
              {attemptedFields.length === 1 ? FIELD_LABELS[attemptedFields[0]] : 'Your unsaved changes'}
            </h2>
            {attemptedFields.map((field) => (
              <div key={field} className="stack">
                {attemptedFields.length > 1 ? <p className="field-hint">{FIELD_LABELS[field]}</p> : null}
                <div className="diff">
                  <span>Saved by {conflict.error.changedBy ?? 'someone else'}</span>
                  <strong>{displayValue(field, conflict.error.current[field])}</strong>
                  <span>Your unsaved change</span>
                  <strong>{displayValue(field, conflict.attempted[field] ?? '')}</strong>
                </div>
              </div>
            ))}
            <div className="cluster">
              <button className="btn btn-primary" type="button" onClick={() => void reloadRecord()}>
                Reload record
              </button>
              <button className="btn btn-secondary" type="button" disabled>
                Save changes
              </button>
            </div>
            <p className="field-hint">Saving is switched off until you reload.</p>
          </section>
        </>
      ) : (
        <>
          {patient.reviewFlag ? (
            <PageAlert kind="warning" title="Possible duplicate.">
              Another record has the same first name, last name and date of birth. A staff member
              should review before treating this record as the only one.
            </PageAlert>
          ) : null}
          <DetailCards patient={patient} />
        </>
      )}

      {editing ? (
        <EditDrawer
          title="Edit patient details"
          patient={patient}
          saving={saving}
          fieldErrors={fieldErrors}
          onSave={(changes) => void save(patient.version, changes)}
          onCancel={() => {
            setEditing(false);
            setFieldErrors({});
          }}
        />
      ) : null}
    </div>
  );
}
