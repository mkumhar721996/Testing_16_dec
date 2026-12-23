import { useEffect, useState } from 'react';
import { ExceptionType, NewException } from './availabilityClient';
import { EXCEPTION_LABELS } from './ExceptionsCard';

type Props = {
  busy: boolean;
  onSubmit: (input: NewException) => void;
  onClose: () => void;
};

export function AddExceptionDrawer({ busy, onSubmit, onClose }: Props) {
  const [type, setType] = useState<ExceptionType>('leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [note, setNote] = useState('');
  const [missingStart, setMissingStart] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = () => {
    if (!startDate) {
      setMissingStart(true);
      return;
    }
    onSubmit({ type, startDate, endDate: endDate || startDate, note: note.trim() });
  };

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="drawer stack" role="dialog" aria-modal="true" aria-labelledby="ex-dt">
        <h2 id="ex-dt" className="card-title">
          Add exception
        </h2>
        <div className="field">
          <label htmlFor="ex-type">Type</label>
          <select
            className="select"
            id="ex-type"
            value={type}
            onChange={(e) => setType(e.target.value as ExceptionType)}
          >
            {(Object.keys(EXCEPTION_LABELS) as ExceptionType[]).map((t) => (
              <option key={t} value={t}>
                {EXCEPTION_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ex-from">First day</label>
          <input
            className={missingStart ? 'input is-invalid' : 'input'}
            id="ex-from"
            type="date"
            value={startDate}
            aria-invalid={missingStart}
            aria-describedby="ex-from-hint"
            onChange={(e) => {
              setStartDate(e.target.value);
              setMissingStart(false);
            }}
          />
          <span className="field-hint" id="ex-from-hint">
            {missingStart ? 'First day is required' : 'The first day you are away.'}
          </span>
        </div>
        <div className="field">
          <label htmlFor="ex-to">Last day</label>
          <input
            className="input"
            id="ex-to"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <span className="field-hint">Leave blank for a single day.</span>
        </div>
        <div className="field">
          <label htmlFor="ex-note">Note</label>
          <input className="input" id="ex-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <p className="field-hint">Booked appointments in these dates stay booked. You'll see them after saving.</p>
        <div className="cluster">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>
            Add exception
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}
