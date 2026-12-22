import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  changedFields,
  EDITABLE_FIELDS,
  FIELD_LABELS,
  SEX_CHOICES,
  type EditableField,
  type Patient,
  type PatientChanges,
} from '../types/patient';

interface EditDrawerProps {
  title: string;
  patient: Patient;
  saving: boolean;
  fieldErrors: Record<string, string>;
  onSave: (changes: PatientChanges) => void;
  onCancel: () => void;
}

const INPUT_TYPE: Partial<Record<EditableField, string>> = {
  dateOfBirth: 'date',
  phone: 'tel',
  email: 'email',
};

/** Rendered only while open; focus goes back to the control that opened it when it closes. */
export function EditDrawer({ title, patient, saving, fieldErrors, onSave, onCancel }: EditDrawerProps) {
  const [draft, setDraft] = useState(() => ({ ...patient }));
  const opener = useRef<Element | null>(document.activeElement);

  useEffect(() => {
    const trigger = opener.current;
    return () => {
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(changedFields(patient, draft));
  }

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <aside className="drawer" aria-label={title}>
        <form className="stack" onSubmit={submit} noValidate>
          <h2>{title}</h2>
          {EDITABLE_FIELDS.map((field) => {
            const id = `edit-${field}`;
            const error = fieldErrors[field];
            const common = {
              id,
              name: field,
              value: draft[field],
              'aria-invalid': error ? true : undefined,
              'aria-describedby': error ? `${id}-error` : undefined,
              onChange: (e: { target: { value: string } }) =>
                setDraft((d) => ({ ...d, [field]: e.target.value })),
            };
            const invalid = error ? ' is-invalid' : '';
            return (
              <div className="field" key={field}>
                <label htmlFor={id}>{FIELD_LABELS[field]}</label>
                {field === 'sex' ? (
                  <select className={`select${invalid}`} {...common}>
                    <option value="">Not stated</option>
                    {SEX_CHOICES.map((choice) => (
                      <option key={choice} value={choice}>
                        {choice}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input className={`input${invalid}`} type={INPUT_TYPE[field] ?? 'text'} {...common} />
                )}
                {error ? (
                  <span className="field-error" id={`${id}-error`}>
                    {error}
                  </span>
                ) : null}
              </div>
            );
          })}
          <div className="cluster">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              Save changes
            </button>
            <button className="btn btn-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
