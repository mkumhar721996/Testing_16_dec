import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSession } from '../session';
import { theme } from '../theme';
import ReadingForm from './ReadingForm';
import { ApiError, createReadingsApi } from './readingsApi';
import { FieldError, Reading, ReadingDraft, ReadingType, TYPE_LABELS } from './types';
import { Button, Notice } from './ui';

type Status = 'loading' | 'ready' | 'error';
type Filter = 'all' | ReadingType;
type Editing = { reading: Reading | null } | null;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  ...(Object.keys(TYPE_LABELS) as ReadingType[]).map((id) => ({ id, label: TYPE_LABELS[id] })),
];

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

const formatValue = (r: Reading) =>
  r.type === 'blood_pressure' ? `${r.value}/${r.valueSecondary} mmHg` : `${r.value} ${r.unit}`;

export default function ReadingsScreen(): React.JSX.Element {
  const { apiBaseUrl, accessToken, role } = useSession();
  const isPatient = role === 'patient';
  const api = useMemo(
    () => (accessToken ? createReadingsApi(apiBaseUrl, accessToken) : null),
    [apiBaseUrl, accessToken],
  );

  const [status, setStatus] = useState<Status>('loading');
  const [readings, setReadings] = useState<Reading[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<Editing>(null);
  const [forbidden, setForbidden] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!api || !isPatient) {
      setStatus(isPatient ? 'error' : 'ready');
      return;
    }
    setStatus('loading');
    try {
      setReadings(await api.list());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [api, isPatient]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  /** Server history is the truth: re-fetch after every change instead of patching local state. */
  async function refresh() {
    if (api) setReadings(await api.list());
  }

  async function save(draft: ReadingDraft): Promise<FieldError[]> {
    const reading = editing?.reading ?? null;
    if (!api) return [{ field: 'form', code: 'invalid', message: 'Sign in to save readings.' }];
    try {
      if (reading) await api.update(reading.id, draft);
      else await api.create(draft);
      await refresh();
      setEditing(null);
      setToast(reading ? 'Reading updated' : 'Reading saved');
      return [];
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setEditing(null);
        setForbidden(true);
        return [];
      }
      if (err instanceof ApiError && err.errors.length) return err.errors;
      return [{ field: 'form', code: 'invalid', message: 'Your reading was not saved. Try again.' }];
    }
  }

  async function remove(reading: Reading) {
    if (!api) return;
    try {
      await api.remove(reading.id);
      await refresh();
      setToast('Reading deleted');
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setForbidden(true);
      else setStatus('error');
    }
  }

  function confirmDelete(reading: Reading) {
    Alert.alert(
      'Delete this reading?',
      "This removes the reading from your history on the web and mobile apps. You can't undo this.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete reading', style: 'destructive', onPress: () => void remove(reading) },
      ],
    );
  }

  const visible = readings.filter((r) => filter === 'all' || r.type === filter);
  const showHeaderLog = isPatient && (forbidden || status === 'error' || (status === 'ready' && readings.length > 0));
  const logButton = <Button label="Log reading" variant="primary" onPress={() => setEditing({ reading: null })} />;

  function content() {
    if (!isPatient) {
      return (
        <Notice tone="info" title="Readings are entered by patients">
          {`Signed in as a ${role}. You can't log, edit or delete readings here. Patient trends are in the clinician view.`}
        </Notice>
      );
    }
    if (forbidden) {
      return (
        <Notice
          tone="danger"
          title="You can only edit your own readings"
          action={
            <Button
              label="Back to my readings"
              small
              onPress={() => {
                setForbidden(false);
                void load();
              }}
            />
          }
        >
          This reading belongs to another patient, so the change was refused. Go back to your own history to edit or delete your readings.
        </Notice>
      );
    }
    if (status === 'loading') {
      return (
        <View accessibilityRole="progressbar" accessibilityLabel="Loading your readings" style={styles.stack}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.skeleton} />
          ))}
        </View>
      );
    }
    if (status === 'error') {
      return (
        <Notice
          tone="danger"
          title="Your readings did not load"
          action={<Button label="Retry" small onPress={() => void load()} />}
        >
          The connection dropped before your history arrived. Nothing was changed. Try again.
        </Notice>
      );
    }
    if (readings.length === 0) {
      return (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No readings yet</Text>
          <Text style={styles.muted}>
            Log your first weight, blood pressure, glucose or activity reading to start your history.
          </Text>
          {logButton}
        </View>
      );
    }
    return (
      <FlatList
        data={visible}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.stack}
        ListHeaderComponent={
          <View style={styles.stack}>
            <View style={styles.chips}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter ${f.label}`}
                  accessibilityState={{ selected: filter === f.id }}
                  onPress={() => setFilter(f.id)}
                  style={[styles.chip, filter === f.id && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, filter === f.id && styles.chipTextSelected]}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.muted} accessibilityLiveRegion="polite">
              {`${visible.length} ${visible.length === 1 ? 'reading' : 'readings'}${filter === 'all' ? '' : ` of ${TYPE_LABELS[filter].toLowerCase()}`}`}
            </Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.muted}>No readings of this type yet. Choose Log reading to add one.</Text>}
        ListFooterComponent={
          <Text style={styles.muted}>
            Readings older than 30 years are not shown. Your history is the same on the web and mobile apps.
          </Text>
        }
        renderItem={({ item: r }) => (
          <View style={styles.row}>
            <View style={styles.rowHead}>
              <Text style={styles.small}>{formatWhen(r.measuredAt)}</Text>
              <View style={styles.badge}>
                <Text style={styles.small}>{r.source === 'web' ? 'Web' : 'Mobile app'}</Text>
              </View>
            </View>
            <Text style={styles.small}>{TYPE_LABELS[r.type]}</Text>
            <Text style={styles.value}>{formatValue(r)}</Text>
            {r.note ? <Text style={styles.small}>{r.note}</Text> : <Text style={[styles.small, styles.muted]}>No note</Text>}
            <View style={styles.rowActions}>
              <Button
                label="Edit"
                variant="ghost"
                small
                accessibilityLabel={`Edit ${TYPE_LABELS[r.type]} reading`}
                onPress={() => setEditing({ reading: r })}
              />
              <Button
                label="Delete"
                variant="ghost"
                small
                accessibilityLabel={`Delete ${TYPE_LABELS[r.type]} reading`}
                onPress={() => confirmDelete(r)}
              />
            </View>
          </View>
        )}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={styles.title}>
          My health readings
        </Text>
        {showHeaderLog && logButton}
      </View>
      <ScrollView contentContainerStyle={styles.scroll} scrollEnabled={status !== 'ready' || !isPatient}>
        {content()}
      </ScrollView>
      {editing && <ReadingForm reading={editing.reading} onSubmit={save} onClose={() => setEditing(null)} />}
      {toast && (
        <View accessibilityRole="alert" style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.bg },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space[2],
    padding: theme.space[3],
  },
  title: { fontSize: theme.fontSize.xl, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  scroll: { padding: theme.space[3], paddingTop: 0 },
  stack: { gap: theme.space[3] },
  skeleton: { height: theme.size.controlMd, borderRadius: theme.radius.md, backgroundColor: theme.color.bgSubtle },
  empty: { gap: theme.space[2], alignItems: 'flex-start' },
  emptyTitle: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  muted: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  chip: {
    minHeight: theme.size.tap,
    paddingHorizontal: theme.space[3],
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
  },
  chipSelected: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  chipText: { fontSize: theme.fontSize.sm, color: theme.color.fg },
  chipTextSelected: { color: theme.color.onPrimary },
  row: {
    gap: theme.space[1],
    padding: theme.space[3],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    borderRadius: theme.radius.lg,
  },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: theme.space[1] },
  small: { fontSize: theme.fontSize.sm, color: theme.color.fg },
  value: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  badge: {
    paddingHorizontal: theme.space[2],
    paddingVertical: theme.space[1],
    borderRadius: theme.radius.full,
    backgroundColor: theme.color.bgSubtle,
  },
  toast: {
    position: 'absolute',
    left: theme.space[3],
    right: theme.space[3],
    bottom: theme.space[3],
    padding: theme.space[3],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.fg,
  },
  toastText: { color: theme.color.bg, fontSize: theme.fontSize.sm },
});
