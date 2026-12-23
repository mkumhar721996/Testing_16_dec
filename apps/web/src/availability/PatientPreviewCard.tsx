import { formatDayHeading } from './format';

export type DaySlots = { date: string; slots: string[] };

export function PatientPreviewCard({ days }: { days: DaySlots[] }) {
  return (
    <section className="card" aria-labelledby="pv-h">
      <h2 className="card-title" id="pv-h">
        What patients see
      </h2>
      <p className="field-hint">Open slots are 30 minutes long.</p>
      <div className="stack stack-sm" style={{ marginTop: 'var(--space-2)' }}>
        {days.map((d) => (
          <div key={d.date}>
            <strong>{formatDayHeading(d.date)}</strong>
            {d.slots.length === 0 ? (
              <p className="off">No slots shown.</p>
            ) : (
              <div className="slot-grid" style={{ marginTop: 'var(--space-1)' }}>
                {d.slots.map((s) => (
                  <span className="slot" key={s}>
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
