import { useState } from 'react';
import { getHistory } from './api';
import { formatDate } from './dates';
import type { Screen } from './screens';
import { useLoad } from './useLoad';

type Filter = 'all' | 'taken' | 'missed';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'taken', label: 'Taken' },
  { id: 'missed', label: 'Missed' },
];

export function HistoryScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { state, retry } = useLoad(getHistory);
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <div className="stack">
      <div className="cluster cluster-between">
        <h1>Adherence history</h1>
        <button type="button" className="btn btn-secondary" onClick={() => onNavigate('doses')}>
          Back to today's doses
        </button>
      </div>
      <p className="muted">Your own marked doses, kept for 30 years.</p>

      {state.status === 'loading' && (
        <div className="stack-sm" aria-busy="true">
          <div className="skeleton skel-row" />
          <div className="skeleton skel-row" />
          <div className="skeleton skel-row" />
        </div>
      )}

      {state.status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <strong>Couldn't load your history.</strong> Check your connection and try again.
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>
              Retry
            </button>
          </div>
        </div>
      )}

      {state.status === 'ready' && state.data.length === 0 && (
        <div className="empty-state">
          <h2>No marked doses yet</h2>
          <p>Doses you mark taken or missed appear here so you can see how you're doing.</p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('doses')}>
            Mark today's doses
          </button>
        </div>
      )}

      {state.status === 'ready' && state.data.length > 0 && (
        <section className="stack">
          <div className="cluster" role="group" aria-label="Filter by mark">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="chip"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Medication</th>
                  <th scope="col">Dose time</th>
                  <th scope="col">Mark</th>
                </tr>
              </thead>
              <tbody>
                {state.data
                  .filter((h) => filter === 'all' || h.mark === filter)
                  .map((h) => (
                    <tr key={h.doseId}>
                      <td>{formatDate(h.scheduledDate)}</td>
                      <td>
                        {h.medicationName} {h.strength}
                      </td>
                      <td>{h.scheduledTime}</td>
                      <td>
                        {h.mark === 'taken' ? (
                          <span className="badge badge-success">Taken</span>
                        ) : (
                          <span className="badge badge-danger">Missed</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
