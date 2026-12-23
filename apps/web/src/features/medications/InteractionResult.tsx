import { useEffect, useRef } from 'react';
import type { InteractionHit } from './medicationsApi';

interface InteractionResultProps {
  medication: string;
  interactions: InteractionHit[];
  onChange: () => void;
}

export function InteractionResult({ medication, interactions, onChange }: InteractionResultProps) {
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => alertRef.current?.focus(), []);

  return (
    <div className="alert alert-warning" role="alert" tabIndex={-1} ref={alertRef}>
      <p className="text-bold" style={{ margin: 0 }}>
        Interaction found for {medication}
      </p>
      {interactions.map((hit) => (
        <p className="hit" style={{ margin: 0 }} key={`${hit.kind}-${hit.with}`}>
          {hit.message}
        </p>
      ))}
      <p style={{ margin: 0 }}>
        The prescription is not saved yet. Review it, then choose Save prescription to record it anyway.
      </p>
      <div className="cluster" style={{ marginTop: 'var(--space-2)' }}>
        <button className="btn btn-secondary btn-sm" type="button" onClick={onChange}>
          Change prescription
        </button>
      </div>
    </div>
  );
}
