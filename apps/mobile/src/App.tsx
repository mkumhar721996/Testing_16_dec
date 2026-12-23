import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import MedicationsScreen from './screens/MedicationsScreen';
import { SessionProvider, type Session } from './session/session';
import { tokens } from './theme/tokens';

// Placeholder until Auth0 sign-in lands.
const session: Session = { getAccessToken: async () => '', subject: '' };

export default function App(): React.JSX.Element {
  return (
    <SessionProvider value={session}>
      <SafeAreaView style={styles.root}>
        <StatusBar barStyle="dark-content" />
        <MedicationsScreen />
      </SafeAreaView>
    </SessionProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens['color-bg'] },
});
