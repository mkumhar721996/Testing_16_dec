import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from './theme';
import { SECTIONS } from './types';
import type { Category, Entry } from './types';

export interface EntryValues {
  category: Category;
  name: string;
  status: string;
  detail: string;
}

interface Props {
  entry: Entry | null;
  saving: boolean;
  error: string | null;
  onSave: (values: EntryValues) => void;
  onCancel: () => void;
}

function Choice({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: { value: string; text: string }[];
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={`${label} ${option.text}`}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[styles.choice, selected && styles.choiceSelected, disabled && styles.disabled]}
            >
              <Text style={selected ? styles.choiceTextSelected : styles.choiceText}>{option.text}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function EntryFormModal({ entry, saving, error, onSave, onCancel }: Props): React.JSX.Element {
  const [category, setCategory] = useState<Category>(entry?.category ?? 'history');
  const section = SECTIONS.find((s) => s.id === category)!;
  const [status, setStatus] = useState(entry?.status ?? section.statuses[0]);
  const [name, setName] = useState(entry?.name ?? '');
  const [detail, setDetail] = useState(entry?.detail ?? '');
  const [nameError, setNameError] = useState(false);

  const changeCategory = (next: string) => {
    setCategory(next as Category);
    setStatus(SECTIONS.find((s) => s.id === next)!.statuses[0]);
  };

  const submit = () => {
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    onSave({ category, name: name.trim(), status, detail: detail.trim() });
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>
          {entry ? 'Edit entry' : 'Add entry'}
        </Text>
        {error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        <Choice
          label="Section"
          options={SECTIONS.map((s) => ({ value: s.id, text: s.option }))}
          value={category}
          disabled={entry !== null}
          onChange={changeCategory}
        />
        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            accessibilityLabel="Name"
            style={[styles.input, nameError && styles.inputInvalid]}
            value={name}
            onChangeText={(text) => {
              setName(text);
              setNameError(false);
            }}
          />
          {nameError ? (
            <Text accessibilityRole="alert" style={styles.fieldError}>
              Enter a name for the entry.
            </Text>
          ) : (
            <Text style={styles.hint}>For example, Penicillin or Asthma.</Text>
          )}
        </View>
        <Choice
          label={section.statusLabel}
          options={section.statuses.map((s) => ({ value: s, text: s }))}
          value={status}
          onChange={setStatus}
        />
        <View style={styles.field}>
          <Text style={styles.label}>Details</Text>
          <TextInput
            accessibilityLabel="Details"
            style={[styles.input, styles.multiline]}
            multiline
            value={detail}
            onChangeText={setDetail}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save entry"
          disabled={saving}
          onPress={submit}
          style={[styles.button, styles.primary, saving && styles.disabled]}
        >
          <Text style={styles.primaryText}>Save entry</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onCancel} style={styles.button}>
          <Text style={styles.secondaryText}>Cancel</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { padding: theme.space3, gap: theme.space3, backgroundColor: theme.colorBg },
  title: { fontSize: theme.fontSizeLg, fontWeight: theme.fontWeightBold, color: theme.colorFg },
  field: { gap: theme.space1 },
  label: { fontSize: theme.fontSizeSm, fontWeight: theme.fontWeightMedium, color: theme.colorFg },
  hint: { fontSize: theme.fontSizeSm, color: theme.colorFgMuted },
  fieldError: { fontSize: theme.fontSizeSm, color: theme.colorDanger },
  error: {
    padding: theme.space3,
    borderRadius: theme.radiusMd,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorDanger,
    backgroundColor: theme.colorDangerSubtle,
    color: theme.colorFg,
  },
  input: {
    minHeight: theme.sizeControlMd,
    paddingHorizontal: theme.space2,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorBorderStrong,
    borderRadius: theme.radiusMd,
    fontSize: theme.fontSizeMd,
    color: theme.colorFg,
  },
  inputInvalid: { borderColor: theme.colorDanger },
  multiline: { minHeight: theme.sizeTap * 2, textAlignVertical: 'top', paddingVertical: theme.space2 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space2 },
  choice: {
    minHeight: theme.sizeControlMd,
    paddingHorizontal: theme.space3,
    justifyContent: 'center',
    borderWidth: theme.borderWidth,
    borderColor: theme.colorBorderStrong,
    borderRadius: theme.radiusMd,
  },
  choiceSelected: { backgroundColor: theme.colorPrimary, borderColor: theme.colorPrimary },
  choiceText: { color: theme.colorFg, fontSize: theme.fontSizeSm },
  choiceTextSelected: { color: theme.colorOnPrimary, fontSize: theme.fontSizeSm },
  button: {
    minHeight: theme.sizeTap,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radiusMd,
    borderWidth: theme.borderWidth,
    borderColor: theme.colorBorderStrong,
  },
  primary: { backgroundColor: theme.colorPrimary, borderColor: theme.colorPrimary },
  primaryText: { color: theme.colorOnPrimary, fontWeight: theme.fontWeightBold, fontSize: theme.fontSizeMd },
  secondaryText: { color: theme.colorFg, fontWeight: theme.fontWeightBold, fontSize: theme.fontSizeMd },
  disabled: { opacity: theme.opacityDisabled },
});
