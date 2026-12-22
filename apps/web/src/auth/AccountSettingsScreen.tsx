import { useAuth0 } from '@auth0/auth0-react';
import { useEffect, useState } from 'react';
import { ApiError, UnauthorizedError, useApiFetch } from './api';
import { QrCode } from './QrCode';

type Step = 'loading' | 'off' | 'enabling' | 'on';

interface Props {
  onUnauthorized: () => void;
  onBack: () => void;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'That code is not correct. Check your app and try again.';
  }
  if (error instanceof ApiError && error.status === 403) {
    return 'Two-step sign-in is always on for clinician and admin accounts.';
  }
  return 'Something went wrong. Try again.';
}

export function AccountSettingsScreen({ onUnauthorized, onBack }: Props) {
  const { user } = useAuth0();
  const apiFetch = useApiFetch(onUnauthorized);
  const [step, setStep] = useState<Step>('loading');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    apiFetch<{ enabled: boolean }>('/me/mfa')
      .then(({ enabled }) => setStep(enabled ? 'on' : 'off'))
      .catch((failure) => {
        if (failure instanceof UnauthorizedError) return;
        setError(errorMessage(failure));
        setStep('off');
      });
  }, [apiFetch]);

  const run = async (action: () => Promise<void>) => {
    setError(undefined);
    try {
      await action();
    } catch (failure) {
      if (!(failure instanceof UnauthorizedError)) setError(errorMessage(failure));
    }
  };

  const startEnrolment = () =>
    run(async () => {
      const enrolment = await apiFetch<{ otpauthUri: string }>('/me/mfa/enrolment', { method: 'POST' });
      setOtpauthUri(enrolment.otpauthUri);
      setCode('');
      setStep('enabling');
    });

  const confirm = () =>
    run(async () => {
      await apiFetch('/me/mfa/confirm', { method: 'POST', body: { code } });
      setStep('on');
    });

  return (
    <>
      <div className="topbar">
        <span className="brand">Clinic Care</span>
        <span className="muted">{user?.name}</span>
      </div>
      <div className="auth auth-wide card stack">
        <h1>Account settings</h1>
        <div className="row row-first">
          <div>
            <strong>Two-step sign-in</strong>
            <p className="muted">Ask for a code from your authenticator app each time you sign in.</p>
          </div>
          {step === 'off' && (
            <span className="cluster">
              <span className="badge">Off</span>
              <button className="btn btn-primary" onClick={startEnrolment}>
                Turn on two-step sign-in
              </button>
            </span>
          )}
          {step === 'enabling' && <span className="badge">Setting up</span>}
          {step === 'on' && <span className="badge badge-success">On</span>}
          {step === 'loading' && <span className="skeleton skeleton-control"></span>}
        </div>
        {error && (
          <div className="note danger" role="alert">
            {error}
          </div>
        )}
        {step === 'enabling' && (
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void confirm();
            }}
          >
            <div className="note info">Authenticator app is the only second factor available.</div>
            <QrCode value={otpauthUri} />
            <div className="field">
              <label htmlFor="mfa-code">Code from your app</label>
              <input
                id="mfa-code"
                className="input code"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            </div>
            <div className="cluster">
              <button className="btn btn-primary" type="submit">
                Confirm and turn on
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setStep('off')}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {step === 'on' && (
          <div className="note success" role="status">
            Two-step sign-in is on. You will be asked for a code the next time you sign in.
          </div>
        )}
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
      </div>
    </>
  );
}
