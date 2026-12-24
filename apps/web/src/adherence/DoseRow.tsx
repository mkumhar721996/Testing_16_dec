import type { Dose, MarkValue } from './api';

const BADGE = {
  unmarked: { className: 'badge', label: 'Unmarked' },
  taken: { className: 'badge badge-success', label: 'Taken' },
  missed: { className: 'badge badge-danger', label: 'Missed' },
} as const;

interface Props {
  dose: Dose;
  onMark: (dose: Dose, mark: MarkValue) => void;
}

export function DoseRow({ dose, onMark }: Props) {
  const status = dose.mark ?? 'unmarked';
  const locked = !dose.markable;
  const badge = BADGE[status];
  const taken = dose.mark === 'taken';
  const missed = dose.mark === 'missed';
  const lockedProps = locked ? { 'aria-disabled': true as const } : {};

  return (
    <div className="dose" data-status={status} {...lockedProps}>
      <div className="dose-main">
        <strong>{dose.name}</strong> <span className={badge.className}>{badge.label}</span>
        <div className="dose-time">
          {dose.scheduledTime} · {dose.strength}
        </div>
      </div>
      <div className="dose-actions">
        <button
          type="button"
          className={`btn ${taken ? 'btn-secondary' : 'btn-primary'} btn-sm`}
          aria-pressed={taken}
          onClick={() => onMark(dose, 'taken')}
          {...lockedProps}
        >
          {missed ? 'Change to taken' : taken ? 'Marked taken' : 'Mark taken'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-pressed={missed}
          onClick={() => onMark(dose, 'missed')}
          {...lockedProps}
        >
          {taken ? 'Change to missed' : missed ? 'Marked missed' : 'Mark missed'}
        </button>
      </div>
    </div>
  );
}
