import React from 'react';
import { Text, View } from 'react-native';
import { Button, layout, Note } from './ui';

interface Props {
  /** True once Auth0's sign-up page has returned with a new account. */
  created: boolean;
  onCreateAccount: () => void;
  onContinue: () => void;
  onBackToSignIn: () => void;
}

export default function SignUpScreen({
  created,
  onCreateAccount,
  onContinue,
  onBackToSignIn,
}: Props): React.JSX.Element {
  if (created) {
    return (
      <View style={layout.screen}>
        <Text style={layout.title}>Your account is ready</Text>
        <Note tone="success">Your patient account has been created and you are signed in.</Note>
        <Button label="Continue" onPress={onContinue} />
      </View>
    );
  }

  return (
    <View style={layout.screen}>
      <Text style={layout.title}>Create a patient account</Text>
      <Text style={layout.muted}>For patients only. Clinic staff are invited by an admin.</Text>
      <Text style={layout.muted}>You will choose your email and password on the Auth0 sign-up page.</Text>
      <Button label="Create account" onPress={onCreateAccount} />
      <Button label="Back to sign in" variant="ghost" onPress={onBackToSignIn} />
    </View>
  );
}
