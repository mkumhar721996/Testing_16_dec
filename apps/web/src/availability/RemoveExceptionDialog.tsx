import { useRef } from 'react';
import { AvailabilityException } from './availabilityClient';
import { formatRange } from './format';
import { useModalFocus } from './useModalFocus';

type Props = { exception: AvailabilityException; onRemove: () => void; onClose: () => void };

export function RemoveExceptionDialog({ exception, onRemove, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, onClose);
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div ref={dialogRef} className="modal stack" role="dialog" aria-modal="true" aria-labelledby="rm-t">
        <h2 id="rm-t" className="card-title">
          Remove this exception?
        </h2>
        <p>
          {exception.note ? `${exception.note}, ` : ''}
          {formatRange(exception.startDate, exception.endDate)} will be removed and your weekly hours apply on those
          days again. Patients can book open slots then.
        </p>
        <div className="cluster">
          <button type="button" className="btn btn-danger" onClick={onRemove}>
            Remove exception
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Keep exception
          </button>
        </div>
      </div>
    </>
  );
}
