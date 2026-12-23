import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '../auth/session';
import { ApiError, createApi } from './api';
import { formatDate } from './format';
import { HistoryDrawer } from './HistoryDrawer';
import { NoteDrawer } from './NoteDrawer';
import type { NoteContent, NoteView, PatientView } from './types';
import { VisitNoteRow } from './VisitNoteRow';

interface Props {
  patientId: string;
  session: Session;
  apiUrl?: string;
}

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'admin'; patient: PatientView }
  | { kind: 'ready'; patient: PatientView; notes: NoteView[] };

type Drawer = { kind: 'new' } | { kind: 'edit'; note: NoteView } | { kind: 'history'; note: NoteView } | null;

export function CareRecordPage({ patientId, session, apiUrl = import.meta.env.VITE_API_URL ?? '' }: Props) {
  const { getAccessToken } = session;
  const api = useMemo(() => createApi(apiUrl, getAccessToken), [apiUrl, getAccessToken]);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<'refused' | 'failed' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const isDoctor = session.role === 'doctor';

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const { patient, notes } = await api.getCareRecord(patientId);
      setState({ kind: 'ready', patient, notes });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403 && session.role === 'admin') {
        try {
          setState({ kind: 'admin', patient: await api.getPatient(patientId) });
          return;
        } catch {
          // fall through to the error state
        }
      }
      setState({ kind: 'error' });
    }
  }, [api, patientId, session.role]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  function closeDrawer() {
    setDrawer(null);
    setSaveError(null);
  }

  async function save(content: NoteContent) {
    if (drawer?.kind !== 'new' && drawer?.kind !== 'edit') return;
    setSaving(true);
    setSaveError(null);
    try {
      if (drawer.kind === 'new') await api.createNote(patientId, content);
      else await api.updateNote(drawer.note.id, content);
      const name = state.kind === 'ready' ? state.patient.name : '';
      setToast(drawer.kind === 'new' ? `Visit note saved to ${name}’s care record` : 'Visit note updated');
      closeDrawer();
      await load();
    } catch (error) {
      setSaveError(error instanceof ApiError && error.status === 403 ? 'refused' : 'failed');
    } finally {
      setSaving(false);
    }
  }

  if (state.kind === 'loading') {
    return (
      <div className="stack" role="status" aria-busy="true">
        <span className="note-meta">Loading visit notes…</span>
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  }

  if (state.kind === 'error') {
    return (
      <div className="alert alert-danger" role="alert">
        <p className="text-bold">Visit notes did not load.</p>
        <p>The care record service did not respond. Your other notes are safe. Try again.</p>
        <div className="cluster">
          <button className="btn btn-secondary btn-sm" type="button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { patient } = state;
  const born = formatDate(patient.dateOfBirth);
  const recordButton = (
    <button className="btn btn-primary" type="button" onClick={() => setDrawer({ kind: 'new' })}>
      Record visit note
    </button>
  );

  if (state.kind === 'admin') {
    return (
      <div className="stack">
        <div>
          <h1 className="text-xl">{patient.name}</h1>
          <div className="note-meta">
            MRN {patient.mrn}, born {born}
          </div>
        </div>
        <div className="alert alert-info" role="status">
          <p className="text-bold">Visit notes and diagnoses are not shown to admins.</p>
          <p>Only the patient and their doctors can see the clinical record.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="cluster cluster-between">
        <div>
          <h1 className="text-xl">{isDoctor ? patient.name : 'My care record'}</h1>
          <div className="note-meta">
            {isDoctor ? `MRN ${patient.mrn}, born ${born}` : `${patient.name}, MRN ${patient.mrn}`}
          </div>
        </div>
        {isDoctor && recordButton}
      </div>

      {state.notes.length === 0 ? (
        <div className="empty-state">
          {isDoctor ? (
            <>
              <p className="text-bold">No visit notes for {patient.name} yet.</p>
              <p className="text-muted">Record the first visit note. Diagnoses are optional.</p>
              {recordButton}
            </>
          ) : (
            <>
              <p className="text-bold">No visit notes yet.</p>
              <p className="text-muted">After a visit, your doctor's note and diagnoses appear here.</p>
            </>
          )}
        </div>
      ) : (
        <div>
          {isDoctor ? (
            <h2 className="text-lg">Visit notes and diagnoses</h2>
          ) : (
            <p className="note-meta">Only your own notes are shown. Health records are kept for 30 years.</p>
          )}
          {state.notes.map((note) => (
            <VisitNoteRow
              key={note.id}
              note={note}
              onEdit={(n) => setDrawer({ kind: 'edit', note: n })}
              onHistory={(n) => setDrawer({ kind: 'history', note: n })}
            />
          ))}
        </div>
      )}

      {(drawer?.kind === 'new' || drawer?.kind === 'edit') && (
        <NoteDrawer
          mode={drawer.kind}
          initial={drawer.kind === 'edit' ? { text: drawer.note.text, diagnoses: drawer.note.diagnoses } : undefined}
          saving={saving}
          saveError={saveError}
          onSave={(content) => void save(content)}
          onClose={closeDrawer}
        />
      )}
      {drawer?.kind === 'history' && <HistoryDrawer note={drawer.note} api={api} onClose={closeDrawer} />}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
