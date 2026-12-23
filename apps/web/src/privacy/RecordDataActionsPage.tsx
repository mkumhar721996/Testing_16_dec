import { useEffect, useRef, useState } from 'react';
import { ApiError, PrivacyApi, privacyApi } from './api';

type Action = 'export' | 'delete';
type Result = { action: Action; kind: 'refused' | 'failed' | 'done' };

interface Props {
  api?: PrivacyApi;
  patientId: string;
  patientName?: string;
}

export function RecordDataActionsPage({ api = privacyApi, patientId, patientName }: Props) {
  const [result, setResult] = useState<Result | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    alertRef.current?.focus();
  }, [result]);

  // The API enforces admin-only; this page only shows its answer.
  async function run(action: Action) {
    try {
      await (action === 'export' ? api.exportRecord(patientId) : api.deleteRecord(patientId));
      setResult({ action, kind: 'done' });
    } catch (error) {
      setResult({ action, kind: error instanceof ApiError && error.status === 403 ? 'refused' : 'failed' });
    }
  }

  return (
    <div className="stack page">
      <div>
        <p className="field-hint">Patient record</p>
        <h1>{patientName ?? patientId}: record data</h1>
      </div>
      <div className="toolbar">
        <span className="badge">Signed in as a clinician</span>
      </div>

      {result?.kind === 'refused' && result.action === 'export' && (
        <div className="alert alert-danger" role="alert" tabIndex={-1} ref={alertRef}>
          <div>
            <strong>Export refused.</strong> Only an admin can export a patient's record. Ask an admin
            to fulfil the copy request.
          </div>
        </div>
      )}
      {result?.kind === 'refused' && result.action === 'delete' && (
        <div className="alert alert-danger" role="alert" tabIndex={-1} ref={alertRef}>
          <div>
            <strong>Deletion refused.</strong> Only an admin can delete a patient's record. The record
            is unchanged.
          </div>
        </div>
      )}
      {result?.kind === 'failed' && (
        <div className="alert alert-danger" role="alert" tabIndex={-1} ref={alertRef}>
          <div>
            <strong>We couldn't {result.action} the record.</strong> Nothing was changed. Try again.
          </div>
        </div>
      )}
      {result?.kind === 'done' && (
        <div className="alert alert-success" role="status">
          <div>
            <strong>{result.action === 'export' ? 'Export complete.' : 'Deletion complete.'}</strong>
          </div>
        </div>
      )}

      <div className="panel stack">
        <p>
          Personal data can be exported or deleted by an admin only, after the patient submits a
          request.
        </p>
        <div className="cluster">
          <button className="btn btn-secondary" type="button" onClick={() => void run('export')}>
            Export record
          </button>
          <button className="btn btn-danger" type="button" onClick={() => void run('delete')}>
            Delete record
          </button>
        </div>
      </div>
    </div>
  );
}
