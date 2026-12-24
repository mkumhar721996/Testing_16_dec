import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';
import { Button } from './ui';
import { FieldError, Reading, ReadingDraft, ReadingType, TYPE_LABELS, UNITS } from './types';

interface Props {
  /** The reading being edited, or null when logging a new one. */
  reading: Reading | null;
  /** Resolves with the API's field errors, or an empty list once saved. */
  onSubmit: (draft: ReadingDraft) => Promise<FieldError[]>;
  onClose: () => void;
}

const two = (n: number) => String(n).padStart(2, '0');
const dateOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const timeOf = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
const isBp = (t: ReadingType) => t === 'blood_pressure';

interface FieldProps {
  label: string;
  error?: FieldError;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, error, hint, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error.message}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export default function ReadingForm({ reading, onSubmit, onClose }: Props): React.JSX.Element {
  const when = reading ? new Date(reading.measuredAt) : new Date();
  const [type, setType] = useState<ReadingType>(reading?.type ?? 'weight');
  const [value, setValue] = useState(reading && !isBp(reading.type) ? String(reading.value) : '');
  const [systolic, setSystolic] = useState(reading && isBp(reading.type) ? String(reading.value) : '');
  const [diastolic, setDiastolic] = useState(reading?.valueSecondary != null ? String(reading.valueSecondary) : '');
  const [unit, setUnit] = useState(reading && !isBp(reading.type) ? reading.unit : '');
  const [date, setDate] = useState(dateOf(when));
  const [time, setTime] = useState(timeOf(when));
  const [note, setNote] = useState(reading?.note ?? '');
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [saving, setSaving] = useState(false);

  const errorOf = (field: string) => errors.find((e) => e.field === field);
  const known = ['value', 'systolic', 'diastolic', 'unit', 'measuredAt'];
  const formError = errors.find((e) => !known.includes(e.field));

  function changeType(next: ReadingType) {
    setType(next);
    setUnit('');
    setErrors([]);
  }

  async function submit() {
    setSaving(true);
    const measuredAt = date && time ? new Date(`${date}T${time}`).toISOString() : undefined;
    const draft: ReadingDraft = isBp(type)
      ? { type, systolic, diastolic, measuredAt, note }
      : { type, value, unit, measuredAt, note };
    setErrors(await onSubmit(draft));
    setSaving(false);
  }

  const input = (label: string, error: FieldError | undefined, props: React.ComponentProps<typeof TextInput>) => (
    <TextInput
      accessibilityLabel={label}
      accessibilityHint={error?.message}
      style={[styles.input, error && styles.inputInvalid]}
      {...props}
    />
  );

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Text accessibilityRole="header" style={styles.title}>
            {reading ? 'Edit reading' : 'Log reading'}
          </Text>
          <Button label="Close" variant="ghost" small onPress={onClose} />
        </View>

        <Field label="Reading type">
          <View style={styles.options}>
            {(Object.keys(TYPE_LABELS) as ReadingType[]).map((t) => (
              <Pressable
                key={t}
                accessibilityRole="radio"
                accessibilityLabel={`Type ${TYPE_LABELS[t]}`}
                accessibilityState={{ selected: type === t, disabled: !!reading }}
                disabled={!!reading}
                onPress={() => changeType(t)}
                style={[styles.option, type === t && styles.optionSelected, !!reading && styles.optionDisabled]}
              >
                <Text style={[styles.optionText, type === t && styles.optionTextSelected]}>{TYPE_LABELS[t]}</Text>
              </Pressable>
            ))}
          </View>
        </Field>

        {isBp(type) ? (
          <>
            <Field label="Systolic" error={errorOf('systolic')}>
              {input('Systolic', errorOf('systolic'), {
                keyboardType: 'number-pad',
                value: systolic,
                onChangeText: setSystolic,
              })}
            </Field>
            <Field label="Diastolic" error={errorOf('diastolic')}>
              {input('Diastolic', errorOf('diastolic'), {
                keyboardType: 'number-pad',
                value: diastolic,
                onChangeText: setDiastolic,
              })}
            </Field>
            <Field label="Unit">
              <Text style={styles.fixedUnit}>mmHg</Text>
            </Field>
          </>
        ) : (
          <>
            <Field label={type === 'activity' ? 'Amount' : 'Value'} error={errorOf('value')}>
              {input(type === 'activity' ? 'Amount' : 'Value', errorOf('value'), {
                keyboardType: 'decimal-pad',
                value,
                onChangeText: setValue,
              })}
            </Field>
            <Field label="Unit" error={errorOf('unit')}>
              <View style={styles.options}>
                {UNITS[type as Exclude<ReadingType, 'blood_pressure'>].map((u) => (
                  <Pressable
                    key={u}
                    accessibilityRole="radio"
                    accessibilityLabel={`Unit ${u}`}
                    accessibilityState={{ selected: unit === u }}
                    onPress={() => setUnit(u)}
                    style={[styles.option, unit === u && styles.optionSelected]}
                  >
                    <Text style={[styles.optionText, unit === u && styles.optionTextSelected]}>{u}</Text>
                  </Pressable>
                ))}
              </View>
            </Field>
          </>
        )}

        <Field label="Date (YYYY-MM-DD)" error={errorOf('measuredAt')}>
          {input('Date', errorOf('measuredAt'), { value: date, onChangeText: setDate, keyboardType: 'numbers-and-punctuation' })}
        </Field>
        <Field label="Time (HH:MM)">
          {input('Time', errorOf('measuredAt'), { value: time, onChangeText: setTime, keyboardType: 'numbers-and-punctuation' })}
        </Field>

        <Field label="Note (optional)" hint={'For example, "Fasting" or "After a walk".'}>
          {input('Note', undefined, { value: note, onChangeText: setNote, multiline: true })}
        </Field>

        {formError && <Text style={styles.error}>{formError.message}</Text>}

        <View style={styles.actions}>
          <Button label="Save reading" variant="primary" disabled={saving} onPress={() => void submit()} />
          <Button label="Cancel" onPress={onClose} />
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: { padding: theme.space[4], gap: theme.space[3], backgroundColor: theme.color.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  field: { gap: theme.space[1] },
  label: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.medium, color: theme.color.fg },
  hint: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  error: { fontSize: theme.fontSize.sm, color: theme.color.danger },
  input: {
    minHeight: theme.size.controlMd,
    paddingHorizontal: theme.space[2],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    fontSize: theme.fontSize.md,
    color: theme.color.fg,
  },
  inputInvalid: { borderColor: theme.color.danger },
  fixedUnit: { minHeight: theme.size.controlMd, textAlignVertical: 'center', fontSize: theme.fontSize.md, color: theme.color.fg },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  option: {
    minHeight: theme.size.tap,
    paddingHorizontal: theme.space[3],
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.bg,
  },
  optionSelected: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  optionDisabled: { opacity: theme.opacity.backdrop },
  optionText: { fontSize: theme.fontSize.sm, color: theme.color.fg },
  optionTextSelected: { color: theme.color.onPrimary },
  actions: { flexDirection: 'row', gap: theme.space[2] },
});
