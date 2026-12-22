import type { EditableField, Patient } from '../types/patient';
import { displayValue, FIELD_LABELS } from '../types/patient';

const DEMOGRAPHICS: EditableField[] = ['firstName', 'lastName', 'dateOfBirth', 'sex', 'language'];
const CONTACT: EditableField[] = ['phone', 'email', 'address', 'emergencyContact'];

function Card({ title, fields, patient }: { title: string; fields: EditableField[]; patient: Patient }) {
  return (
    <section className="card stack">
      <h2 className="card-title">{title}</h2>
      <dl className="kv">
        {fields.map((field) => (
          <div key={field}>
            <dt>{FIELD_LABELS[field]}</dt>
            <dd>{displayValue(field, patient[field])}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function DetailCards({ patient }: { patient: Patient }) {
  return (
    <div className="two">
      <Card title="Demographics" fields={DEMOGRAPHICS} patient={patient} />
      <Card title="Contact details" fields={CONTACT} patient={patient} />
    </div>
  );
}
