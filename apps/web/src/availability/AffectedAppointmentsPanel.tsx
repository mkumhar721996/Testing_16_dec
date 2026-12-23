import { AffectedAppointment } from './availabilityClient';
import { formatWhen } from './format';

type Props = {
  /** Start of the sentence, e.g. "Leave saved." */
  saved: string;
  /** "inside it" for an exception, "outside them" for reduced hours. */
  relation: string;
  appointments: AffectedAppointment[];
  onDone: () => void;
};

export function AffectedAppointmentsPanel({ saved, relation, appointments, onDone }: Props) {
  const n = appointments.length;
  const [fall, stay] = n === 1 ? ['falls', 'stays'] : ['fall', 'stay'];
  return (
    <div>
      <div className="alert alert-warning" role="alert">
        <div className="stack stack-sm">
          <strong>{`${saved} ${n} booked ${n === 1 ? 'appointment' : 'appointments'} ${fall} ${relation} and ${stay} booked.`}</strong>
          <span>Nothing was cancelled. Contact each patient, or reschedule from the appointment, to clear these.</span>
        </div>
      </div>
      <div className="table-wrap" style={{ marginTop: 'var(--space-3)' }}>
        <table className="table">
          <caption className="off">Affected appointments</caption>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Date and time</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.id}>
                <td>{a.patientName}</td>
                <td>{formatWhen(a.date, a.startTime)}</td>
                <td>
                  <span className="badge badge-success">{a.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cluster" style={{ marginTop: 'var(--space-3)' }}>
        <button type="button" className="btn btn-primary" onClick={onDone}>
          Done, keep appointments booked
        </button>
      </div>
    </div>
  );
}
