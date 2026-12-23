import { AvailabilityException } from './availabilityClient';
import { formatRange, localDate } from './format';

export const EXCEPTION_LABELS = { leave: 'Leave', training: 'Training', other: 'Other' } as const;

type Props = {
  exceptions: AvailabilityException[];
  readOnly?: boolean;
  onRemove: (exception: AvailabilityException) => void;
};

export function ExceptionsCard({ exceptions, readOnly = false, onRemove }: Props) {
  const today = localDate();
  const upcoming = exceptions.filter((e) => e.endDate >= today).length;
  return (
    <section className="card" aria-labelledby="ex-h">
      <div className="cluster cluster-between">
        <h2 className="card-title" id="ex-h">
          Exceptions
        </h2>
        <span className="badge">{upcoming} upcoming</span>
      </div>
      {exceptions.length === 0 && <p className="off">No exceptions. Add leave or other time off.</p>}
      {exceptions.map((e) => {
        const dates = formatRange(e.startDate, e.endDate);
        return (
          <div className="ex-row" key={e.id}>
            <div className="wrap">
              <span className={e.type === 'leave' ? 'badge badge-warning' : 'badge'}>{EXCEPTION_LABELS[e.type]}</span>
              <div>
                <strong>{dates}</strong>
              </div>
              {e.note && <div className="off">{e.note}</div>}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={readOnly}
              aria-label={`Remove ${e.type}, ${dates}`}
              onClick={() => onRemove(e)}
            >
              Remove
            </button>
          </div>
        );
      })}
    </section>
  );
}
