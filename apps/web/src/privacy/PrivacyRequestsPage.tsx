import { useCallback, useEffect, useState } from 'react';
import { MyRequest, PrivacyApi, privacyApi, RequestStatus, RequestType, Submitted } from './api';
import { formatDate } from './format';
import { Drawer, Modal } from './Overlay';

const TYPE_LABEL: Record<RequestType, string> = { copy: 'Copy of record', erasure: 'Erasure' };
const STATUS: Record<RequestStatus, { label: string; badge: string }> = {
  open: { label: 'Received', badge: 'badge-info' },
  extended: { label: 'Extended', badge: 'badge-warning' },
  fulfilled: { label: 'Completed', badge: 'badge-success' },
};

type Panel = 'copy' | 'erasure' | 'confirm-erasure' | null;

export function PrivacyRequestsPage({ api = privacyApi }: { api?: PrivacyApi }) {
  const [requests, setRequests] = useState<MyRequest[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [received, setReceived] = useState<Submitted | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);

  const load = useCallback(async () => {
    setLoadFailed(false);
    setRequests(null);
    try {
      setRequests(await api.mine());
    } catch {
      setLoadFailed(true);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const open = (next: Panel) => {
    setNote('');
    setPanel(next);
  };

  async function submit(type: RequestType) {
    setBusy(true);
    setSubmitFailed(false);
    setReceived(null);
    try {
      setReceived(await api.submit(type, note.trim() || undefined));
      setPanel(null);
      void load();
    } catch {
      setPanel(null);
      setSubmitFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack page">
      <div>
        <p className="field-hint">Your health record</p>
        <h1>Copy or erasure of your record</h1>
      </div>
      <div className="toolbar">
        <span className="badge">Signed in as the patient</span>
      </div>

      {received && (
        <div className="alert alert-success" role="status">
          <div>
            <strong>Request received.</strong>{' '}
            {received.type === 'copy'
              ? `We got your request for a copy of your record on ${formatDate(received.submittedAt)}. Reference ${received.reference}. You will have it within 30 days, by ${formatDate(received.dueAt)}.`
              : `We got your erasure request on ${formatDate(received.submittedAt)}. Reference ${received.reference}. Your personal data will be removed within 30 days, by ${formatDate(received.dueAt)}. Your clinical record is kept under retention rules.`}
          </div>
        </div>
      )}
      {submitFailed && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>We couldn't submit your request.</strong> Nothing was sent. Try again.
          </div>
        </div>
      )}

      {loadFailed && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>We couldn't load your requests.</strong> Your record is not affected. Check your
            connection and try again.
            <div>
              <button className="btn btn-secondary btn-sm" type="button" onClick={() => void load()}>
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {!loadFailed && requests === null && (
        <div className="stack" aria-busy="true">
          <div className="skeleton" style={{ height: 'calc(var(--size-control-lg) * 1.5)' }} />
          <div className="skeleton" style={{ height: 'calc(var(--size-control-lg) * 1.5)' }} />
          <div className="skeleton" style={{ height: 'calc(var(--size-control-lg) * 2)' }} />
        </div>
      )}

      {requests && (
        <div className="stack">
          <div className="opt">
            <div className="opt-body">
              <h2>Copy of your record</h2>
              <p>
                A PDF and a machine-readable file with your profile, medical history, allergies,
                conditions and documents.
              </p>
            </div>
            <button className="btn btn-primary" type="button" onClick={() => open('copy')}>
              Request copy
            </button>
          </div>
          <div className="opt">
            <div className="opt-body">
              <h2>Erasure of your personal data</h2>
              <p>
                Your personal data stops showing on your record. Your clinical record is kept under
                retention rules.
              </p>
            </div>
            <button className="btn btn-secondary" type="button" onClick={() => open('erasure')}>
              Request erasure
            </button>
          </div>
          <section className="stack" aria-labelledby="my-req">
            <div className="sec-head">
              <h2 id="my-req">Your requests</h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Reference</th>
                    <th scope="col">Request</th>
                    <th scope="col">Submitted</th>
                    <th scope="col">Answer due</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td>{r.reference}</td>
                      <td>{TYPE_LABEL[r.type]}</td>
                      <td className="nowrap">{formatDate(r.submittedAt)}</td>
                      <td className="nowrap">{formatDate(r.dueAt)}</td>
                      <td>
                        <span className={`badge ${STATUS[r.status].badge}`}>{STATUS[r.status].label}</span>
                        {r.notices.map((n) => (
                          <div className="field-hint" key={n.sentAt}>
                            Extended: new answer date {formatDate(n.newDueAt)}
                          </div>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {panel === 'copy' && (
        <Drawer label="Request a copy" onClose={() => setPanel(null)}>
          <div className="stack">
            <h2>Request a copy of your record</h2>
            <p>
              You will get a PDF and a machine-readable file with your profile, medical history,
              allergies, conditions and documents.
            </p>
            <div className="field">
              <label htmlFor="c-note">Note for the admin (optional)</label>
              <textarea
                className="textarea"
                id="c-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <span className="field-hint">For example, which clinic you need it for.</span>
            </div>
            <div className="cluster">
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() => void submit('copy')}
              >
                Submit request
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => setPanel(null)}>
                Cancel
              </button>
            </div>
          </div>
        </Drawer>
      )}

      {panel === 'erasure' && (
        <Drawer label="Request erasure" onClose={() => setPanel(null)}>
          <div className="stack">
            <h2>Request erasure of your personal data</h2>
            <div className="field">
              <label htmlFor="e-reason">Reason (optional)</label>
              <textarea
                className="textarea"
                id="e-reason"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="cluster">
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => setPanel('confirm-erasure')}
              >
                Continue
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => setPanel(null)}>
                Cancel
              </button>
            </div>
          </div>
        </Drawer>
      )}

      {panel === 'confirm-erasure' && (
        <Modal label="Submit erasure request?" onClose={() => setPanel(null)}>
          <div className="stack">
            <h2>Submit erasure request?</h2>
            <p>
              Once an admin completes it, your name, contact details and other personal data no longer
              show on your record. Your clinical record is not deleted: it is kept under retention
              rules.
            </p>
            <div className="cluster">
              <button
                className="btn btn-danger"
                type="button"
                disabled={busy}
                onClick={() => void submit('erasure')}
              >
                Submit erasure request
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => setPanel(null)}>
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
