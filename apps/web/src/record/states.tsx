export function LoadingState() {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading record">
      <div className="skeleton" style={{ height: 'var(--size-control-lg)', width: '40%' }} />
      <div className="rec-cols">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 'calc(var(--space-4) * 6.5)' }} />
        ))}
      </div>
    </div>
  );
}

export function DeniedState() {
  return (
    <div className="empty-state stack">
      <h1>You don't have access to this record</h1>
      <p className="text-muted">
        No record details are shown. Ask an administrator to add you to this patient's care team.
      </p>
    </div>
  );
}

export function ErrorAlert({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="alert alert-danger" role="alert">
      <div className="stack-sm">
        <strong>The record didn't load.</strong>
        <span>We couldn't reach the server. Your last saved changes are safe. Check your connection and try again.</span>
        <div className="cluster">
          <button className="btn btn-primary btn-sm" type="button" onClick={onRetry}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
