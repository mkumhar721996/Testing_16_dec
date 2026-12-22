import { useState, type FormEvent } from 'react';
import { ValidationError } from '../api/errors';
import { patientsApi, type PatientsApi } from '../api/patientsApi';
import { PageAlert } from '../components/ProfileAlerts';
import {
  displayValue,
  emptyDetails,
  FIELD_LABELS,
  fullName,
  SEX_CHOICES,
  type EditableField,
  type Patient,
  type PatientDetails,
} from '../types/patient';

const FORM_FIELDS: EditableField[] = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'sex',
  'language',
  'phone',
  'email',
  'address',
  'emergencyContact',
];

const INPUT_TYPE: Partial<Record<EditableField, string>> = {
  dateOfBirth: 'date',
  phone: 'tel',
  email: 'email',
};

const SUMMARY_FIELDS: EditableField[] = ['dateOfBirth', 'phone', 'email'];

export function NewPatientPage({ api = patientsApi }: { api?: PatientsApi }) {
  const [draft, setDraft] = useState<PatientDetails>(emptyDetails);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<Patient | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFailed(false);
    try {
      setSaved(await api.create(draft));
      setErrors({});
    } catch (error) {
      if (error instanceof ValidationError) setErrors(error.errors);
      else setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const errorCount = Object.keys(errors).length;

  if (saved) {
    return (
      <div className="stack">
        <h1>New patient record</h1>
        {saved.reviewFlag ? (
          <PageAlert kind="warning" title="Record saved and marked for review.">
            First name, last name and date of birth match an existing patient.
          </PageAlert>
        ) : (
          <PageAlert kind="success" title="Record saved.">
            No matching patient found, so it is not marked for review.
          </PageAlert>
        )}
        <section className="card stack">
          <h2 className="card-title">
            {fullName(saved)}{' '}
            {saved.reviewFlag ? (
              <span className="badge badge-warning">Marked for review</span>
            ) : (
              <span className="badge badge-success">No review needed</span>
            )}
          </h2>
          <dl className="kv">
            {SUMMARY_FIELDS.map((field) => (
              <div key={field}>
                <dt>{FIELD_LABELS[field]}</dt>
                <dd>{displayValue(field, saved[field])}</dd>
              </div>
            ))}
          </dl>
          <div>
            <a className="btn btn-secondary" href={`#/patients/${saved.id}`}>
              Open record
            </a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="stack">
      <h1>New patient record</h1>
      <p className="field-hint">Enter the patient's details by hand.</p>
      {errorCount > 0 ? (
        <div className="alert alert-danger" role="alert">
          Fix {errorCount} {errorCount === 1 ? 'field' : 'fields'} before saving.
        </div>
      ) : null}
      {failed ? (
        <PageAlert kind="danger" title="We couldn't save this record.">
          Check your connection and try again.
        </PageAlert>
      ) : null}
      <form className="stack" onSubmit={(e) => void submit(e)} noValidate>
        <div className="two">
          {FORM_FIELDS.map((field) => {
            const id = `new-${field}`;
            const error = errors[field];
            const common = {
              id,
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
        </div>
        <div className="cluster">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            Save patient record
          </button>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => {
              setDraft(emptyDetails());
              setErrors({});
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
