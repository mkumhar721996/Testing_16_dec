import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../session';
import { DeleteReadingModal } from './DeleteReadingModal';
import { ReadingDrawer } from './ReadingDrawer';
import { API_BASE_URL, ApiError, createReadingsApi } from './readingsApi';
import { FieldError, Reading, ReadingDraft, ReadingType, TYPE_LABELS } from './types';
import './readings.css';

type Status = 'loading' | 'ready' | 'error';
type Filter = 'all' | ReadingType;
type Drawer = { reading: Reading | null } | null;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  ...(Object.keys(TYPE_LABELS) as ReadingType[]).map((id) => ({ id, label: TYPE_LABELS[id] })),
];

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

const formatValue = (r: Reading) => (r.type === 'blood_pressure' ? `${r.value}/${r.valueSecondary} mmHg` : `${r.value} ${r.unit}`);

export function ReadingsPage() {
  const { accessToken, role } = useSession();
  const isPatient = role === 'patient';
  const api = useMemo(() => (accessToken ? createReadingsApi(API_BASE_URL, accessToken) : null), [accessToken]);

  const [status, setStatus] = useState<Status>('loading');
  const [readings, setReadings] = useState<Reading[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [deleting, setDeleting] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!api || !isPatient) {
      setStatus(isPatient ? 'error' : 'ready');
      return;
    }
    setStatus('loading');
    try {
      setReadings(await api.list());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [api, isPatient]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  /** Server history is the truth: re-fetch after every change instead of patching local state. */
  async function refresh() {
    if (api) setReadings(await api.list());
  }

  async function save(draft: ReadingDraft): Promise<FieldError[]> {
    const editing = drawer?.reading ?? null;
    if (!api) return [{ field: 'form', code: 'invalid', message: 'Sign in to save readings.' }];
    try {
      if (editing) await api.update(editing.id, draft);
      else await api.create(draft);
      await refresh();
      setDrawer(null);
      setToast(editing ? 'Reading updated' : 'Reading saved');
      return [];
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setDrawer(null);
        setForbidden(true);
        return [];
      }
      if (err instanceof ApiError && err.errors.length) return err.errors;
      return [{ field: 'form', code: 'invalid', message: 'Your reading was not saved. Try again.' }];
    }
  }

  async function confirmDelete() {
    if (!deleting || !api) return;
    setBusy(true);
    try {
      await api.remove(deleting.id);
      await refresh();
      setToast('Reading deleted');
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setForbidden(true);
      else setStatus('error');
    }
    setDeleting(null);
    setBusy(false);
  }

  const visible = readings.filter((r) => filter === 'all' || r.type === filter);
  const showHeaderLog = isPatient && (forbidden || status === 'error' || (status === 'ready' && readings.length > 0));
  const openLog = () => setDrawer({ reading: null });
  const logButton = (
    <button className="btn btn-primary" type="button" onClick={openLog}>
      Log reading
    </button>
  );

  function body() {
    if (!isPatient) {
      return (
        <div className="alert alert-info" role="status">
          <div className="stack-sm">
            <strong>Readings are entered by patients</strong>
            <span>
              Signed in as a {role}. You can't log, edit or delete readings here. Patient trends are in the clinician view.
            </span>
          </div>
        </div>
      );
    }
    if (forbidden) {
      return (
        <div className="alert alert-danger" role="alert">
          <div className="stack-sm">
            <strong>You can only edit your own readings</strong>
            <span>
              This reading belongs to another patient, so the change was refused. Go back to your own history to edit or
              delete your readings.
            </span>
            <div>
              <button
                className="btn btn-secondary btn-sm"
                type="button"
                onClick={() => {
                  setForbidden(false);
                  void load();
                }}
              >
                Back to my readings
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (status === 'loading') {
      return (
        <div className="stack" role="status" aria-label="Loading your readings">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton skel-row" />
          ))}
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="alert alert-danger" role="alert">
          <div className="stack-sm">
            <strong>Your readings did not load</strong>
            <span>The connection dropped before your history arrived. Nothing was changed. Try again.</span>
            <div>
              <button className="btn btn-secondary btn-sm" type="button" onClick={() => void load()}>
                Retry
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (readings.length === 0) {
      return (
        <div className="empty-state">
          <h2 className="text-lg">No readings yet</h2>
          <p className="text-muted">
            Log your first weight, blood pressure, glucose or activity reading to start your history.
          </p>
          {logButton}
        </div>
      );
    }
    return (
      <div className="stack">
        <div className="cluster" role="group" aria-label="Filter by reading type">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className="chip"
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted" role="status">
          {visible.length} {visible.length === 1 ? 'reading' : 'readings'}
          {filter === 'all' ? '' : ` of ${TYPE_LABELS[filter].toLowerCase()}`}
        </p>
        <div className="table-wrap">
          <table className="table" aria-label="Your readings, newest first">
            <thead>
              <tr>
                <th scope="col">Date and time</th>
                <th scope="col">Type</th>
                <th scope="col">Reading</th>
                <th scope="col">Note</th>
                <th scope="col">Logged on</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-muted">
                    No readings of this type yet. Choose Log reading to add one.
                  </td>
                </tr>
              ) : (
                visible.map((r) => {
                  const what = `${TYPE_LABELS[r.type]} reading from ${formatWhen(r.measuredAt)}`;
                  return (
                    <tr key={r.id}>
                      <td className="cell-when">{formatWhen(r.measuredAt)}</td>
                      <td>{TYPE_LABELS[r.type]}</td>
                      <td className="reading-value">{formatValue(r)}</td>
                      <td className="cell-note">{r.note ?? <span className="text-muted">No note</span>}</td>
                      <td>
                        <span className="badge">{r.source === 'web' ? 'Web' : 'Mobile app'}</span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            type="button"
                            aria-label={`Edit ${what}`}
                            onClick={() => setDrawer({ reading: r })}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            type="button"
                            aria-label={`Delete ${what}`}
                            onClick={() => setDeleting(r)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">
          Readings older than 30 years are not shown. Your history is the same on the web and mobile apps.
        </p>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="page-head">
        <h1>My health readings</h1>
        {showHeaderLog && <div className="cluster">{logButton}</div>}
      </div>
      {body()}
      {drawer && <ReadingDrawer reading={drawer.reading} onSubmit={save} onClose={() => setDrawer(null)} />}
      {deleting && <DeleteReadingModal busy={busy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />}
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
