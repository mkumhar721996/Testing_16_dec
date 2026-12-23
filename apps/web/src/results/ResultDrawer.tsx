import { flagLabel, formatDate, type PatientResult, typeLabel } from './types';

interface Props {
  result: PatientResult;
  onClose: () => void;
}

export function ResultDrawer({ result, onClose }: Props) {
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <div className="drawer-head">
          <h2 id="result-title" className="drawer-title">
            {result.name}
          </h2>
          <button className="btn btn-ghost" type="button" aria-label="Close result" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="drawer-body stack">
          <dl className="detail-grid">
            <dt>Type</dt>
            <dd>{typeLabel(result.type)}</dd>
            <dt>Taken</dt>
            <dd>{formatDate(result.takenOn)}</dd>
            <dt>Result</dt>
            <dd className="text-bold">{result.value}</dd>
            <dt>Status</dt>
            <dd>{flagLabel(result.flag)}</dd>
            <dt>Reviewed by</dt>
            <dd>{`${result.reviewedBy}, ${formatDate(result.reviewedAt)}`}</dd>
          </dl>
          {result.comment && (
            <div className="patient-bar stack">
              <span className="text-bold">Clinician comment</span>
              <p className="no-margin">{result.comment}</p>
            </div>
          )}
        </div>
        <div className="drawer-foot">
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
