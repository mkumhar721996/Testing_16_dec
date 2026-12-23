import { formatDate } from './format';
import type { NoteView } from './types';

interface Props {
  note: NoteView;
  onEdit: (note: NoteView) => void;
  onHistory: (note: NoteView) => void;
}

export function VisitNoteRow({ note, onEdit, onHistory }: Props) {
  return (
    <div className="note-row stack stack-sm">
      <div className="cluster">
        <span className="text-bold">{formatDate(note.recordedAt)}</span>
        <span className="note-meta">{note.author.name}</span>
        {note.editedAt && <span className="badge note-badge">Edited {formatDate(note.editedAt)}</span>}
      </div>
      <p className="note-text">{note.text}</p>
      {note.diagnoses.length > 0 ? (
        <div className="cluster">
          {note.diagnoses.map((diagnosis, index) => (
            <span className="chip" key={`${index}-${diagnosis}`}>
              {diagnosis}
            </span>
          ))}
        </div>
      ) : (
        <span className="note-meta">No diagnoses recorded</span>
      )}
      {(note.canEdit || note.hasHistory) && (
        <div className="cluster">
          {note.canEdit && (
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => onEdit(note)}>
              Edit note
            </button>
          )}
          {note.hasHistory && (
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => onHistory(note)}>
              View history
            </button>
          )}
        </div>
      )}
    </div>
  );
}
