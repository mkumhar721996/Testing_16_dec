import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import RecordScreen from './record/RecordScreen';
import HomeScreen from './screens/HomeScreen';
import { theme } from './theme';

/** Navigation is out of scope: the host passes the patient whose record to open. */
export interface RecordRoute {
  patientId: string;
}

export default function App({ recordRoute }: { recordRoute?: RecordRoute }): React.JSX.Element {
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {recordRoute ? <RecordScreen patientId={recordRoute.patientId} /> : <HomeScreen />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.bg },
});
