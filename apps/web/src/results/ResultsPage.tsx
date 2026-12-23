import { useCallback, useEffect, useState } from 'react';
import './results.css';
import { ResultDrawer } from './ResultDrawer';
import { ResultRow } from './ResultRow';
import { fetchMyResults } from './resultsApi';
import type { PatientResult, ResultType } from './types';

type Filter = 'all' | ResultType;
type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; results: PatientResult[] };

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'lab', label: 'Lab results' },
  { id: 'test', label: 'Test results' },
];

export function ResultsPage() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<PatientResult | null>(null);

  const load = useCallback((signal?: AbortSignal) => {
    setState({ status: 'loading' });
    fetchMyResults(signal).then(
      (results) => setState({ status: 'ready', results }),
      () => {
        if (!signal?.aborted) setState({ status: 'error' });
      },
    );
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const rows = state.status === 'ready' ? state.results.filter((r) => filter === 'all' || r.type === filter) : [];

  return (
    <div className="stack">
      <h1 className="page-title">My results</h1>

      {state.status === 'loading' && (
        <div className="stack" role="status" aria-busy="true">
          <span className="note-meta">Loading your results…</span>
          <div className="skeleton skeleton-row" />
          <div className="skeleton skeleton-row" />
          <div className="skeleton skeleton-row" />
        </div>
      )}

      {state.status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <p className="text-bold no-margin">Your results did not load.</p>
          <p className="no-margin">
            The results service did not respond. Nothing has been changed. Try again in a moment.
          </p>
          <div className="cluster">
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => load()}>
              Retry
            </button>
          </div>
        </div>
      )}

      {state.status === 'ready' && state.results.length === 0 && (
        <div className="empty-state">
          <p className="text-bold">No results to show yet.</p>
          <p className="text-muted">
            Lab and test results appear here once a clinician has reviewed them. Questions about a test you had?
            Contact your clinic.
          </p>
        </div>
      )}

      {state.status === 'ready' && state.results.length > 0 && (
        <div className="stack">
          <p className="note-meta no-margin">Results appear here after a clinician has reviewed them.</p>
          <div className="cluster" role="group" aria-label="Filter by result type">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                className="chip"
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {rows.map((r) => (
              <ResultRow key={r.id} result={r} onView={setSelected} />
            ))}
          </div>
        </div>
      )}

      {selected && <ResultDrawer result={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
