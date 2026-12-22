import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from './api';
import { ApiError } from './api';
import { EntryDrawer } from './EntryDrawer';
import type { EntryValues } from './EntryDrawer';
import { EntrySection } from './EntrySection';
import { SECTIONS } from './types';
import type { ClinicalBackgroundRecord, Entry, StaleRecordBody } from './types';
import './clinical-background.css';

export interface ClinicalBackgroundPageProps {
  patientId: string;
  getAccessToken: () => Promise<string>;
  baseUrl?: string;
}

type LoadState = 'loading' | 'error' | 'no-access' | 'ready';
type Refusal = 'export' | 'delete';

const REFUSAL_COPY: Record<Refusal, [string, string]> = {
  export: [
    'Export refused.',
    'Only an admin can export a patient’s medical history, allergies or conditions. Ask an admin to run the export.',
  ],
  delete: [
    'Deletion refused.',
    'Only an admin can delete a patient’s medical history, allergies or conditions. The entry is still on the record.',
  ],
};

const TOAST_MS = 4000;

const timeOf = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) : null;

export function ClinicalBackgroundPage({ patientId, getAccessToken, baseUrl }: ClinicalBackgroundPageProps) {
  const config = useMemo(
    () => ({ baseUrl: baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '', getAccessToken }),
    [baseUrl, getAccessToken],
  );
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [record, setRecord] = useState<ClinicalBackgroundRecord | null>(null);
  const [drawer, setDrawer] = useState<{ entry: Entry | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<StaleRecordBody | null>(null);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const refusalRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (showSkeleton: boolean) => {
      if (showSkeleton) setLoadState('loading');
      try {
        setRecord(await api.getRecord(config, patientId));
        setLoadState('ready');
      } catch (error) {
        const status = error instanceof ApiError ? error.status : 0;
        setLoadState(status === 403 || status === 404 ? 'no-access' : 'error');
      }
    },
    [config, patientId],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    if (refusal) refusalRef.current?.focus();
  }, [refusal]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (loadState === 'loading') {
    return (
      <div className="stack page" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 'var(--size-control-lg)' }} />
        ))}
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <div className="stack page">
        <div className="alert alert-danger" role="alert">
          <div className="stack stack-sm">
            <span>
              <strong>We couldn't load the clinical background.</strong> The rest of the record is still available.
              Check your connection and try again.
            </span>
            <div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load(true)}>
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadState === 'no-access' || !record) {
    return (
      <div className="stack page">
        <div className="alert alert-danger" role="alert">
          <span>
            <strong>You can't see this record.</strong> You don't have access to this patient's record, so no entries
            are shown. Ask the care team to give you access.
          </span>
        </div>
        <div className="empty-state">
          <h3>No entries to show</h3>
          <p>Medical history, allergies and conditions are hidden when you don't have access to the record.</p>
        </div>
      </div>
    );
  }

  const { permissions } = record;
  const showActions = permissions.canEdit || permissions.canExport;
  const role = permissions.canEdit ? 'a clinician' : permissions.canExport ? 'an admin' : 'the patient';
  const count = record.entries.length;
  const title = record.patientDisplayName
    ? `${record.patientDisplayName}: medical history, allergies and conditions`
    : 'Medical history, allergies and conditions';

  const openDrawer = (entry: Entry | null) => {
    setSaveError(null);
    setDrawer({ entry });
  };

  const save = async (values: EntryValues) => {
    const editing = drawer?.entry ?? null;
    setSaving(true);
    setSaveError(null);
    const body = { ...values, expectedVersion: record.version };
    try {
      if (editing) await api.updateEntry(config, patientId, editing.id, body);
      else await api.addEntry(config, patientId, body);
      setDrawer(null);
      setConflict(null);
      setToast(editing ? 'Entry updated' : 'Entry added');
      await load(false);
    } catch (error) {
      const stale = error instanceof ApiError ? error.stale : null;
      if (stale) {
        setDrawer(null);
        setConflict(stale);
      } else {
        setSaveError("We couldn't save the entry. Check the details and try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const exportEntries = async () => {
    try {
      const data = await api.exportEntries(config, patientId);
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'clinical-background.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) setRefusal('export');
      else setSaveError("We couldn't export the entries. Try again.");
    }
  };

  const deleteEntry = async (entry: Entry) => {
    if (permissions.canDelete && !window.confirm(`Delete ${entry.name}? It will no longer be shown on the record.`)) {
      return;
    }
    try {
      await api.deleteEntry(config, patientId, entry.id);
      setToast('Entry deleted');
      await load(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) setRefusal('delete');
      else setSaveError("We couldn't delete the entry. Try again.");
    }
  };

  const conflictTime = timeOf(conflict?.lastUpdatedAt ?? null);

  return (
    <div className="stack page">
      <div>
        <p className="field-hint">Patient record</p>
        <h1>{title}</h1>
      </div>

      {conflict && (
        <div className="alert alert-danger" role="alert">
          <div className="stack stack-sm">
            <span>
              <strong>Your change was not saved.</strong>{' '}
              {conflict.lastUpdatedByName ?? 'Someone else'} saved a change to this record
              {conflictTime ? ` at ${conflictTime}` : ''}, after you opened it. Reload the record, then make your
              change again.
            </span>
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setConflict(null);
                  void load(false);
                }}
              >
                Reload record
              </button>
            </div>
          </div>
        </div>
      )}

      {refusal && (
        <div className="alert alert-danger" role="alert" tabIndex={-1} ref={refusalRef}>
          <span>
            <strong>{REFUSAL_COPY[refusal][0]}</strong> {REFUSAL_COPY[refusal][1]}
          </span>
        </div>
      )}

      {saveError && !drawer && (
        <div className="alert alert-danger" role="alert">
          {saveError}
        </div>
      )}

      <div className="toolbar">
        <div className="cluster">
          <span className="badge">Signed in as {role}</span>
          <span className="field-hint">
            {count} {count === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        {showActions && (
          <div className="cluster">
            <button type="button" className="btn btn-secondary" onClick={() => void exportEntries()}>
              Export entries
            </button>
            {permissions.canEdit && (
              <button type="button" className="btn btn-primary" onClick={() => openDrawer(null)}>
                Add entry
              </button>
            )}
          </div>
        )}
      </div>

      {!showActions && (
        <div className="alert alert-info" role="note">
          Your care team keeps these entries up to date. To change one, ask your clinician.
        </div>
      )}

      {count === 0 ? (
        <div className="empty-state">
          <h3>No history, allergies or conditions recorded</h3>
          <p>Entries added by a clinician appear here and on the patient's own record.</p>
          {permissions.canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => openDrawer(null)}>
              Add the first entry
            </button>
          )}
        </div>
      ) : (
        SECTIONS.map((section) => (
          <EntrySection
            key={section.id}
            section={section}
            entries={record.entries.filter((e) => e.category === section.id)}
            canEdit={permissions.canEdit}
            canDelete={showActions}
            onEdit={openDrawer}
            onDelete={(entry) => void deleteEntry(entry)}
          />
        ))
      )}

      {drawer && (
        <EntryDrawer
          entry={drawer.entry}
          saving={saving}
          error={saveError}
          onSave={(values) => void save(values)}
          onCancel={() => setDrawer(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
