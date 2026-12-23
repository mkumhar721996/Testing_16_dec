import { flagLabel, formatDate, type PatientResult, typeLabel } from './types';

interface Props {
  result: PatientResult;
  onView: (result: PatientResult) => void;
}

export function ResultRow({ result, onView }: Props) {
  const taken = formatDate(result.takenOn);
  const badge = result.flag === 'in_range' ? 'badge-success' : 'badge-warning';
  return (
    <div className="note-row">
      <div className="result-row">
        <div>
          <div className="text-bold">{result.name}</div>
          <div className="note-meta">{`${typeLabel(result.type)}, taken ${taken}`}</div>
        </div>
        <div className="result-value">{result.value}</div>
        <div className="cluster">
          <span className={`badge ${badge}`}>{flagLabel(result.flag)}</span>
          <span className="note-meta">{`Reviewed ${formatDate(result.reviewedAt)}`}</span>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          aria-label={`View ${result.name} from ${taken}`}
          onClick={() => onView(result)}
        >
          View result
        </button>
      </div>
    </div>
  );
}
