import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { getHistory } from './api';
import { formatDate } from './dates';
import type { Screen } from './screens';
import { Badge, Button, EmptyState, LoadError, Skeleton, styles } from './ui';
import { useLoad } from './useLoad';

type Filter = 'all' | 'taken' | 'missed';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'taken', label: 'Taken' },
  { id: 'missed', label: 'Missed' },
];

export function HistoryScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { state, retry } = useLoad(getHistory);
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.h1}>
        Adherence history
      </Text>
      <View style={styles.cluster}>
        <Button label="Back to today's doses" onPress={() => onNavigate('doses')} />
      </View>
      <Text style={styles.muted}>Your own marked doses, kept for 30 years.</Text>

      {state.status === 'loading' && <Skeleton />}
      {state.status === 'error' && <LoadError title="Couldn't load your history." onRetry={retry} />}

      {state.status === 'ready' && state.data.length === 0 && (
        <EmptyState
          title="No marked doses yet"
          body="Doses you mark taken or missed appear here so you can see how you're doing."
          action={{ label: "Mark today's doses", onPress: () => onNavigate('doses'), variant: 'primary' }}
        />
      )}

      {state.status === 'ready' && state.data.length > 0 && (
        <View style={styles.stack}>
          <View style={styles.cluster}>
            {FILTERS.map((f) => (
              <Button key={f.id} label={f.label} pressed={filter === f.id} onPress={() => setFilter(f.id)} />
            ))}
          </View>
          {state.data
            .filter((h) => filter === 'all' || h.mark === filter)
            .map((h) => (
              <View key={h.doseId} style={styles.stackSm}>
                <Text style={[styles.body, styles.strong]}>
                  {`${h.medicationName} ${h.strength}`}
                </Text>
                <Text style={styles.muted}>
                  {`${formatDate(h.scheduledDate)} · ${h.scheduledTime}`}
                </Text>
                <Badge
                  label={h.mark === 'taken' ? 'Taken' : 'Missed'}
                  tone={h.mark === 'taken' ? 'success' : 'danger'}
                />
              </View>
            ))}
        </View>
      )}
    </ScrollView>
  );
}
