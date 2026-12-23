import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Session } from '../auth/session';
import { ApiError, createApi } from './api';
import Button from './Button';
import { formatDate } from './format';
import HistorySheet from './HistorySheet';
import NoteSheet from './NoteSheet';
import { theme } from './theme';
import type { NoteContent, NoteView, PatientView } from './types';
import VisitNoteRow from './VisitNoteRow';

interface Props {
  patientId: string;
  session: Session;
  apiUrl: string;
}

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'admin'; patient: PatientView }
  | { kind: 'ready'; patient: PatientView; notes: NoteView[] };

type Sheet = { kind: 'new' } | { kind: 'edit'; note: NoteView } | { kind: 'history'; note: NoteView } | null;

export default function CareRecordScreen({ patientId, session, apiUrl }: Props): React.JSX.Element {
  const { getAccessToken } = session;
  const api = useMemo(() => createApi(apiUrl, getAccessToken), [apiUrl, getAccessToken]);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [sheet, setSheet] = useState<Sheet>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<'refused' | 'failed' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const isDoctor = session.role === 'doctor';

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const { patient, notes } = await api.getCareRecord(patientId);
      setState({ kind: 'ready', patient, notes });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403 && session.role === 'admin') {
        try {
          setState({ kind: 'admin', patient: await api.getPatient(patientId) });
          return;
        } catch {
          // fall through to the error state
        }
      }
      setState({ kind: 'error' });
    }
  }, [api, patientId, session.role]);

  useEffect(() => {
    void load();
  }, [load]);

  function closeSheet() {
    setSheet(null);
    setSaveError(null);
  }

  async function save(content: NoteContent) {
    if (sheet?.kind !== 'new' && sheet?.kind !== 'edit') return;
    setSaving(true);
    setSaveError(null);
    try {
      if (sheet.kind === 'new') await api.createNote(patientId, content);
      else await api.updateNote(sheet.note.id, content);
      const name = state.kind === 'ready' ? state.patient.name : '';
      setToast(sheet.kind === 'new' ? `Visit note saved to ${name}’s care record` : 'Visit note updated');
      closeSheet();
      await load();
    } catch (error) {
      setSaveError(error instanceof ApiError && error.status === 403 ? 'refused' : 'failed');
    } finally {
      setSaving(false);
    }
  }

  if (state.kind === 'loading') {
    return (
      <View style={styles.page} accessibilityRole="progressbar">
        <Text style={styles.meta}>Loading visit notes…</Text>
        <View style={styles.skeleton} />
        <View style={styles.skeleton} />
        <View style={styles.skeleton} />
      </View>
    );
  }

  if (state.kind === 'error') {
    return (
      <View style={styles.page}>
        <View style={styles.alertDanger} accessibilityRole="alert">
          <Text style={styles.alertTitle}>Visit notes did not load.</Text>
          <Text style={styles.text}>The care record service did not respond. Your other notes are safe. Try again.</Text>
          <Button label="Retry" onPress={() => void load()} />
        </View>
      </View>
    );
  }

  const { patient } = state;
  const born = formatDate(patient.dateOfBirth);

  if (state.kind === 'admin') {
    return (
      <View style={styles.page}>
        <Text accessibilityRole="header" style={styles.title}>
          {patient.name}
        </Text>
        <Text style={styles.meta}>{`MRN ${patient.mrn}, born ${born}`}</Text>
        <View style={styles.alertInfo} accessibilityRole="alert">
          <Text style={styles.infoTitle}>Visit notes and diagnoses are not shown to admins.</Text>
          <Text style={styles.text}>Only the patient and their doctors can see the clinical record.</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View>
        <Text accessibilityRole="header" style={styles.title}>
          {isDoctor ? patient.name : 'My care record'}
        </Text>
        <Text style={styles.meta}>
          {isDoctor ? `MRN ${patient.mrn}, born ${born}` : `${patient.name}, MRN ${patient.mrn}`}
        </Text>
      </View>
      {isDoctor && <Button label="Record visit note" variant="primary" onPress={() => setSheet({ kind: 'new' })} />}

      {state.notes.length === 0 ? (
        <View style={styles.empty}>
          {isDoctor ? (
            <>
              <Text style={styles.emptyTitle}>{`No visit notes for ${patient.name} yet.`}</Text>
              <Text style={styles.meta}>Record the first visit note. Diagnoses are optional.</Text>
            </>
          ) : (
            <>
              <Text style={styles.emptyTitle}>No visit notes yet.</Text>
              <Text style={styles.meta}>After a visit, your doctor's note and diagnoses appear here.</Text>
            </>
          )}
        </View>
      ) : (
        <View>
          {isDoctor ? (
            <Text style={styles.heading}>Visit notes and diagnoses</Text>
          ) : (
            <Text style={styles.meta}>Only your own notes are shown. Health records are kept for 30 years.</Text>
          )}
          {state.notes.map((note) => (
            <VisitNoteRow
              key={note.id}
              note={note}
              onEdit={(n) => setSheet({ kind: 'edit', note: n })}
              onHistory={(n) => setSheet({ kind: 'history', note: n })}
            />
          ))}
        </View>
      )}

      {toast && (
        <View style={styles.toast} accessibilityRole="alert">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
      {(sheet?.kind === 'new' || sheet?.kind === 'edit') && (
        <NoteSheet
          mode={sheet.kind}
          initial={sheet.kind === 'edit' ? { text: sheet.note.text, diagnoses: sheet.note.diagnoses } : undefined}
          saving={saving}
          saveError={saveError}
          onSave={(content) => void save(content)}
          onClose={closeSheet}
        />
      )}
      {sheet?.kind === 'history' && <HistorySheet note={sheet.note} api={api} onClose={closeSheet} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: theme.space[3], gap: theme.space[3] },
  title: { fontSize: theme.fontSize.xl, fontWeight: '700', color: theme.color.fg },
  heading: { fontSize: theme.fontSize.lg, fontWeight: '700', color: theme.color.fg },
  meta: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  text: { fontSize: theme.fontSize.md, color: theme.color.fg },
  skeleton: { height: theme.sizeTap, borderRadius: theme.radius.md, backgroundColor: theme.color.bgSubtle },
  empty: { padding: theme.space[4], gap: theme.space[2], alignItems: 'center' },
  emptyTitle: { fontSize: theme.fontSize.md, fontWeight: '700', color: theme.color.fg },
  alertDanger: {
    padding: theme.space[3],
    gap: theme.space[2],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.danger,
    backgroundColor: theme.color.dangerSubtle,
  },
  alertTitle: { fontSize: theme.fontSize.md, fontWeight: '700', color: theme.color.danger },
  alertInfo: {
    padding: theme.space[3],
    gap: theme.space[1],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.info,
    backgroundColor: theme.color.infoSubtle,
  },
  infoTitle: { fontSize: theme.fontSize.md, fontWeight: '700', color: theme.color.info },
  toast: { padding: theme.space[3], borderRadius: theme.radius.md, backgroundColor: theme.color.fg },
  toastText: { fontSize: theme.fontSize.md, color: theme.color.bg },
});
