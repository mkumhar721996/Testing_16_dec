import { useAuth0 } from '@auth0/auth0-react';
import { useState } from 'react';

export type SignInMode = 'default' | 'second-factor-required' | 'session-required';

interface Props {
  mode: SignInMode;
  onCreateAccount: () => void;
}

export function SignInScreen({ mode, onCreateAccount }: Props) {
  const { loginWithRedirect } = useAuth0();
  const [redirecting, setRedirecting] = useState(false);

  const signIn = () => {
    setRedirecting(true);
    void loginWithRedirect();
  };

  if (redirecting) {
    return (
      <div className="auth card stack">
        <h1>Sign in</h1>
        <div className="note info" role="status">
          <span className="spinner" aria-hidden="true"></span> Taking you to the Auth0 sign-in page…
        </div>
        <div className="skeleton skeleton-control"></div>
      </div>
    );
  }

  if (mode === 'second-factor-required') {
    return (
      <div className="auth card stack">
        <h1>You are not signed in</h1>
        <div className="note danger" role="alert">
          A second factor is required for clinician and admin accounts. Enter the code from your
          authenticator app to sign in.
        </div>
        <button className="btn btn-primary" onClick={signIn}>
          Enter authenticator code
        </button>
      </div>
    );
  }

  if (mode === 'session-required') {
    return (
      <div className="auth card stack">
        <h1>Session required</h1>
        <div className="note danger" role="alert">
          The Common API refused the request (401): there is no valid Auth0 sign-in. Sign in again
          to continue.
        </div>
        <button className="btn btn-primary" onClick={signIn}>
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="auth card stack">
      <h1>Sign in</h1>
      <p className="muted">
        You have no active session. Sign in with your Clinic Care account; you will go to the Auth0
        sign-in page.
      </p>
      <button className="btn btn-primary" onClick={signIn}>
        Sign in
      </button>
      <p className="muted">
        New patient?{' '}
        <a
          href="#create-account"
          onClick={(event) => {
            event.preventDefault();
            onCreateAccount();
          }}
        >
          Create a patient account
        </a>
      </p>
    </div>
  );
}
