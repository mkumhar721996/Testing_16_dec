import React, { useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import { DosesScreen } from './adherence/DosesScreen';
import { HistoryScreen } from './adherence/HistoryScreen';
import { MedicationsScreen } from './adherence/MedicationsScreen';
import type { Screen } from './adherence/screens';
import { theme } from './theme';

export default function App(): React.JSX.Element {
  const [screen, setScreen] = useState<Screen>('doses');

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {screen === 'doses' && <DosesScreen onNavigate={setScreen} />}
      {screen === 'medications' && <MedicationsScreen onNavigate={setScreen} />}
      {screen === 'history' && <HistoryScreen onNavigate={setScreen} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.bg },
});
