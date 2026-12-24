import { FormEvent, useState } from 'react';
import { FieldError, Reading, ReadingDraft, ReadingType, TYPE_LABELS, UNITS } from './types';

interface Props {
  /** The reading being edited, or null when logging a new one. */
  reading: Reading | null;
  /** Resolves with the API's field errors, or an empty list once saved. */
  onSubmit: (draft: ReadingDraft) => Promise<FieldError[]>;
  onClose: () => void;
}

const two = (n: number) => String(n).padStart(2, '0');
const dateOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const timeOf = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;

export function ReadingDrawer({ reading, onSubmit, onClose }: Props) {
  const when = reading ? new Date(reading.measuredAt) : new Date();
  const isBp = (t: ReadingType) => t === 'blood_pressure';
  const [type, setType] = useState<ReadingType>(reading?.type ?? 'weight');
  const [value, setValue] = useState(reading && !isBp(reading.type) ? String(reading.value) : '');
  const [systolic, setSystolic] = useState(reading && isBp(reading.type) ? String(reading.value) : '');
  const [diastolic, setDiastolic] = useState(reading?.valueSecondary != null ? String(reading.valueSecondary) : '');
  const [unit, setUnit] = useState(reading && !isBp(reading.type) ? reading.unit : '');
  const [date, setDate] = useState(dateOf(when));
  const [time, setTime] = useState(timeOf(when));
  const [note, setNote] = useState(reading?.note ?? '');
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [saving, setSaving] = useState(false);

  const errorOf = (...fields: string[]) => errors.find((e) => fields.includes(e.field));
  const known = ['value', 'systolic', 'diastolic', 'unit', 'measuredAt'];
  const formError = errors.find((e) => !known.includes(e.field));

  function changeType(next: ReadingType) {
    setType(next);
    setUnit('');
    setErrors([]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const measuredAt = date && time ? new Date(`${date}T${time}`).toISOString() : undefined;
    const draft: ReadingDraft = isBp(type)
      ? { type, systolic, diastolic, measuredAt, note }
      : { type, value, unit, measuredAt, note };
    setErrors(await onSubmit(draft));
    setSaving(false);
  }

  const control = (id: string, error?: FieldError, messageId = id) => ({
    id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? `e-${messageId}` : undefined,
    className: error ? 'input is-invalid' : 'input',
  });
  const message = (id: string, error?: FieldError) =>
    error && (
      <span className="field-error" id={`e-${id}`} role="alert">
        {error.message}
      </span>
    );

  const valueError = errorOf('value');
  const systolicError = errorOf('systolic');
  const diastolicError = errorOf('diastolic');
  const unitError = errorOf('unit');
  const whenError = errorOf('measuredAt');

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <form
        className="drawer"
        noValidate
        aria-labelledby="drawer-title"
        onSubmit={submit}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="drawer-head">
          <h2 id="drawer-title">{reading ? 'Edit reading' : 'Log reading'}</h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="field">
          <label htmlFor="f-type">Reading type</label>
          <select
            className="select"
            id="f-type"
            value={type}
            disabled={!!reading}
            onChange={(e) => changeType(e.target.value as ReadingType)}
          >
            {(Object.keys(TYPE_LABELS) as ReadingType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        {isBp(type) ? (
          <div className="pair">
            <div className="field">
              <label htmlFor="f-systolic">Systolic</label>
              <input
                {...control('f-systolic', systolicError)}
                type="number"
                inputMode="numeric"
                value={systolic}
                onChange={(e) => setSystolic(e.target.value)}
              />
              {message('f-systolic', systolicError)}
            </div>
            <div className="field">
              <label htmlFor="f-diastolic">Diastolic</label>
              <input
                {...control('f-diastolic', diastolicError)}
                type="number"
                inputMode="numeric"
                value={diastolic}
                onChange={(e) => setDiastolic(e.target.value)}
              />
              {message('f-diastolic', diastolicError)}
            </div>
          </div>
        ) : (
          <div className="field">
            <label htmlFor="f-value">{type === 'activity' ? 'Amount' : 'Value'}</label>
            <input
              {...control('f-value', valueError)}
              type="number"
              step="any"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            {message('f-value', valueError)}
          </div>
        )}
        {isBp(type) ? (
          <div className="field">
            <span className="text-bold">Unit</span>
            <span className="unit-fixed">mmHg</span>
          </div>
        ) : (
          <div className="field">
            <label htmlFor="f-unit">Unit</label>
            <select
              {...control('f-unit', unitError)}
              className={unitError ? 'select is-invalid' : 'select'}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              <option value="">Select unit</option>
              {UNITS[type as Exclude<ReadingType, 'blood_pressure'>].map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            {message('f-unit', unitError)}
          </div>
        )}
        <div className="pair">
          <div className="field">
            <label htmlFor="f-date">Date</label>
            <input {...control('f-date', whenError)} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-time">Time</label>
            <input {...control('f-time', whenError, 'f-date')} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        {message('f-date', whenError)}
        <div className="field">
          <label htmlFor="f-note">Note (optional)</label>
          <textarea
            className="textarea"
            id="f-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="field-hint">For example, "Fasting" or "After a walk".</span>
        </div>
        {formError && (
          <span className="field-error" role="alert">
            {formError.message}
          </span>
        )}
        <div className="cluster">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            Save reading
          </button>
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </>
  );
}
