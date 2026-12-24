import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { getMedications } from './api';
import { formatDate, formatTimes } from './dates';
import type { Screen } from './screens';
import { Alert, Button, EmptyState, LoadError, Skeleton, styles } from './ui';
import { useLoad } from './useLoad';

export function MedicationsScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { state, retry } = useLoad(getMedications);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.h1}>
        My medications
      </Text>
      <View style={styles.cluster}>
        <Button label="Back to today's doses" onPress={() => onNavigate('doses')} />
      </View>

      {state.status === 'loading' && <Skeleton />}
      {state.status === 'error' && <LoadError title="Couldn't load your medications." onRetry={retry} />}

      {state.status === 'ready' && state.data.length === 0 && (
        <EmptyState
          title="No medications on your list"
          body="Your doctor sets your medication list. Once they add one, its scheduled doses appear here and in Today's doses."
          action={{ label: "Go to today's doses", onPress: () => onNavigate('doses') }}
        />
      )}

      {state.status === 'ready' && state.data.length > 0 && (
        <View style={styles.stack}>
          <Alert tone="info" role="none">
            This list is set by your doctor. To add, stop or change a medication, contact your care team.
          </Alert>
          {state.data.map((med) => (
            <View key={med.id} style={styles.stackSm}>
              <Text style={[styles.body, styles.strong]}>{med.name}</Text>
              <Text style={styles.muted}>Dose: {med.strength}</Text>
              <Text style={styles.muted}>Schedule: {formatTimes(med.times)}</Text>
              <Text style={styles.muted}>Prescribed: {formatDate(med.prescribedOn)}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
