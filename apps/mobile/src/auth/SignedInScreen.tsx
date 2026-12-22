import React from 'react';
import { Text, View } from 'react-native';
import { Button, layout, Note } from './ui';

interface Props {
  name?: string;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export default function SignedInScreen({ name, onOpenSettings, onSignOut }: Props): React.JSX.Element {
  return (
    <View style={layout.screen}>
      <Text style={layout.title}>You are signed in</Text>
      <Note tone="success">{`Welcome back${name ? `, ${name}` : ''}.`}</Note>
      <Button label="Account settings" onPress={onOpenSettings} />
      <Button label="Sign out" variant="ghost" onPress={onSignOut} />
    </View>
  );
}
