import React from 'react';
import { Text, View } from 'react-native';
import { Button, layout, Note } from './ui';

export type SignInMode = 'default' | 'second-factor-required' | 'session-required';

interface Props {
  mode: SignInMode;
  onSignIn: () => void;
  onCreateAccount: () => void;
}

export default function SignInScreen({ mode, onSignIn, onCreateAccount }: Props): React.JSX.Element {
  if (mode === 'second-factor-required') {
    return (
      <View style={layout.screen}>
        <Text style={layout.title}>You are not signed in</Text>
        <Note tone="danger">A second factor is required for clinician and admin accounts.</Note>
        <Button label="Enter authenticator code" onPress={onSignIn} />
      </View>
    );
  }

  if (mode === 'session-required') {
    return (
      <View style={layout.screen}>
        <Text style={layout.title}>Session required</Text>
        <Note tone="danger">
          The Common API refused the request: there is no valid Auth0 sign-in. Sign in again to
          continue.
        </Note>
        <Button label="Sign in" onPress={onSignIn} />
      </View>
    );
  }

  return (
    <View style={layout.screen}>
      <Text style={layout.brand}>Clinic Care</Text>
      <Text style={layout.title}>Sign in</Text>
      <Text style={layout.muted}>You will go to the Auth0 sign-in page.</Text>
      <Button label="Sign in" onPress={onSignIn} />
      <Button label="Create a patient account" variant="ghost" onPress={onCreateAccount} />
    </View>
  );
}
