import { getMedications } from './api';
import { formatDate, formatTimes } from './dates';
import type { Screen } from './screens';
import { useLoad } from './useLoad';

export function MedicationsScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { state, retry } = useLoad(getMedications);

  return (
    <div className="stack">
      <div className="cluster cluster-between">
        <h1>My medications</h1>
        <button type="button" className="btn btn-secondary" onClick={() => onNavigate('doses')}>
          Back to today's doses
        </button>
      </div>

      {state.status === 'loading' && (
        <div className="stack-sm" aria-busy="true">
          <div className="skeleton skel-row" />
          <div className="skeleton skel-row" />
        </div>
      )}

      {state.status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <strong>Couldn't load your medications.</strong> Check your connection and try again.
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>
              Retry
            </button>
          </div>
        </div>
      )}

      {state.status === 'ready' && state.data.length === 0 && (
        <div className="empty-state">
          <h2>No medications on your list</h2>
          <p>
            Your doctor sets your medication list. Once they add one, its scheduled doses appear here
            and in Today's doses.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('doses')}>
            Go to today's doses
          </button>
        </div>
      )}

      {state.status === 'ready' && state.data.length > 0 && (
        <section className="stack">
          <div className="alert alert-info" role="note">
            This list is set by your doctor. To add, stop or change a medication, contact your care
            team.
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Medication</th>
                  <th scope="col">Dose</th>
                  <th scope="col">Schedule</th>
                  <th scope="col">Prescribed</th>
                </tr>
              </thead>
              <tbody>
                {state.data.map((med) => (
                  <tr key={med.id}>
                    <th scope="row">{med.name}</th>
                    <td>{med.strength}</td>
                    <td>{formatTimes(med.times)}</td>
                    <td>{formatDate(med.prescribedOn)}</td>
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
