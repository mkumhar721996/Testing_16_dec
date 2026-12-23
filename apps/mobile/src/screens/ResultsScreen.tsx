import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { fetchMyResults } from '../results/resultsApi';
import { flagLabel, formatDate, type PatientResult, type ResultType, typeLabel } from '../results/types';
import { theme } from '../theme';

type Filter = 'all' | ResultType;
type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; results: PatientResult[] };

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'lab', label: 'Lab results' },
  { id: 'test', label: 'Test results' },
];

export default function ResultsScreen(): React.JSX.Element {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<PatientResult | null>(null);

  const load = useCallback(() => {
    setState({ status: 'loading' });
    fetchMyResults().then(
      (results) => setState({ status: 'ready', results }),
      () => setState({ status: 'error' }),
    );
  }, []);

  useEffect(load, [load]);

  const rows = state.status === 'ready' ? state.results.filter((r) => filter === 'all' || r.type === filter) : [];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>
        My results
      </Text>

      {state.status === 'loading' && <Text style={styles.meta}>Loading your results…</Text>}

      {state.status === 'error' && (
        <View accessibilityRole="alert" style={styles.alert}>
          <Text style={styles.bold}>Your results did not load.</Text>
          <Text style={styles.body}>
            The results service did not respond. Nothing has been changed. Try again in a moment.
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Retry" onPress={load} style={styles.button}>
            <Text style={styles.buttonText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {state.status === 'ready' && state.results.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.bold}>No results to show yet.</Text>
          <Text style={styles.meta}>
            Lab and test results appear here once a clinician has reviewed them. Questions about a test you had?
            Contact your clinic.
          </Text>
        </View>
      )}

      {state.status === 'ready' && state.results.length > 0 && (
        <>
          <Text style={styles.meta}>Results appear here after a clinician has reviewed them.</Text>
          <View style={styles.chips}>
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="button"
                  accessibilityLabel={f.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => setFilter(f.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={active ? styles.chipTextActive : styles.body}>{f.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {rows.map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              accessibilityLabel={`View ${r.name} from ${formatDate(r.takenOn)}`}
              onPress={() => setSelected(r)}
              style={styles.row}
            >
              <Text style={styles.bold}>{r.name}</Text>
              <Text style={styles.meta}>{`${typeLabel(r.type)}, taken ${formatDate(r.takenOn)}`}</Text>
              <Text style={styles.value}>{r.value}</Text>
              <Text style={[styles.status, r.flag === 'in_range' ? styles.inRange : styles.outOfRange]}>
                {flagLabel(r.flag)}
              </Text>
              <Text style={styles.meta}>{`Reviewed ${formatDate(r.reviewedAt)}`}</Text>
            </Pressable>
          ))}
        </>
      )}

      <Modal visible={selected !== null} animationType="slide" onRequestClose={() => setSelected(null)}>
        {selected && (
          <ScrollView contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.title}>
              {selected.name}
            </Text>
            <Text style={styles.body}>{`Type: ${typeLabel(selected.type)}`}</Text>
            <Text style={styles.body}>{`Taken: ${formatDate(selected.takenOn)}`}</Text>
            <Text style={styles.value}>{`Result: ${selected.value}`}</Text>
            <Text style={styles.body}>{`Status: ${flagLabel(selected.flag)}`}</Text>
            <Text style={styles.body}>{`Reviewed by: ${selected.reviewedBy}, ${formatDate(selected.reviewedAt)}`}</Text>
            {selected.comment && (
              <View style={styles.comment}>
                <Text style={styles.bold}>Clinician comment</Text>
                <Text style={styles.body}>{selected.comment}</Text>
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close result"
              onPress={() => setSelected(null)}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Close</Text>
            </Pressable>
          </ScrollView>
        )}
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.space[3], gap: theme.space[3] },
  title: { fontSize: theme.fontSize.xl, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  body: { fontSize: theme.fontSize.md, color: theme.color.fg },
  bold: { fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  meta: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  value: { fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  chip: {
    minHeight: theme.controlLg,
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
  },
  chipActive: { backgroundColor: theme.color.infoSubtle, borderColor: theme.color.primary },
  chipTextActive: { fontSize: theme.fontSize.md, color: theme.color.primary },
  row: {
    minHeight: theme.controlLg,
    gap: theme.space[1],
    paddingVertical: theme.space[3],
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.color.border,
  },
  status: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.bold },
  inRange: { color: theme.color.success },
  outOfRange: { color: theme.color.warning },
  empty: { gap: theme.space[2], padding: theme.space[4], backgroundColor: theme.color.bgSubtle, borderRadius: theme.radius.md },
  alert: {
    gap: theme.space[2],
    padding: theme.space[3],
    backgroundColor: theme.color.dangerSubtle,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.danger,
    borderRadius: theme.radius.md,
  },
  comment: { gap: theme.space[2], padding: theme.space[3], backgroundColor: theme.color.bgSubtle, borderRadius: theme.radius.md },
  button: {
    minHeight: theme.controlLg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    backgroundColor: theme.color.bg,
  },
  buttonText: { fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
});
