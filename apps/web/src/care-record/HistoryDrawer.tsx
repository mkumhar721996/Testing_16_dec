import { useEffect, useState } from 'react';
import type { CareRecordApi } from './api';
import { formatDate } from './format';
import type { NoteVersion, NoteView } from './types';

interface Props {
  note: NoteView;
  api: CareRecordApi;
  onClose: () => void;
}

export function HistoryDrawer({ note, api, onClose }: Props) {
  const [versions, setVersions] = useState<NoteVersion[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.getHistory(note.id).then((history) => setVersions(history.versions), () => setFailed(true));
  }, [api, note.id]);

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer is-wide" role="dialog" aria-modal="true" aria-labelledby="hist-title">
        <div className="drawer-head">
          <h2 id="hist-title" className="text-lg">
            Note history
          </h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Close history" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="drawer-body stack">
          <p className="note-meta">
            Earlier versions are visible only to you, the recording doctor. Patients see the current note.
          </p>
          {failed && (
            <div className="alert alert-danger" role="alert">
              <p className="text-bold">History did not load.</p>
              <p>Close this panel and try again.</p>
            </div>
          )}
          {!failed && !versions && <div className="skeleton" role="status" aria-label="Loading history" />}
          {versions && (
            <>
              <div className="version stack stack-sm">
                <span className="badge badge-success">Current</span>
                {note.editedAt && <span className="note-meta">Edited {formatDate(note.editedAt)}</span>}
                <p className="note-text">{note.text}</p>
              </div>
              {versions.map((version) => (
                <div className="version stack stack-sm" key={version.version}>
                  <span className="badge">Earlier version</span>
                  <span className="note-meta">{formatDate(version.savedAt)}</span>
                  <p className="note-text">{version.text}</p>
                </div>
              ))}
            </>
          )}
        </div>
        <div className="drawer-foot">
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
