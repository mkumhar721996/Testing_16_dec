import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ApiError,
  EDITABLE_FIELDS,
  patientsClient,
  type EditableField,
  type Patient,
  type PatientChanges,
  type PatientsClient,
} from '../api/patientsApi';
import { theme } from '../theme';

const LABELS: Record<EditableField, string> = {
  firstName: 'First name',
  lastName: 'Last name',
  dateOfBirth: 'Date of birth (YYYY-MM-DD)',
  sex: 'Sex',
  language: 'Language',
  phone: 'Phone',
  email: 'Email',
  address: 'Address',
  emergencyContact: 'Emergency contact',
};

/** How a saved field is named in the success banner. */
const SAVED_NAMES: Partial<Record<EditableField, string>> = { phone: 'Phone number' };

type Row = { id: string; label: string; fields: EditableField[] };

const ROWS: Row[] = [
  { id: 'name', label: 'Name', fields: ['firstName', 'lastName'] },
  { id: 'born', label: 'Born', fields: ['dateOfBirth'] },
  { id: 'sex', label: 'Sex', fields: ['sex'] },
  { id: 'language', label: 'Language', fields: ['language'] },
  { id: 'phone', label: 'Phone', fields: ['phone'] },
  { id: 'email', label: 'Email', fields: ['email'] },
  { id: 'address', label: 'Address', fields: ['address'] },
  { id: 'emergencyContact', label: 'Emergency contact', fields: ['emergencyContact'] },
];

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; patient: Patient };

function Button(props: {
  id: string;
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      testID={props.id}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.button, props.primary ? styles.buttonPrimary : styles.buttonSecondary]}
    >
      <Text style={props.primary ? styles.buttonPrimaryText : styles.buttonSecondaryText}>
        {props.label}
      </Text>
    </Pressable>
  );
}

export default function ProfileScreen({
  client = patientsClient,
}: {
  client?: PatientsClient;
}): React.JSX.Element {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Patient | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedField, setSavedField] = useState<EditableField | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setLoad({ status: 'loading' });
    try {
      setLoad({ status: 'ready', patient: await client.getMe() });
    } catch {
      setLoad({ status: 'error' });
    }
  }, [client]);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  async function save(patient: Patient) {
    if (!draft) return;
    const changes: PatientChanges = {};
    for (const field of EDITABLE_FIELDS) {
      if (draft[field] !== patient[field]) changes[field] = draft[field];
    }
    const changed = Object.keys(changes) as EditableField[];
    if (changed.length === 0) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await client.updateMe(patient.version, changes);
      setLoad({ status: 'ready', patient: saved });
      setSavedField(changed[0]);
      setEditing(false);
    } catch (error) {
      const fieldMessage =
        error instanceof ApiError ? Object.values(error.errors)[0] : undefined;
      setSaveError(fieldMessage ?? "We couldn't save your changes. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title} accessibilityRole="header">
        My profile
      </Text>

      {load.status === 'loading' ? (
        <View accessibilityState={{ busy: true }} style={styles.stack}>
          <View style={styles.skeleton} />
          <View style={styles.skeleton} />
        </View>
      ) : null}

      {load.status === 'error' ? (
        <View style={[styles.banner, styles.bannerDanger]} accessibilityRole="alert">
          <Text style={styles.bold}>We couldn't load your profile.</Text>
          <Text>Check your connection and try again.</Text>
          <Button id="retry" label="Retry" onPress={() => void fetchProfile()} />
        </View>
      ) : null}

      {load.status === 'ready' && !editing ? (
        <View style={styles.stack}>
          {savedField ? (
            <View style={[styles.banner, styles.bannerSuccess]} accessibilityRole="alert">
              <Text>{`${SAVED_NAMES[savedField] ?? LABELS[savedField].replace(/ \(.*\)$/, '')} saved.`}</Text>
            </View>
          ) : null}
          {ROWS.map((row) => (
            <View key={row.id} style={styles.row}>
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text
                style={[styles.rowValue, savedField && row.fields.includes(savedField) && styles.saved]}
              >
                {row.fields.map((f) => load.patient[f]).join(' ')}
              </Text>
            </View>
          ))}
          <Button
            id="edit-details"
            label="Edit my details"
            primary
            onPress={() => {
              setDraft({ ...load.patient });
              setSaveError(null);
              setEditing(true);
            }}
          />
        </View>
      ) : null}

      {load.status === 'ready' && editing && draft ? (
        <View style={styles.stack}>
          <Text style={styles.heading}>Edit my details</Text>
          {saveError ? (
            <View style={[styles.banner, styles.bannerDanger]} accessibilityRole="alert">
              <Text>{saveError}</Text>
            </View>
          ) : null}
          {EDITABLE_FIELDS.map((field) => (
            <View key={field} style={styles.field}>
              <Text style={styles.rowLabel}>{LABELS[field]}</Text>
              <TextInput
                testID={`input-${field}`}
                accessibilityLabel={LABELS[field]}
                style={styles.input}
                value={draft[field]}
                onChangeText={(value) => setDraft({ ...draft, [field]: value })}
              />
            </View>
          ))}
          <Button
            id="save-changes"
            label="Save changes"
            primary
            disabled={saving}
            onPress={() => void save(load.patient)}
          />
          <Button id="cancel" label="Cancel" onPress={() => setEditing(false)} />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: theme.space.s3, gap: theme.space.s3 },
  stack: { gap: theme.space.s3 },
  title: { fontSize: theme.fontSize.xl, fontWeight: '700', color: theme.color.fg },
  heading: { fontSize: theme.fontSize.md, fontWeight: '700', color: theme.color.fg },
  bold: { fontWeight: '700' },
  row: { flexDirection: 'row', gap: theme.space.s3 },
  rowLabel: { width: 120, fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  rowValue: { flex: 1, fontSize: theme.fontSize.sm, color: theme.color.fg },
  saved: { backgroundColor: theme.color.successSubtle },
  field: { gap: theme.space.s1 },
  input: {
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    padding: theme.space.s2,
    fontSize: theme.fontSize.md,
    color: theme.color.fg,
  },
  skeleton: { height: 80, borderRadius: theme.radius.md, backgroundColor: theme.color.bgSubtle },
  banner: { padding: theme.space.s3, borderRadius: theme.radius.md, borderWidth: 1, gap: theme.space.s2 },
  bannerSuccess: { borderColor: theme.color.success, backgroundColor: theme.color.successSubtle },
  bannerDanger: { borderColor: theme.color.danger, backgroundColor: theme.color.dangerSubtle },
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    paddingHorizontal: theme.space.s3,
  },
  buttonPrimary: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  buttonSecondary: { backgroundColor: theme.color.bg, borderColor: theme.color.borderStrong },
  buttonPrimaryText: { color: theme.color.onPrimary, fontSize: theme.fontSize.md },
  buttonSecondaryText: { color: theme.color.fg, fontSize: theme.fontSize.md },
});
