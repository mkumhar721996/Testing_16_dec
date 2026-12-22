import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import { Auth0Provider, useAuth0 } from 'react-native-auth0';
import MfaSettingsScreen from './auth/MfaSettingsScreen';
import SignedInScreen from './auth/SignedInScreen';
import SignInScreen, { SignInMode } from './auth/SignInScreen';
import SignUpScreen from './auth/SignUpScreen';
import { config } from './config';
import { theme } from './theme';

type View = 'sign-in' | 'sign-up' | 'signed-up' | 'signed-in' | 'settings';

function isAccessDenied(error: unknown): boolean {
  const { type = '', message = '' } = (error ?? {}) as { type?: string; message?: string };
  return /access[_ ]denied/i.test(`${type} ${message}`);
}

function AuthFlow(): React.JSX.Element {
  const { authorize, clearSession, user } = useAuth0();
  const [view, setView] = useState<View>('sign-in');
  const [mode, setMode] = useState<SignInMode>('default');

  useEffect(() => {
    if (user) setView((current) => (current === 'sign-in' ? 'signed-in' : current));
  }, [user]);

  const onUnauthorized = useCallback(() => {
    setMode('session-required');
    setView('sign-in');
  }, []);

  const signIn = async (nextView: View, parameters: Record<string, unknown> = {}) => {
    try {
      await authorize({ audience: config.audience, ...parameters });
      setMode('default');
      setView(nextView);
    } catch (error) {
      if (isAccessDenied(error)) {
        setMode('second-factor-required');
        setView('sign-in');
      }
    }
  };

  const signOut = async () => {
    await clearSession();
    setMode('default');
    setView('sign-in');
  };

  switch (view) {
    case 'sign-up':
      return (
        <SignUpScreen
          created={false}
          onCreateAccount={() =>
            signIn('signed-up', { additionalParameters: { screen_hint: 'signup' } })
          }
          onContinue={() => {}}
          onBackToSignIn={() => setView('sign-in')}
        />
      );
    case 'signed-up':
      return (
        <SignUpScreen
          created
          onCreateAccount={() => {}}
          onContinue={() => setView('signed-in')}
          onBackToSignIn={() => {}}
        />
      );
    case 'signed-in':
      return (
        <SignedInScreen
          name={(user as { name?: string } | null)?.name}
          onOpenSettings={() => setView('settings')}
          onSignOut={signOut}
        />
      );
    case 'settings':
      return <MfaSettingsScreen onUnauthorized={onUnauthorized} onBack={() => setView('signed-in')} />;
    default:
      return (
        <SignInScreen
          mode={mode}
          onSignIn={() => signIn('signed-in')}
          onCreateAccount={() => setView('sign-up')}
        />
      );
  }
}

export default function App(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <Auth0Provider domain={config.domain} clientId={config.clientId}>
        <AuthFlow />
      </Auth0Provider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.bg },
});
