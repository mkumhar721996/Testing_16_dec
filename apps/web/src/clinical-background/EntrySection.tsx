import { SECTIONS } from './types';
import type { Entry } from './types';

const BADGE: Record<string, string> = {
  Severe: 'badge-danger',
  Moderate: 'badge-warning',
  Active: 'badge-warning',
  Managed: 'badge-info',
  Resolved: 'badge-success',
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const count = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

interface EntrySectionProps {
  section: (typeof SECTIONS)[number];
  entries: Entry[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
}

export function EntrySection({ section, entries, canEdit, canDelete, onEdit, onDelete }: EntrySectionProps) {
  const headingId = `section-${section.id}`;
  const showActions = canEdit || canDelete;
  return (
    <section className="stack" aria-labelledby={headingId}>
      <div className="sec-head">
        <h2 id={headingId}>{section.title}</h2>
        <span className="field-hint">{count(entries.length)}</span>
      </div>
      {entries.length === 0 ? (
        <p className="field-hint">Nothing recorded under {section.title.toLowerCase()}.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Entry</th>
                <th scope="col">Details</th>
                <th scope="col">{section.statusLabel}</th>
                <th scope="col">Updated by</th>
                <th scope="col">Updated</th>
                {showActions && (
                  <th scope="col">
                    <span className="field-hint">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <span className="entry-name">{entry.name}</span>
                  </td>
                  <td className="cell-detail">{entry.detail}</td>
                  <td>
                    <span className={`badge ${BADGE[entry.status] ?? ''}`}>{entry.status}</span>
                  </td>
                  <td>{entry.updatedByName}</td>
                  <td className="nowrap">{formatDate(entry.updatedAt)}</td>
                  {showActions && (
                    <td className="nowrap">
                      {canEdit && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label={`Edit ${entry.name}`}
                          onClick={() => onEdit(entry)}
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Delete ${entry.name}`}
                        onClick={() => onDelete(entry)}
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
