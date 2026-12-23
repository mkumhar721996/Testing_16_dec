import { useCallback, useEffect, useState } from 'react';
import { ApiError, FulfilResult, PrivacyApi, privacyApi, QueueRow } from './api';
import { addDays, formatDate, plural } from './format';
import { Modal } from './Overlay';

type Filter = 'all' | 'copy' | 'erasure' | 'overdue';
type Outcome =
  | { kind: 'extended'; row: QueueRow; dueAt: string }
  | { kind: 'refused'; row: QueueRow; dueAt: string }
  | { kind: 'fulfilled'; result: FulfilResult; id: string }
  | { kind: 'failed' };

const FILTERS: { id: Filter; label: string; match: (r: QueueRow) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'copy', label: 'Copy', match: (r) => r.type === 'copy' },
  { id: 'erasure', label: 'Erasure', match: (r) => r.type === 'erasure' },
  { id: 'overdue', label: 'Overdue', match: (r) => r.overdue },
];

function statusBadge(r: QueueRow) {
  if (r.overdue) return { label: 'Overdue', badge: 'badge-danger' };
  if (r.status === 'extended') return { label: 'Extended', badge: 'badge-warning' };
  return { label: 'Open', badge: 'badge-info' };
}

export function RequestQueuePage({ api = privacyApi }: { api?: PrivacyApi }) {
  const [rows, setRows] = useState<QueueRow[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [extending, setExtending] = useState<QueueRow | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (showSkeleton = true) => {
      setLoadFailed(false);
      if (showSkeleton) setRows(null);
      try {
        setRows((await api.queue()).filter((r) => r.status !== 'fulfilled'));
      } catch {
        setLoadFailed(true);
      }
    },
    [api],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function extend(row: QueueRow) {
    setBusy(true);
    try {
      const updated = await api.extend(row.id);
      setOutcome({ kind: 'extended', row, dueAt: updated.dueAt });
    } catch (error) {
      setOutcome(
        error instanceof ApiError && error.status === 409
          ? { kind: 'refused', row, dueAt: error.body.dueAt ?? row.dueAt }
          : { kind: 'failed' },
      );
    } finally {
      setExtending(null);
      setBusy(false);
      void load(false);
    }
  }

  async function fulfil(row: QueueRow) {
    setBusy(true);
    try {
      setOutcome({ kind: 'fulfilled', result: await api.fulfil(row.id), id: row.id });
      void load(false);
    } catch {
      setOutcome({ kind: 'failed' });
    } finally {
      setBusy(false);
    }
  }

  const visible = rows?.filter(FILTERS.find((f) => f.id === filter)!.match) ?? [];

  return (
    <div className="stack page">
      <div>
        <p className="field-hint">Privacy requests</p>
        <h1>Request queue</h1>
      </div>
      <div className="toolbar">
        <div className="cluster">
          <span className="badge">Signed in as an admin</span>
          <span className="field-hint">Answer due 30 days after submission</span>
        </div>
      </div>

      {outcome?.kind === 'extended' && (
        <div className="alert alert-success" role="status">
          <div>
            <strong>Request extended.</strong> {outcome.row.reference} is now due{' '}
            {formatDate(outcome.dueAt)} (60 more days). {outcome.row.patientName} was notified of the
            extension.
          </div>
        </div>
      )}
      {outcome?.kind === 'refused' && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>Extension refused.</strong> {outcome.row.reference} was already extended once, to{' '}
            {formatDate(outcome.dueAt)}. A request can be extended only once. Fulfil it before the due
            date.
          </div>
        </div>
      )}
      {outcome?.kind === 'failed' && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>We couldn't complete that.</strong> The request was not changed. Try again.
          </div>
        </div>
      )}
      {outcome?.kind === 'fulfilled' && <FulfilPanel api={api} outcome={outcome} />}

      {loadFailed && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>We couldn't load the queue.</strong> No request was changed. Try again.
            <div>
              <button className="btn btn-secondary btn-sm" type="button" onClick={() => void load()}>
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {!loadFailed && rows === null && (
        <div className="stack" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div className="skeleton" key={n} style={{ height: 'calc(var(--size-control-lg) * 1)' }} />
          ))}
        </div>
      )}

      {rows && rows.length === 0 && (
        <div className="empty-state">
          <h3>No open requests</h3>
          <p>Copy and erasure requests from patients appear here as soon as they are submitted.</p>
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className="stack">
          <div className="cluster" role="group" aria-label="Filter requests">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="chip"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label} ({rows.filter(f.match).length})
              </button>
            ))}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Patient</th>
                  <th scope="col">Request</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Answer due</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="field-hint">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const status = statusBadge(r);
                  return (
                    <tr key={r.id}>
                      <td>
                        {r.patientName}
                        <div className="field-hint">{r.reference}</div>
                      </td>
                      <td>{r.type === 'copy' ? 'Copy' : 'Erasure'}</td>
                      <td className="nowrap">{formatDate(r.submittedAt)}</td>
                      <td className="nowrap">{formatDate(r.dueAt)}</td>
                      <td>
                        <span className={`badge ${status.badge}`}>{status.label}</span>
                        {r.extendedOnce && <div className="field-hint">Extended once</div>}
                      </td>
                      <td className="nowrap queue-actions">
                        <button
                          className="btn btn-secondary btn-sm"
                          type="button"
                          aria-label={`Extend ${r.reference}`}
                          onClick={() => setExtending(r)}
                        >
                          Extend
                        </button>{' '}
                        <button
                          className="btn btn-primary btn-sm"
                          type="button"
                          disabled={busy}
                          aria-label={`Fulfil ${r.type} request ${r.reference}`}
                          onClick={() => void fulfil(r)}
                        >
                          {r.type === 'copy' ? 'Fulfil copy' : 'Fulfil erasure'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {extending && (
        <Modal label={`Extend ${extending.reference} by 60 days?`} onClose={() => setExtending(null)}>
          <div className="stack">
            <h2>Extend {extending.reference} by 60 days?</h2>
            <p>
              The new due date is {formatDate(addDays(extending.dueAt, 60))}. {extending.patientName} is
              notified of the extension. A request can be extended only once.
            </p>
            <div className="cluster">
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() => void extend(extending)}
              >
                Extend and notify patient
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => setExtending(null)}>
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function FulfilPanel({
  api,
  outcome,
}: {
  api: PrivacyApi;
  outcome: Extract<Outcome, { kind: 'fulfilled' }>;
}) {
  const { result } = outcome;
  const { counts } = result;
  const title = `${result.patientName} (${result.reference})`;

  if (result.type === 'erasure') {
    return (
      <div className="panel stack" role="status">
        <h2>Erasure complete for {title}</h2>
        <div className="alert alert-success">
          <div>
            <strong>Personal data removed.</strong> Name, date of birth, address, phone and email no
            longer show on the record.
          </div>
        </div>
        <div className="alert alert-info">
          <div>
            <strong>Clinical record kept.</strong> Medical history ({counts.medicalHistory}), allergies (
            {counts.allergies}), conditions ({counts.conditions}) and documents ({counts.documents})
            remain under retention rules.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="panel stack" role="status">
      <h2>Copy ready for {title}</h2>
      <p>The copy contains the whole record:</p>
      <ul className="checks">
        <li>Profile</li>
        <li>Medical history ({plural(counts.medicalHistory, 'entry', 'entries')})</li>
        <li>Allergies ({plural(counts.allergies, 'entry', 'entries')})</li>
        <li>Conditions ({plural(counts.conditions, 'entry', 'entries')})</li>
        <li>Documents ({plural(counts.documents, 'file', 'files')})</li>
      </ul>
      {result.files.map((file) => (
        <div className="file" key={file.kind}>
          <span className="file-name">{file.name}</span>
          <span className="cluster">
            <span className="badge">{file.kind === 'pdf' ? 'PDF' : 'Machine-readable'}</span>
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              aria-label={`Download ${file.name}`}
              onClick={() => void api.download(outcome.id, file.kind, file.name)}
            >
              Download
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}
