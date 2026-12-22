import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';
import { HealthRecord, RecordChanges } from './api';
import { allergiesToText, parseAllergies } from './format';

interface Props {
  record: HealthRecord;
  onSave: (changes: RecordChanges) => Promise<'saved' | 'conflict' | 'error'>;
  onClose: () => void;
}

export default function EditRecordSheet({ record, onSave, onClose }: Props): React.JSX.Element {
  const { profile, allergies } = record.sections;
  const canEditAllergies = record.editableSections.includes('allergies');
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);
  const [allergyText, setAllergyText] = useState(allergiesToText(allergies));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const title = record.viewerRole === 'patient' ? 'Edit contact details' : 'Edit record';

  async function submit() {
    const changes: RecordChanges = {};
    if (phone !== profile.phone) changes.phone = phone;
    if (email !== profile.email) changes.email = email;
    if (canEditAllergies && allergyText !== allergiesToText(allergies)) {
      const parsed = parseAllergies(allergyText);
      if (!parsed.ok) {
        setError(`Write each allergy as "Name – reaction (mild, moderate or severe)". Check: ${parsed.line}`);
        return;
      }
      changes.allergies = parsed.list;
    }
    setError(null);
    if (Object.keys(changes).length === 0) return onClose();
    setSaving(true);
    const outcome = await onSave(changes);
    setSaving(false);
    if (outcome === 'error') setError("Your changes weren't saved. Check your connection and try again.");
    else onClose();
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.meta}>
          {`Editing version ${record.version}. If someone else saves first, your save is refused until you reload.`}
        </Text>
        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            testID="phone-input"
            accessibilityLabel="Phone"
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            autoComplete="tel"
            keyboardType="phone-pad"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            testID="email-input"
            accessibilityLabel="Email"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoComplete="email"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        {canEditAllergies ? (
          <View style={styles.field}>
            <Text style={styles.label}>Allergies (clinicians only)</Text>
            <TextInput
              testID="allergies-input"
              accessibilityLabel="Allergies (clinicians only)"
              style={[styles.input, styles.multiline]}
              value={allergyText}
              onChangeText={setAllergyText}
              multiline
            />
            <Text style={styles.meta}>One per line: Name – reaction (mild, moderate or severe).</Text>
          </View>
        ) : (
          <Text style={styles.meta}>Patients can't edit allergies, conditions or history.</Text>
        )}
        {error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        <Pressable
          testID="save-button"
          accessibilityRole="button"
          disabled={saving}
          style={styles.primary}
          onPress={submit}
        >
          <Text style={styles.primaryText}>Save changes</Text>
        </Pressable>
        <Pressable testID="cancel-button" accessibilityRole="button" style={styles.secondary} onPress={onClose}>
          <Text style={styles.secondaryText}>Cancel</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: theme.space[3], gap: theme.space[3], backgroundColor: theme.color.bg },
  title: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  meta: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  field: { gap: theme.space[1] },
  label: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.medium, color: theme.color.fg },
  input: {
    minHeight: theme.sizeControlLg,
    paddingHorizontal: theme.space[3],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    fontSize: theme.fontSize.md,
    color: theme.color.fg,
  },
  multiline: { minHeight: theme.sizeControlLg * 2, textAlignVertical: 'top', paddingVertical: theme.space[2] },
  error: { fontSize: theme.fontSize.sm, color: theme.color.danger },
  primary: {
    minHeight: theme.sizeTap,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.primary,
    borderRadius: theme.radius.md,
  },
  primaryText: { color: theme.color.onPrimary, fontWeight: theme.fontWeight.bold, fontSize: theme.fontSize.md },
  secondary: {
    minHeight: theme.sizeTap,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
  },
  secondaryText: { color: theme.color.fg, fontWeight: theme.fontWeight.bold, fontSize: theme.fontSize.md },
});
