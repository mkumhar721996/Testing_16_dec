import { useState } from 'react';
import type { NoteContent } from './types';

interface Props {
  mode: 'new' | 'edit';
  initial?: NoteContent;
  saving: boolean;
  /** Set when the API refused or failed the save. */
  saveError: 'refused' | 'failed' | null;
  onSave: (content: NoteContent) => void;
  onClose: () => void;
}

export function NoteDrawer({ mode, initial, saving, saveError, onSave, onClose }: Props) {
  const [text, setText] = useState(initial?.text ?? '');
  const [diagnoses, setDiagnoses] = useState(initial?.diagnoses.join('\n') ?? '');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const title = mode === 'new' ? 'Record visit note' : 'Edit visit note';

  function save() {
    const lines = diagnoses.split('\n').map((line) => line.trim()).filter(Boolean);
    if (!text.trim()) {
      setFieldError(
        lines.length > 0 ? 'Visit note is required. Diagnoses cannot be saved without one.' : 'Visit note is required.',
      );
      return;
    }
    setFieldError(null);
    onSave({ text: text.trim(), diagnoses: lines });
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="note-title">
        <div className="drawer-head">
          <h2 id="note-title" className="text-lg">
            {title}
          </h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <form className="drawer-body stack" noValidate onSubmit={(event) => event.preventDefault()}>
          {saveError === 'refused' && (
            <div className="alert alert-danger" role="alert">
              <p className="text-bold">Save refused.</p>
              <p>Only doctors can record visit notes or diagnoses. Your care record is unchanged.</p>
            </div>
          )}
          {saveError === 'failed' && (
            <div className="alert alert-danger" role="alert">
              <p className="text-bold">Visit note was not saved.</p>
              <p>The care record service did not respond. Try again.</p>
            </div>
          )}
          {mode === 'edit' && (
            <p className="note-meta">The earlier version is kept in this note's history, visible only to you.</p>
          )}
          <div className="field">
            <label htmlFor="note-text">Visit note (required)</label>
            <textarea
              className={`textarea${fieldError ? ' is-invalid' : ''}`}
              id="note-text"
              rows={6}
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'note-err' : 'note-help'}
            />
            {fieldError ? (
              <span className="field-error" id="note-err" role="alert">
                {fieldError}
              </span>
            ) : (
              <span className="field-hint" id="note-help">
                What happened in the visit and what you advised.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="dx-text">Diagnoses (optional)</label>
            <textarea
              className="textarea"
              id="dx-text"
              rows={3}
              value={diagnoses}
              onChange={(event) => setDiagnoses(event.target.value)}
              aria-describedby="dx-help"
            />
            <span className="field-hint" id="dx-help">
              One per line. Leave empty if none.
            </span>
          </div>
        </form>
        <div className="drawer-foot">
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="button" onClick={save} disabled={saving}>
            Save visit note
          </button>
        </div>
      </aside>
    </>
  );
}
