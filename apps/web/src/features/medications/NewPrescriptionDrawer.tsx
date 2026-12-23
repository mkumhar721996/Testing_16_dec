import { FormEvent, useRef, useState } from 'react';
import { InteractionResult } from './InteractionResult';
import {
  ApiError,
  GetAccessToken,
  InteractionHit,
  Prescription,
  PrescriptionInput,
  savePrescription,
} from './medicationsApi';
import { useReturnFocus } from './useReturnFocus';

const FREQUENCIES = ['Once daily', 'Twice daily', 'Three times daily', 'As needed'];

interface NewPrescriptionDrawerProps {
  patientId: string;
  patientName?: string;
  getAccessToken: GetAccessToken;
  onSaved: (prescription: Prescription) => void;
  onClose: () => void;
}

export function NewPrescriptionDrawer({
  patientId,
  patientName,
  getAccessToken,
  onSaved,
  onClose,
}: NewPrescriptionDrawerProps) {
  useReturnFocus();
  const medicationRef = useRef<HTMLInputElement>(null);
  const doseRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<PrescriptionInput>({
    medication: '',
    dose: '',
    frequency: FREQUENCIES[0],
    instructions: '',
  });
  const [errors, setErrors] = useState<{ medication?: string; dose?: string }>({});
  const [interactions, setInteractions] = useState<InteractionHit[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const edit = (field: keyof PrescriptionInput, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setInteractions(null);
    setFailed(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const medication = form.medication.trim();
    const dose = form.dose.trim();
    if (!medication || !dose) {
      setErrors({
        medication: medication ? undefined : 'Medication is required.',
        dose: dose ? undefined : 'Dose is required, for example 20 mg tablet.',
      });
      (medication ? doseRef : medicationRef).current?.focus();
      return;
    }
    setErrors({});
    setFailed(false);
    const acknowledged = interactions !== null;
    setBusy(acknowledged ? 'Saving…' : 'Checking and saving…');
    try {
      const result = await savePrescription(
        patientId,
        { ...form, medication, dose, instructions: form.instructions?.trim() },
        acknowledged,
        getAccessToken,
      );
      if (result.status === 'saved') onSaved(result.prescription);
      else setInteractions(result.interactions);
    } catch (error) {
      if (!(error instanceof ApiError) && !(error instanceof TypeError)) throw error;
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="rx-title">
        <div className="drawer-head">
          <h2 id="rx-title" style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
            New prescription
          </h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Close new prescription" onClick={onClose}>
            ×
          </button>
        </div>
        <form className="drawer-body stack" id="rx-form" noValidate onSubmit={submit}>
          <div className="field">
            <label htmlFor="f-drug">Medication</label>
            <input
              className={`input${errors.medication ? ' is-invalid' : ''}`}
              id="f-drug"
              ref={medicationRef}
              autoComplete="off"
              value={form.medication}
              aria-invalid={errors.medication ? true : undefined}
              aria-describedby="f-drug-hint"
              onChange={(e) => edit('medication', e.target.value)}
            />
            {errors.medication ? (
              <span className="field-error" id="f-drug-hint" role="alert">
                {errors.medication}
              </span>
            ) : (
              <span className="field-hint" id="f-drug-hint">
                Enter the medication name, for example Atorvastatin.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="f-dose">Dose</label>
            <input
              className={`input${errors.dose ? ' is-invalid' : ''}`}
              id="f-dose"
              ref={doseRef}
              value={form.dose}
              aria-invalid={errors.dose ? true : undefined}
              aria-describedby="f-dose-hint"
              onChange={(e) => edit('dose', e.target.value)}
            />
            {errors.dose ? (
              <span className="field-error" id="f-dose-hint" role="alert">
                {errors.dose}
              </span>
            ) : (
              <span className="field-hint" id="f-dose-hint">
                Include the unit, for example 20 mg tablet.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="f-freq">Frequency</label>
            <select
              className="select"
              id="f-freq"
              value={form.frequency}
              onChange={(e) => edit('frequency', e.target.value)}
            >
              {FREQUENCIES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-instr">Instructions (optional)</label>
            <textarea
              className="textarea"
              id="f-instr"
              rows={3}
              value={form.instructions}
              onChange={(e) => edit('instructions', e.target.value)}
            />
          </div>
          {interactions && (
            <InteractionResult
              medication={form.medication.trim()}
              interactions={interactions}
              onChange={() => {
                setInteractions(null);
                medicationRef.current?.focus();
              }}
            />
          )}
          {failed && (
            <div className="alert alert-danger" role="alert">
              <p className="text-bold" style={{ margin: 0 }}>
                Prescription not saved.
              </p>
              <p style={{ margin: 0 }}>The service did not accept it. Nothing was recorded. Try again in a moment.</p>
            </div>
          )}
          <p className="note-meta" style={{ margin: 0 }}>
            Saving adds the prescription to {patientName ? `${patientName}'s` : 'the'} medication list. It is a record
            only: nothing is sent to a pharmacy.
          </p>
        </form>
        <div className="drawer-foot">
          <button className="btn btn-ghost" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" form="rx-form" disabled={busy !== null}>
            {busy ?? 'Save prescription'}
          </button>
        </div>
      </aside>
    </>
  );
}
