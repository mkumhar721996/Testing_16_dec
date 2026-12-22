import type { HealthRecord } from './api';
import { formatDate, SEVERITY_LABEL } from './format';

const SEVERITY_BADGE = { mild: 'badge', moderate: 'badge badge-warning', severe: 'badge badge-danger' } as const;

function Empty({ children }: { children: string }) {
  return <p className="text-muted rec-meta">{children}</p>;
}

export function RecordSections({ record }: { record: HealthRecord }) {
  const { profile, allergies, conditions, history, documents, care } = record.sections;
  return (
    <div className="rec-cols">
      <section className="card rec-card stack" aria-labelledby="h-profile">
        <h2 id="h-profile">Profile</h2>
        <dl className="rec-kv">
          <dt>Full name</dt>
          <dd>
            {profile.firstName} {profile.lastName}
          </dd>
          <dt>Date of birth</dt>
          <dd>{formatDate(profile.dateOfBirth)}</dd>
          <dt>Phone</dt>
          <dd>{profile.phone || '—'}</dd>
          <dt>Email</dt>
          <dd>{profile.email || '—'}</dd>
          <dt>Address</dt>
          <dd>{profile.address || '—'}</dd>
        </dl>
      </section>

      <section className="card rec-card stack" aria-labelledby="h-allergy">
        <h2 id="h-allergy">Allergies</h2>
        {allergies.length === 0 ? (
          <Empty>No allergies recorded.</Empty>
        ) : (
          <div>
            {allergies.map((a) => (
              <div className="rec-row" key={`${a.name}-${a.reaction}`}>
                <span>
                  {a.name} – {a.reaction}
                </span>
                <span className={SEVERITY_BADGE[a.severity]}>{SEVERITY_LABEL[a.severity]}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card rec-card stack" aria-labelledby="h-cond">
        <h2 id="h-cond">Conditions</h2>
        {conditions.length === 0 ? (
          <Empty>No conditions recorded.</Empty>
        ) : (
          <div>
            {conditions.map((c) => (
              <div className="rec-row" key={`${c.name}-${c.since}`}>
                <span>
                  {c.name} · since {c.since}
                </span>
                <span className={c.status === 'active' ? 'badge badge-warning' : 'badge badge-success'}>
                  {c.status === 'active' ? 'Active' : 'Resolved'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card rec-card stack" aria-labelledby="h-hist">
        <h2 id="h-hist">Medical history</h2>
        {history.length === 0 ? (
          <Empty>No history recorded.</Empty>
        ) : (
          <div>
            {history.map((h) => (
              <div className="rec-row" key={`${h.title}-${h.when}`}>
                <span>{h.title}</span>
                <span className="text-muted">{h.when}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card rec-card stack" aria-labelledby="h-docs">
        <h2 id="h-docs">Documents</h2>
        {documents.length === 0 ? (
          <Empty>No documents added yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Document</th>
                  <th scope="col">Added</th>
                  <th scope="col">By</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={`${d.name}-${d.addedOn}`}>
                    <td>{d.name}</td>
                    <td>{formatDate(d.addedOn)}</td>
                    <td>{d.addedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card rec-card stack" aria-labelledby="h-care">
        <h2 id="h-care">Care and medications</h2>
        {care.length === 0 ? (
          <Empty>No care content yet.</Empty>
        ) : (
          <div>
            {care.map((c) => (
              <div className="rec-row" key={c.text}>
                <span>{c.text}</span>
                {c.status === 'current' && <span className="badge badge-success">Current</span>}
              </div>
            ))}
          </div>
        )}
      </section>
      <p className="rec-meta">Everything on this record was entered in this product.</p>
    </div>
  );
}
