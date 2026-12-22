import { useAuth0 } from '@auth0/auth0-react';
import { useCallback, useState } from 'react';
import { AccountSettingsScreen } from './auth/AccountSettingsScreen';
import { SIGNED_UP_FLAG } from './auth/auth-flags';
import { SignedInScreen } from './auth/SignedInScreen';
import { SignInScreen } from './auth/SignInScreen';
import { SignUpScreen } from './auth/SignUpScreen';

type View = 'home' | 'sign-up' | 'settings';

export function App() {
  const { isLoading, isAuthenticated, error } = useAuth0();
  const [view, setView] = useState<View>('home');
  const [sessionRequired, setSessionRequired] = useState(false);
  const [justSignedUp, setJustSignedUp] = useState(() => sessionStorage.getItem(SIGNED_UP_FLAG) !== null);
  const onUnauthorized = useCallback(() => setSessionRequired(true), []);

  const finishSignUp = () => {
    sessionStorage.removeItem(SIGNED_UP_FLAG);
    setJustSignedUp(false);
  };

  let screen;
  if (isLoading) {
    screen = <div className="auth card stack skeleton skeleton-card" aria-busy="true"></div>;
  } else if (sessionRequired) {
    screen = <SignInScreen mode="session-required" onCreateAccount={() => setView('sign-up')} />;
  } else if (!isAuthenticated) {
    const accessDenied = (error as { error?: string } | undefined)?.error === 'access_denied';
    screen =
      view === 'sign-up' ? (
        <SignUpScreen created={false} onContinue={() => {}} onBackToSignIn={() => setView('home')} />
      ) : (
        <SignInScreen
          mode={accessDenied ? 'second-factor-required' : 'default'}
          onCreateAccount={() => setView('sign-up')}
        />
      );
  } else if (view === 'settings') {
    screen = (
      <AccountSettingsScreen onUnauthorized={onUnauthorized} onBack={() => setView('home')} />
    );
  } else if (justSignedUp) {
    screen = <SignUpScreen created onContinue={finishSignUp} onBackToSignIn={() => {}} />;
  } else {
    screen = <SignedInScreen onOpenSettings={() => setView('settings')} />;
  }

  return (
    <div className="page">
      {view !== 'settings' && <div className="brand">Clinic Care</div>}
      {screen}
    </div>
  );
}
