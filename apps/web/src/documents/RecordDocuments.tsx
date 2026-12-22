import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  DocumentItem,
  DocumentKind,
  DocumentList,
  DocumentsApiError,
  fetchDocumentContent,
  listDocuments,
  removeDocument,
  uploadDocument,
} from './documents-api';

interface Props {
  patientId: string;
  patientName?: string;
  /** Injectable clock, for the "in N days" badge. */
  now?: () => Date;
}

type Status = 'loading' | 'ready' | 'error' | 'no-access';
type Notice = { title: string; message: string };

const KINDS: DocumentKind[] = ['Scan', 'Lab report', 'Image'];
const MAX_BYTES = 10 * 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;
const WARN_DAYS = 60;
const ROLE_LABEL = {
  clinician: 'a clinician',
  patient: 'the patient',
  viewer: 'a staff member with read access',
  none: 'a user without access',
} as const;

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const formatSize = (bytes: number) =>
  bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;

const daysUntil = (date: string, now: Date) =>
  Math.round((Date.parse(date) - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / DAY_MS);

const addedBy = (doc: DocumentItem) => (doc.uploadedByRole === 'patient' ? `${doc.uploadedBy} (patient)` : doc.uploadedBy);

function precheck(file: File | undefined): string {
  if (!file) return 'Choose a file to upload.';
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return `${file.name} isn't a PDF, JPG or PNG. Choose a different file.`;
  if (file.size > MAX_BYTES) return `${file.name} is over 10 MB. Choose a smaller file.`;
  return '';
}

export function RecordDocuments({ patientId, patientName, now = () => new Date() }: Props) {
  const [status, setStatus] = useState<Status>('loading');
  const [list, setList] = useState<DocumentList | null>(null);
  const [newId, setNewId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [refusal, setRefusal] = useState<Notice | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewing, setViewing] = useState<DocumentItem | null>(null);
  const [removing, setRemoving] = useState<DocumentItem | null>(null);

  const load = useCallback(() => {
    setStatus('loading');
    listDocuments(patientId).then(
      (result) => {
        setList(result);
        setStatus('ready');
      },
      (error) => setStatus(error instanceof DocumentsApiError && error.kind === 'forbidden' ? 'no-access' : 'error'),
    );
  }, [patientId]);

  useEffect(load, [load]);

  // Focus the refusal as soon as it mounts (at commit, so it is focused the moment it is visible).
  const focusRefusal = useCallback((el: HTMLDivElement | null) => el?.focus(), []);

  const recordOf = patientName ? `${patientName}'s record` : 'this record';

  async function confirmRemove(doc: DocumentItem) {
    setRemoving(null);
    setNotice(null);
    setRefusal(null);
    try {
      await removeDocument(patientId, doc.id);
      setList((current) => current && { ...current, documents: current.documents.filter((d) => d.id !== doc.id) });
      setNotice({ title: 'Document removed.', message: `${doc.name} is no longer shown on this record.` });
    } catch (error) {
      if (error instanceof DocumentsApiError && error.kind === 'forbidden') {
        setRefusal({ title: 'Removal refused.', message: error.message });
      } else {
        setNotice({ title: 'Document not removed.', message: 'Something went wrong. Try again.' });
      }
    }
  }

  function onRemoveClick(doc: DocumentItem) {
    setNotice(null);
    setRefusal(null);
    // Only clinicians get the confirmation; for others the server answers with the refusal.
    if (list?.access.canRemove) setRemoving(doc);
    else void confirmRemove(doc);
  }

  function onUploaded(doc: DocumentItem) {
    const own = list?.access.role === 'patient';
    setList((current) => current && { ...current, documents: [doc, ...current.documents] });
    setNewId(doc.id);
    setUploadOpen(false);
    setRefusal(null);
    setNotice({
      title: 'Document attached.',
      message: `${doc.name} (${doc.ext}, ${formatSize(doc.sizeBytes)}) is now on ${own ? 'your record' : recordOf}.`,
    });
  }

  const documents = list?.documents ?? [];
  const access = list?.access;

  return (
    <div className="stack">
      <div>
        <p className="field-hint">Patient record</p>
        <h1>{patientName ? `${patientName}: documents` : 'Documents'}</h1>
      </div>

      {status === 'loading' && (
        <div className="stack" aria-busy="true">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: 'var(--size-tap)' }} />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <strong>We couldn't load the documents.</strong> The record is still available. Check your connection and
          try again.
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
              Retry
            </button>
          </div>
        </div>
      )}

      {status === 'no-access' && (
        <>
          <div className="alert alert-danger" role="alert">
            <strong>You can't see this record.</strong> You don't have access to {recordOf}, so its documents are not
            shown. Ask the care team to give you access.
          </div>
          <div className="empty-state">
            <h3>No documents to show</h3>
            <p>Document names and content are hidden when you don't have access to the record.</p>
          </div>
        </>
      )}

      {status === 'ready' && access && (
        <>
          {notice && (
            <div className="alert alert-success" role="status">
              <strong>{notice.title}</strong> {notice.message}
            </div>
          )}
          {refusal && (
            <div className="alert alert-danger" role="alert" tabIndex={-1} ref={focusRefusal}>
              <strong>{refusal.title}</strong> {refusal.message}
            </div>
          )}

          <div className="toolbar">
            <div className="cluster">
              <span className="badge">Signed in as {ROLE_LABEL[access.role]}</span>
              <span className="field-hint">
                {documents.length} {documents.length === 1 ? 'document' : 'documents'}
              </span>
            </div>
            {access.canUpload && (
              <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
                Upload document
              </button>
            )}
          </div>

          <div className="alert alert-info" role="note">
            Documents are kept for 3 years from the date they were added, then deleted. Anything older is no longer
            shown.
          </div>

          {documents.length === 0 ? (
            <div className="empty-state">
              <h3>No documents on this record</h3>
              <p>Scans, lab reports and images appear here once they are attached.</p>
              {access.canUpload && (
                <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
                  Upload the first document
                </button>
              )}
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Document</th>
                    <th scope="col">Type</th>
                    <th scope="col">Size</th>
                    <th scope="col">Added by</th>
                    <th scope="col">Added</th>
                    <th scope="col">Deleted on</th>
                    <th scope="col">
                      <span className="field-hint">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => {
                    const left = daysUntil(doc.deletedOn, now());
                    return (
                      <tr key={doc.id}>
                        <td>
                          <button type="button" className="doc-open" onClick={() => setViewing(doc)}>
                            {doc.name}
                          </button>
                          {doc.id === newId && <span className="badge badge-success">New</span>}
                        </td>
                        <td>
                          {doc.kind} ({doc.ext})
                        </td>
                        <td className="nowrap">{formatSize(doc.sizeBytes)}</td>
                        <td>{addedBy(doc)}</td>
                        <td className="nowrap">{formatDate(doc.addedAt)}</td>
                        <td className="nowrap">
                          {formatDate(doc.deletedOn)}
                          {left <= WARN_DAYS && <span className="badge badge-warning">in {left} days</span>}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label={`Remove ${doc.name}`}
                            onClick={() => onRemoveClick(doc)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {uploadOpen && (
        <UploadDrawer patientId={patientId} onClose={() => setUploadOpen(false)} onUploaded={onUploaded} />
      )}
      {viewing && <ViewDrawer patientId={patientId} doc={viewing} onClose={() => setViewing(null)} />}
      {removing && (
        <>
          <div className="backdrop" onClick={() => setRemoving(null)} />
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rm-title">
            <div className="stack">
              <h2 id="rm-title">Remove document</h2>
              <p>
                {removing.name} will no longer be shown on {recordOf}. This can't be undone.
              </p>
              <div className="cluster">
                <button type="button" className="btn btn-danger" onClick={() => void confirmRemove(removing)}>
                  Remove document
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setRemoving(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function UploadDrawer(props: {
  patientId: string;
  onClose: () => void;
  onUploaded: (doc: DocumentItem) => void;
}) {
  const [kind, setKind] = useState<DocumentKind>('Scan');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    let message = precheck(file);
    if (!message && file) {
      setBusy(true);
      try {
        props.onUploaded(await uploadDocument(props.patientId, file, kind));
        return;
      } catch (e) {
        message = e instanceof DocumentsApiError && e.message ? e.message : 'The document could not be uploaded. Try again.';
      } finally {
        setBusy(false);
      }
    }
    setError(message);
    fileRef.current?.focus();
  }

  return (
    <>
      <div className="backdrop" onClick={props.onClose} />
      <aside className="drawer" aria-label="Upload document">
        <form className="stack" onSubmit={onSubmit} noValidate>
          <h2>Upload document</h2>
          <div className="field">
            <label htmlFor="u-kind">Document type</label>
            <select id="u-kind" className="select" value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)}>
              {KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          <div className="field dz">
            <label htmlFor="u-file">File</label>
            <input
              id="u-file"
              ref={fileRef}
              className={error ? 'input is-invalid' : 'input'}
              type="file"
              aria-describedby={error ? 'u-hint u-err' : 'u-hint'}
            />
            <span className="field-hint" id="u-hint">
              PDF, JPG or PNG, up to 10 MB.
            </span>
            {error && (
              <span className="field-error" id="u-err" role="alert">
                {error}
              </span>
            )}
          </div>
          <div className="cluster">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Upload document
            </button>
            <button type="button" className="btn btn-secondary" onClick={props.onClose}>
              Cancel
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}

function ViewDrawer(props: { patientId: string; doc: DocumentItem; onClose: () => void }) {
  const { patientId, doc } = props;
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl = '';
    let cancelled = false;
    fetchDocumentContent(patientId, doc.id).then(
      (blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [patientId, doc.id]);

  const label = 'Preview of the document content';
  let preview;
  if (failed) {
    preview = <p role="alert">This document can't be shown right now. Close this panel and try again.</p>;
  } else if (!url) {
    preview = <p role="status">Loading the document…</p>;
  } else if (doc.ext === 'PDF') {
    preview = <iframe src={url} title={label} />;
  } else {
    preview = <img src={url} alt={label} />;
  }

  return (
    <>
      <div className="backdrop" onClick={props.onClose} />
      <aside className="drawer" aria-label="Document">
        <div className="stack">
          <h2>{doc.name}</h2>
          <div className="doc-preview">{preview}</div>
          <dl className="kv">
            <dt>Type</dt>
            <dd>{doc.kind}</dd>
            <dt>File</dt>
            <dd>
              {doc.ext}, {formatSize(doc.sizeBytes)}
            </dd>
            <dt>Added</dt>
            <dd>{formatDate(doc.addedAt)}</dd>
            <dt>Deleted on</dt>
            <dd>{formatDate(doc.deletedOn)}</dd>
          </dl>
          <div className="cluster">
            <button type="button" className="btn btn-secondary" onClick={props.onClose}>
              Close
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
