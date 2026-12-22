import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as api from './api';
import { ApiError } from './api';
import type { ApiConfig } from './api';
import EntryFormModal from './EntryFormModal';
import type { EntryValues } from './EntryFormModal';
import { badgeColors, theme } from './theme';
import { SECTIONS } from './types';
import type { ClinicalBackgroundRecord, Entry, StaleRecordBody } from './types';

export interface ClinicalBackgroundScreenProps {
  patientId: string;
  config: ApiConfig;
}

type LoadState = 'loading' | 'error' | 'no-access' | 'ready';

const TOAST_MS = 4000;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const timeOf = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) : null;

function Button({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.button, primary && styles.primary]}
    >
      <Text style={primary ? styles.primaryText : styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function Banner({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <View accessibilityRole="alert" style={styles.dangerBanner}>
      <Text style={styles.text}>
        <Text style={styles.bold}>{title}</Text>
      </Text>
      {children}
    </View>
  );
}

export default function ClinicalBackgroundScreen({ patientId, config }: ClinicalBackgroundScreenProps) {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [record, setRecord] = useState<ClinicalBackgroundRecord | null>(null);
  const [form, setForm] = useState<{ entry: Entry | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<StaleRecordBody | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(
    async (showLoading: boolean) => {
      if (showLoading) setLoadState('loading');
      try {
        setRecord(await api.getRecord(config, patientId));
        setLoadState('ready');
      } catch (error) {
        const status = error instanceof ApiError ? error.status : 0;
        setLoadState(status === 403 || status === 404 ? 'no-access' : 'error');
      }
    },
    [config, patientId],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (loadState === 'loading') {
    return (
      <View style={styles.container} accessibilityState={{ busy: true }}>
        <ActivityIndicator accessibilityLabel="Loading clinical background" />
      </View>
    );
  }

  if (loadState === 'error') {
    return (
      <View style={styles.container}>
        <Banner title="We couldn't load the clinical background.">
          <Text style={styles.text}>
            The rest of the record is still available. Check your connection and try again.
          </Text>
          <Button label="Retry" onPress={() => void load(true)} />
        </Banner>
      </View>
    );
  }

  if (loadState === 'no-access' || !record) {
    return (
      <View style={styles.container}>
        <Banner title="You can't see this record.">
          <Text style={styles.text}>
            You don't have access to this patient's record, so no entries are shown. Ask the care team to give you
            access.
          </Text>
        </Banner>
        <Text accessibilityRole="header" style={styles.h2}>
          No entries to show
        </Text>
        <Text style={styles.hint}>
          Medical history, allergies and conditions are hidden when you don't have access to the record.
        </Text>
      </View>
    );
  }

  const { permissions } = record;
  const role = permissions.canEdit ? 'a clinician' : permissions.canExport ? 'an admin' : 'the patient';
  const count = record.entries.length;
  const title = record.patientDisplayName
    ? `${record.patientDisplayName}: medical history, allergies and conditions`
    : 'Medical history, allergies and conditions';

  const save = async (values: EntryValues) => {
    const editing = form?.entry ?? null;
    setSaving(true);
    setSaveError(null);
    const body = { ...values, expectedVersion: record.version };
    try {
      if (editing) await api.updateEntry(config, patientId, editing.id, body);
      else await api.addEntry(config, patientId, body);
      setForm(null);
      setConflict(null);
      setToast(editing ? 'Entry updated' : 'Entry added');
      await load(false);
    } catch (error) {
      const stale = error instanceof ApiError ? error.stale : null;
      if (stale) {
        setForm(null);
        setConflict(stale);
      } else {
        setSaveError("We couldn't save the entry. Check the details and try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const conflictTime = timeOf(conflict?.lastUpdatedAt ?? null);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.hint}>Patient record</Text>
      <Text accessibilityRole="header" style={styles.h1}>
        {title}
      </Text>

      {conflict && (
        <Banner title="Your change was not saved.">
          <Text style={styles.text}>
            {conflict.lastUpdatedByName ?? 'Someone else'} saved a change to this record
            {conflictTime ? ` at ${conflictTime}` : ''}, after you opened it. Reload the record, then make your change
            again.
          </Text>
          <Button
            label="Reload record"
            onPress={() => {
              setConflict(null);
              void load(false);
            }}
          />
        </Banner>
      )}

      <View style={styles.toolbar}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Signed in as {role}</Text>
        </View>
        <Text style={styles.hint}>
          {count} {count === 1 ? 'entry' : 'entries'}
        </Text>
      </View>

      {permissions.canEdit && <Button primary label="Add entry" onPress={() => setForm({ entry: null })} />}

      {!permissions.canEdit && !permissions.canExport && (
        <View accessibilityRole="summary" style={styles.infoBanner}>
          <Text style={styles.text}>
            Your care team keeps these entries up to date. To change one, ask your clinician.
          </Text>
        </View>
      )}

      {count === 0 ? (
        <View style={styles.empty}>
          <Text accessibilityRole="header" style={styles.h2}>
            No history, allergies or conditions recorded
          </Text>
          <Text style={styles.hint}>Entries added by a clinician appear here and on the patient's own record.</Text>
          {permissions.canEdit && (
            <Button primary label="Add the first entry" onPress={() => setForm({ entry: null })} />
          )}
        </View>
      ) : (
        SECTIONS.map((section) => {
          const rows = record.entries.filter((e) => e.category === section.id);
          return (
            <View key={section.id} style={styles.section}>
              <Text accessibilityRole="header" style={styles.h2}>
                {section.title}
              </Text>
              {rows.length === 0 && (
                <Text style={styles.hint}>Nothing recorded under {section.title.toLowerCase()}.</Text>
              )}
              {rows.map((entry) => {
                const colors = badgeColors[entry.status];
                return (
                  <View key={entry.id} style={styles.row}>
                    <View style={styles.rowHead}>
                      <Text style={styles.entryName}>{entry.name}</Text>
                      <View style={[styles.badge, colors && { backgroundColor: colors.bg }]}>
                        <Text style={[styles.badgeText, colors && { color: colors.fg }]}>{entry.status}</Text>
                      </View>
                    </View>
                    {entry.detail !== '' && <Text style={styles.text}>{entry.detail}</Text>}
                    <Text style={styles.hint}>
                      Updated by {entry.updatedByName} on {formatDate(entry.updatedAt)}
                    </Text>
                    {permissions.canEdit && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${entry.name}`}
                        onPress={() => setForm({ entry })}
                        style={styles.rowAction}
                      >
                        <Text style={styles.buttonText}>Edit</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })
      )}

      {toast && (
        <Text accessibilityRole="alert" style={styles.toast}>
          {toast}
        </Text>
      )}

      {form && (
        <EntryFormModal
          entry={form.entry}
          saving={saving}
          error={saveError}
          onSave={(values) => void save(values)}
          onCancel={() => setForm(null)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: theme.space3, gap: theme.space3, backgroundColor: theme.colorBg },
  h1: { fontSize: theme.fontSizeXl, fontWeight: theme.fontWeightBold, color: theme.colorFg },
  h2: { fontSize: theme.fontSizeLg, fontWeight: theme.fontWeightBold, color: theme.colorFg },
  text: { fontSize: theme.fontSizeSm, color: theme.colorFg },
  bold: { fontWeight: theme.fontWeightBold },
  hint: { fontSize: theme.fontSizeSm, color: theme.colorFgMuted },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.space2 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.space2,
    paddingVertical: theme.space1,
    borderRadius: theme.radiusFull,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorBorderStrong,
    backgroundColor: theme.colorBgSubtle,
  },
  badgeText: { fontSize: theme.fontSizeSm, fontWeight: theme.fontWeightMedium, color: theme.colorFg },
  section: { gap: theme.space2 },
  row: {
    gap: theme.space1,
    padding: theme.space3,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorBorder,
    borderRadius: theme.radiusLg,
  },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: theme.space2 },
  entryName: { flexShrink: 1, fontSize: theme.fontSizeMd, fontWeight: theme.fontWeightMedium, color: theme.colorFg },
  rowAction: { minHeight: theme.sizeControlMd, alignSelf: 'flex-start', justifyContent: 'center' },
  button: {
    minHeight: theme.sizeTap,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radiusMd,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorBorderStrong,
  },
  primary: { backgroundColor: theme.colorPrimary, borderColor: theme.colorPrimary },
  buttonText: { color: theme.colorFg, fontWeight: theme.fontWeightBold, fontSize: theme.fontSizeSm },
  primaryText: { color: theme.colorOnPrimary, fontWeight: theme.fontWeightBold, fontSize: theme.fontSizeMd },
  dangerBanner: {
    gap: theme.space2,
    padding: theme.space3,
    borderRadius: theme.radiusMd,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorDanger,
    backgroundColor: theme.colorDangerSubtle,
  },
  infoBanner: {
    padding: theme.space3,
    borderRadius: theme.radiusMd,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorInfo,
    backgroundColor: theme.colorInfoSubtle,
  },
  empty: { gap: theme.space2 },
  toast: {
    padding: theme.space3,
    borderRadius: theme.radiusMd,
    backgroundColor: theme.colorFg,
    color: theme.colorBg,
    fontSize: theme.fontSizeSm,
  },
});
