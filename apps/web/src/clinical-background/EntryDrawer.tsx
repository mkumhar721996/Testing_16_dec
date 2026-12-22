import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { SECTIONS } from './types';
import type { Category, Entry } from './types';

export interface EntryValues {
  category: Category;
  name: string;
  status: string;
  detail: string;
}

interface EntryDrawerProps {
  entry: Entry | null;
  saving: boolean;
  error: string | null;
  onSave: (values: EntryValues) => void;
  onCancel: () => void;
}

export function EntryDrawer({ entry, saving, error, onSave, onCancel }: EntryDrawerProps) {
  const [category, setCategory] = useState<Category>(entry?.category ?? 'history');
  const section = SECTIONS.find((s) => s.id === category)!;
  const [status, setStatus] = useState(entry?.status ?? section.statuses[0]);
  const [name, setName] = useState(entry?.name ?? '');
  const [detail, setDetail] = useState(entry?.detail ?? '');
  const [nameError, setNameError] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const changeCategory = (next: Category) => {
    setCategory(next);
    setStatus(SECTIONS.find((s) => s.id === next)!.statuses[0]);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      nameRef.current?.focus();
      return;
    }
    onSave({ category, name: name.trim(), status, detail: detail.trim() });
  };

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <aside className="drawer" aria-label="Entry">
        <form className="stack" noValidate onSubmit={submit}>
          <h2>{entry ? 'Edit entry' : 'Add entry'}</h2>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          <div className="field">
            <label htmlFor="entry-category">Section</label>
            <select
              id="entry-category"
              className="select"
              value={category}
              disabled={entry !== null}
              onChange={(e) => changeCategory(e.target.value as Category)}
            >
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.option}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="entry-name">Name</label>
            <input
              id="entry-name"
              ref={nameRef}
              className={`input${nameError ? ' is-invalid' : ''}`}
              type="text"
              value={name}
              aria-describedby={nameError ? 'entry-name-hint entry-name-error' : 'entry-name-hint'}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(false);
              }}
            />
            <span className="field-hint" id="entry-name-hint">
              For example, Penicillin or Asthma.
            </span>
            {nameError && (
              <span className="field-error" id="entry-name-error" role="alert">
                Enter a name for the entry.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="entry-status">{section.statusLabel}</label>
            <select id="entry-status" className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              {section.statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="entry-detail">Details</label>
            <textarea
              id="entry-detail"
              className="textarea"
              rows={3}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
            />
          </div>
          <div className="cluster">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              Save entry
            </button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
