import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import type { Session } from './auth/session';
import CareRecordScreen from './care-record/CareRecordScreen';
import HomeScreen from './screens/HomeScreen';

interface Props {
  /** Supplied by sign-in (Identity epic); without one only the home screen renders. */
  session?: Session;
  patientId?: string;
  apiUrl?: string;
}

export default function App({ session, patientId, apiUrl = '' }: Props): React.JSX.Element {
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {session && patientId ? (
        <CareRecordScreen patientId={patientId} session={session} apiUrl={apiUrl} />
      ) : (
        <HomeScreen />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
});
