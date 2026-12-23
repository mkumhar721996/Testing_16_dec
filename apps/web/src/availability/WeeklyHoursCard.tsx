import { WEEKDAYS } from './format';

export type DayDraft = { weekday: number; on: boolean; startTime: string; endTime: string };

type Props = {
  days: DayDraft[];
  readOnly?: boolean;
  onChange: (days: DayDraft[]) => void;
};

export function WeeklyHoursCard({ days, readOnly = false, onChange }: Props) {
  const update = (weekday: number, patch: Partial<DayDraft>) =>
    onChange(days.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));

  return (
    <section className="card" aria-labelledby="wk-h">
      <h2 className="card-title" id="wk-h">
        Weekly working hours
      </h2>
      <p className="field-hint">Repeats every week. Turn a day off to remove its hours.</p>
      <div role="group" aria-label="Weekly working hours">
        {days.map((d) => {
          const name = WEEKDAYS[d.weekday - 1];
          return (
            <div className="day-row" key={d.weekday}>
              <label className="check-row" htmlFor={`on-${d.weekday}`}>
                <strong>{name}</strong>
              </label>
              <input
                className="switch"
                type="checkbox"
                id={`on-${d.weekday}`}
                role="switch"
                aria-label={`${name} working`}
                checked={d.on}
                disabled={readOnly}
                onChange={(e) => update(d.weekday, { on: e.target.checked })}
              />
              <div className="day-times">
                {d.on ? (
                  <>
                    <label className="off" htmlFor={`from-${d.weekday}`}>
                      From
                    </label>
                    <input
                      className="input"
                      id={`from-${d.weekday}`}
                      type="time"
                      step={1800}
                      aria-label={`${name} from`}
                      value={d.startTime}
                      disabled={readOnly}
                      onChange={(e) => update(d.weekday, { startTime: e.target.value })}
                    />
                    <label className="off" htmlFor={`to-${d.weekday}`}>
                      To
                    </label>
                    <input
                      className="input"
                      id={`to-${d.weekday}`}
                      type="time"
                      step={1800}
                      aria-label={`${name} to`}
                      value={d.endTime}
                      disabled={readOnly}
                      onChange={(e) => update(d.weekday, { endTime: e.target.value })}
                    />
                  </>
                ) : (
                  <span className="off">Not working</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="alert alert-info" style={{ marginTop: 'var(--space-3)' }}>
        <span>Shortening hours never cancels a booked appointment. You will see any it affects when you save.</span>
      </div>
    </section>
  );
}
