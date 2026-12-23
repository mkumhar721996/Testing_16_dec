import React, { useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Text } from 'react-native';
import AvailabilityScreen from './availability/AvailabilityScreen';
import { Session } from './availability/availabilityClient';
import HomeScreen from './screens/HomeScreen';
import { theme } from './theme';

/** `session` comes from the Auth0 sign-in story; without it Availability asks the user to sign in. */
export default function App({ session }: { session?: Session }): React.JSX.Element {
  const [screen, setScreen] = useState<'home' | 'availability'>('home');

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {screen === 'availability' && session ? (
        <AvailabilityScreen session={session} />
      ) : (
        <>
          <HomeScreen onOpenAvailability={() => setScreen('availability')} />
          {screen === 'availability' && <Text style={styles.notice}>Sign in to open availability.</Text>}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme['color-bg'] },
  notice: { padding: theme['space-3'], color: theme['color-danger'], fontSize: theme['font-size-md'] },
});
