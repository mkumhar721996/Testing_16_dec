import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { DoseRow } from './DoseRow';
import type { Screen } from './screens';
import { Alert, Button, EmptyState, LoadError, Skeleton, styles, Toast } from './ui';
import { useDoses } from './useDoses';

export function DosesScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { status, today, yesterday, message, retry, mark } = useDoses();
  const empty = today.length === 0 && yesterday.length === 0;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.h1}>
          Today's doses
        </Text>
        <View style={styles.cluster}>
          <Button label="My medications" onPress={() => onNavigate('medications')} />
          <Button label="Adherence history" onPress={() => onNavigate('history')} />
        </View>
        <Text style={styles.muted}>
          Mark each dose separately. Your doctor sets this list; to change it, contact your care team.
        </Text>

        {status === 'loading' && <Skeleton />}
        {status === 'error' && <LoadError title="Couldn't load your doses." onRetry={retry} />}

        {status === 'ready' && empty && (
          <EmptyState
            title="No doses to mark"
            body="Your doctor hasn't added any medications yet, so nothing is scheduled. Doses appear here once they do."
            action={{ label: 'View my medications', onPress: () => onNavigate('medications') }}
          />
        )}

        {status === 'ready' && today.length > 0 && (
          <View style={styles.stack}>
            <Text style={styles.dayTitle}>Today</Text>
            <View style={styles.stackSm}>
              {today.map((dose) => (
                <DoseRow key={dose.id} dose={dose} onMark={mark} />
              ))}
            </View>
            <Alert tone="info" role="none">
              Doses from earlier days can no longer be marked.
            </Alert>
          </View>
        )}

        {status === 'ready' && yesterday.length > 0 && (
          <View style={styles.stack}>
            <Text style={styles.dayTitle}>Yesterday</Text>
            <Alert tone="warning" role="none">
              The day of these doses has passed. Unmarked doses stay unmarked and marks can't be changed.
            </Alert>
            <View style={styles.stackSm}>
              {yesterday.map((dose) => (
                <DoseRow key={dose.id} dose={dose} onMark={mark} />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      {message && <Toast message={message} />}
    </View>
  );
}
