import { useAuth0 } from '@auth0/auth0-react';
import { SIGNED_UP_FLAG } from './auth-flags';

interface Props {
  /** True once the person is back from Auth0's sign-up page with a new account. */
  created: boolean;
  onContinue: () => void;
  onBackToSignIn: () => void;
}

export function SignUpScreen({ created, onContinue, onBackToSignIn }: Props) {
  const { loginWithRedirect } = useAuth0();

  if (created) {
    return (
      <div className="auth card stack">
        <h1>Your account is ready</h1>
        <div className="note success" role="status">
          Your patient account has been created and you are signed in.
        </div>
        <button className="btn btn-primary" onClick={onContinue}>
          Continue
        </button>
      </div>
    );
  }

  const createAccount = () => {
    sessionStorage.setItem(SIGNED_UP_FLAG, '1');
    void loginWithRedirect({ authorizationParams: { screen_hint: 'signup' } });
  };

  return (
    <div className="auth card stack">
      <h1>Create a patient account</h1>
      <p className="muted">For patients only. Clinic staff are invited by an admin.</p>
      <p className="muted">You will choose your email and password on the Auth0 sign-up page.</p>
      <button className="btn btn-primary" onClick={createAccount}>
        Create account
      </button>
      <p className="muted">
        Already have an account?{' '}
        <a
          href="#sign-in"
          onClick={(event) => {
            event.preventDefault();
            onBackToSignIn();
          }}
        >
          Sign in
        </a>
      </p>
    </div>
  );
}
