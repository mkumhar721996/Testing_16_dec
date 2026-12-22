import { type FormEvent, useState } from 'react';
import type { HealthRecord, RecordChanges } from './api';
import { allergiesToText, parseAllergies } from './format';

interface Props {
  record: HealthRecord;
  onSave: (changes: RecordChanges) => Promise<'saved' | 'conflict' | 'error'>;
  onClose: () => void;
}

export function EditDrawer({ record, onSave, onClose }: Props) {
  const { profile, allergies } = record.sections;
  const canEditAllergies = record.editableSections.includes('allergies');
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);
  const [allergyText, setAllergyText] = useState(allergiesToText(allergies));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const title = record.viewerRole === 'patient' ? 'Edit contact details' : 'Edit record';

  async function submit(event: FormEvent) {
    event.preventDefault();
    const changes: RecordChanges = {};
    if (phone !== profile.phone) changes.phone = phone;
    if (email !== profile.email) changes.email = email;
    if (canEditAllergies && allergyText !== allergiesToText(allergies)) {
      const parsed = parseAllergies(allergyText);
      if (!parsed.ok) {
        setError(`Write each allergy as "Name – reaction (mild, moderate or severe)". Check: ${parsed.line}`);
        return;
      }
      changes.allergies = parsed.list;
    }
    setError(null);
    if (Object.keys(changes).length === 0) return onClose();
    setSaving(true);
    const outcome = await onSave(changes);
    setSaving(false);
    if (outcome === 'error') setError("Your changes weren't saved. Check your connection and try again.");
    else onClose();
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="edit-title">
        <form className="stack" onSubmit={submit}>
          <div className="cluster-between">
            <h2 id="edit-title" style={{ margin: 0 }}>
              {title}
            </h2>
            <button className="btn btn-ghost" type="button" aria-label="Close" onClick={onClose}>
              ✕
            </button>
          </div>
          <p className="rec-meta">
            Editing version {record.version}. If someone else saves first, your save is refused until you reload.
          </p>
          <div className="field">
            <label htmlFor="f-phone">Phone</label>
            <input
              className="input"
              id="f-phone"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f-email">Email</label>
            <input
              className="input"
              id="f-email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {canEditAllergies ? (
            <div className="field">
              <label htmlFor="f-allergy">Allergies (clinicians only)</label>
              <textarea
                className={error ? 'textarea is-invalid' : 'textarea'}
                id="f-allergy"
                rows={3}
                value={allergyText}
                onChange={(e) => setAllergyText(e.target.value)}
              />
              <span className="field-hint">One per line: Name – reaction (mild, moderate or severe).</span>
            </div>
          ) : (
            <p className="field-hint">Patients can't edit allergies, conditions or history.</p>
          )}
          {error && (
            <span className="field-error" role="alert">
              {error}
            </span>
          )}
          <div className="cluster">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              Save changes
            </button>
            <button className="btn btn-secondary" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
