import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Button from './Button';
import { theme } from './theme';
import type { NoteContent } from './types';

interface Props {
  mode: 'new' | 'edit';
  initial?: NoteContent;
  saving: boolean;
  saveError: 'refused' | 'failed' | null;
  onSave: (content: NoteContent) => void;
  onClose: () => void;
}

export default function NoteSheet({ mode, initial, saving, saveError, onSave, onClose }: Props): React.JSX.Element {
  const [text, setText] = useState(initial?.text ?? '');
  const [diagnoses, setDiagnoses] = useState(initial?.diagnoses.join('\n') ?? '');
  const [fieldError, setFieldError] = useState<string | null>(null);

  function save() {
    const lines = diagnoses.split('\n').map((line) => line.trim()).filter(Boolean);
    if (!text.trim()) {
      setFieldError(
        lines.length > 0 ? 'Visit note is required. Diagnoses cannot be saved without one.' : 'Visit note is required.',
      );
      return;
    }
    setFieldError(null);
    onSave({ text: text.trim(), diagnoses: lines });
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheet}>
        <Text accessibilityRole="header" style={styles.title}>
          {mode === 'new' ? 'Record visit note' : 'Edit visit note'}
        </Text>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {saveError === 'refused' && (
            <View style={styles.alert} accessibilityRole="alert">
              <Text style={styles.alertTitle}>Save refused.</Text>
              <Text style={styles.text}>Only doctors can record visit notes or diagnoses. Your care record is unchanged.</Text>
            </View>
          )}
          {saveError === 'failed' && (
            <View style={styles.alert} accessibilityRole="alert">
              <Text style={styles.alertTitle}>Visit note was not saved.</Text>
              <Text style={styles.text}>The care record service did not respond. Try again.</Text>
            </View>
          )}
          {mode === 'edit' && (
            <Text style={styles.hint}>The earlier version is kept in this note's history, visible only to you.</Text>
          )}
          <View style={styles.field}>
            <Text style={styles.label}>Visit note (required)</Text>
            <TextInput
              testID="note-text"
              accessibilityLabel="Visit note (required)"
              style={[styles.input, styles.tall, fieldError ? styles.invalid : null]}
              multiline
              value={text}
              onChangeText={setText}
              textAlignVertical="top"
            />
            {fieldError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {fieldError}
              </Text>
            ) : (
              <Text style={styles.hint}>What happened in the visit and what you advised.</Text>
            )}
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Diagnoses (optional)</Text>
            <TextInput
              testID="dx-text"
              accessibilityLabel="Diagnoses (optional)"
              style={[styles.input, styles.short]}
              multiline
              value={diagnoses}
              onChangeText={setDiagnoses}
              textAlignVertical="top"
            />
            <Text style={styles.hint}>One per line. Leave empty if none.</Text>
          </View>
        </ScrollView>
        <View style={styles.foot}>
          <Button label="Cancel" onPress={onClose} />
          <Button label="Save visit note" variant="primary" onPress={save} disabled={saving} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: theme.color.bg },
  title: { fontSize: theme.fontSize.lg, fontWeight: '700', color: theme.color.fg, padding: theme.space[3] },
  body: { padding: theme.space[3], gap: theme.space[3] },
  field: { gap: theme.space[1] },
  label: { fontSize: theme.fontSize.md, fontWeight: '500', color: theme.color.fg },
  input: {
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    padding: theme.space[2],
    fontSize: theme.fontSize.md,
    color: theme.color.fg,
  },
  tall: { minHeight: theme.sizeTap * 3 },
  short: { minHeight: theme.sizeTap * 2 },
  invalid: { borderColor: theme.color.danger },
  hint: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  error: { fontSize: theme.fontSize.sm, color: theme.color.danger },
  text: { fontSize: theme.fontSize.md, color: theme.color.fg },
  alert: {
    padding: theme.space[3],
    gap: theme.space[1],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.danger,
    backgroundColor: theme.color.dangerSubtle,
  },
  alertTitle: { fontSize: theme.fontSize.md, fontWeight: '700', color: theme.color.danger },
  foot: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.space[2],
    padding: theme.space[3],
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.color.border,
  },
});
