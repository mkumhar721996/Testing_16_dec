import { DoseRow } from './DoseRow';
import { Toast } from './Toast';
import type { Screen } from './screens';
import { useDoses } from './useDoses';

export function DosesScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { status, today, yesterday, message, dismissMessage, retry, mark } = useDoses();
  const empty = today.length === 0 && yesterday.length === 0;

  return (
    <div className="stack">
      <div className="cluster cluster-between">
        <h1>Today's doses</h1>
        <div className="cluster">
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('medications')}>
            My medications
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('history')}>
            Adherence history
          </button>
        </div>
      </div>
      <p className="muted">
        Mark each dose separately. Your doctor sets this list; to change it, contact your care team.
      </p>

      {status === 'loading' && (
        <div className="stack-sm" aria-busy="true">
          <div className="skeleton skel-row" />
          <div className="skeleton skel-row" />
          <div className="skeleton skel-row" />
        </div>
      )}

      {status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <strong>Couldn't load your doses.</strong> Check your connection and try again. Nothing you
          marked has been lost.
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>
              Retry
            </button>
          </div>
        </div>
      )}

      {status === 'ready' && empty && (
        <div className="empty-state">
          <h2>No doses to mark</h2>
          <p>
            Your doctor hasn't added any medications yet, so nothing is scheduled. Doses appear here
            once they do.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('medications')}>
            View my medications
          </button>
        </div>
      )}

      {status === 'ready' && today.length > 0 && (
        <section className="stack" aria-label="Doses">
          <h2 className="day-title">Today</h2>
          <div className="stack-sm">
            {today.map((dose) => (
              <DoseRow key={dose.id} dose={dose} onMark={mark} />
            ))}
          </div>
          <div className="alert alert-info" role="status">
            Doses from earlier days can no longer be marked.
          </div>
        </section>
      )}

      {status === 'ready' && yesterday.length > 0 && (
        <section className="stack" aria-label="Earlier doses">
          <h2 className="day-title">Yesterday</h2>
          <div className="alert alert-warning" role="status">
            The day of these doses has passed. Unmarked doses stay unmarked and marks can't be changed.
          </div>
          <div className="stack-sm">
            {yesterday.map((dose) => (
              <DoseRow key={dose.id} dose={dose} onMark={mark} />
            ))}
          </div>
        </section>
      )}

      {message && <Toast message={message} onDismiss={dismissMessage} />}
    </div>
  );
}
