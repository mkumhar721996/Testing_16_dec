import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ApiError,
  FREQUENCIES,
  GetAccessToken,
  InteractionHit,
  Prescription,
  PrescriptionInput,
  savePrescription,
} from '../api/medicationsApi';
import { Button, formatDate, MedicationRow, Notice, shared, useMedications } from '../components/medicationParts';
import { theme } from '../theme';

export interface CareRecordMedicationsScreenProps {
  patientId: string;
  getAccessToken: GetAccessToken;
  /** From the Patient Profiles epic; the patient bar and copy omit what is not given. */
  patientName?: string;
  allergies?: string[];
}

export default function CareRecordMedicationsScreen({
  patientId,
  getAccessToken,
  patientName,
  allergies,
}: CareRecordMedicationsScreenProps): React.JSX.Element {
  const { state, items, reload, prepend } = useMedications(patientId, getAccessToken);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<Prescription | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <ScrollView contentContainerStyle={shared.screen}>
      <Text accessibilityRole="header" style={shared.title}>
        Care record
      </Text>
      <Text style={shared.meta}>{patientName ? `${patientName} · Medications` : 'Medications'}</Text>
      <Button
        variant="primary"
        label="New prescription"
        onPress={() => {
          setSaved(false);
          setAdding(true);
        }}
      />

      {allergies ? (
        <View style={styles.patientBar}>
          <Text style={shared.bold}>Allergies on record</Text>
          <Text style={shared.body}>{allergies.length > 0 ? allergies.join(', ') : 'None recorded'}</Text>
        </View>
      ) : null}

      {saved ? (
        <Text accessibilityLiveRegion="polite" style={shared.bold}>
          Prescription saved to the care record.
        </Text>
      ) : null}

      {state === 'loading' ? <Text style={shared.meta}>Loading medications…</Text> : null}

      {state === 'error' ? (
        <Notice tone="danger" title="Medications did not load.">
          <Text style={shared.body}>
            The medication service did not respond. Nothing was changed, and you cannot check interactions until it
            loads. Try again in a moment.
          </Text>
          <Button label="Retry" onPress={reload} />
        </Notice>
      ) : null}

      {state === 'ready' && items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={shared.bold}>No medications recorded{patientName ? ` for ${patientName}` : ''} yet.</Text>
          <Text style={shared.meta}>
            Record a prescription to start the medication list. The patient sees it in their medications as soon as you
            save.
          </Text>
        </View>
      ) : null}

      {state === 'ready' && items.length > 0 ? (
        <View>
          <Text accessibilityLiveRegion="polite" style={shared.meta}>
            {`${items.length} active ${items.length === 1 ? 'medication' : 'medications'}`}
          </Text>
          {items.map((p) => (
            <MedicationRow key={p.id} prescription={p} onView={setViewing} />
          ))}
        </View>
      ) : null}

      {adding ? (
        <NewPrescriptionSheet
          patientId={patientId}
          patientName={patientName}
          getAccessToken={getAccessToken}
          onClose={() => setAdding(false)}
          onSaved={(p) => {
            prepend(p);
            setAdding(false);
            setSaved(true);
          }}
        />
      ) : null}
      {viewing ? <DetailSheet prescription={viewing} onClose={() => setViewing(null)} /> : null}
    </ScrollView>
  );
}

function NewPrescriptionSheet({
  patientId,
  patientName,
  getAccessToken,
  onSaved,
  onClose,
}: {
  patientId: string;
  patientName?: string;
  getAccessToken: GetAccessToken;
  onSaved: (p: Prescription) => void;
  onClose: () => void;
}): React.JSX.Element {
  const [form, setForm] = useState<Required<PrescriptionInput>>({
    medication: '',
    dose: '',
    frequency: FREQUENCIES[0],
    instructions: '',
  });
  const [errors, setErrors] = useState<{ medication?: string; dose?: string }>({});
  const [interactions, setInteractions] = useState<InteractionHit[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const edit = (field: keyof PrescriptionInput, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setInteractions(null);
    setFailed(false);
  };

  const submit = async () => {
    const medication = form.medication.trim();
    const dose = form.dose.trim();
    if (!medication || !dose) {
      setErrors({
        medication: medication ? undefined : 'Medication is required.',
        dose: dose ? undefined : 'Dose is required, for example 20 mg tablet.',
      });
      return;
    }
    setErrors({});
    setFailed(false);
    const acknowledged = interactions !== null;
    setBusy(acknowledged ? 'Saving…' : 'Checking and saving…');
    try {
      const result = await savePrescription(
        patientId,
        { ...form, medication, dose, instructions: form.instructions.trim() },
        acknowledged,
        getAccessToken,
      );
      if (result.status === 'saved') onSaved(result.prescription);
      else setInteractions(result.interactions);
    } catch (error) {
      if (!(error instanceof ApiError) && !(error instanceof TypeError)) throw error;
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={shared.screen} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={shared.bold}>
          New prescription
        </Text>
        <Field label="Medication" error={errors.medication} hint="Enter the medication name, for example Atorvastatin.">
          <TextInput
            testID="medication-input"
            accessibilityLabel="Medication"
            style={styles.input}
            value={form.medication}
            onChangeText={(v) => edit('medication', v)}
          />
        </Field>
        <Field label="Dose" error={errors.dose} hint="Include the unit, for example 20 mg tablet.">
          <TextInput
            testID="dose-input"
            accessibilityLabel="Dose"
            style={styles.input}
            value={form.dose}
            onChangeText={(v) => edit('dose', v)}
          />
        </Field>
        <Field label="Frequency">
          <View style={styles.options}>
            {FREQUENCIES.map((f) => (
              <Pressable
                key={f}
                accessibilityRole="radio"
                accessibilityState={{ selected: form.frequency === f }}
                accessibilityLabel={f}
                onPress={() => edit('frequency', f)}
                style={[styles.option, form.frequency === f && styles.optionSelected]}
              >
                <Text style={shared.body}>{f}</Text>
              </Pressable>
            ))}
          </View>
        </Field>
        <Field label="Instructions (optional)">
          <TextInput
            testID="instructions-input"
            accessibilityLabel="Instructions (optional)"
            style={[styles.input, styles.multiline]}
            multiline
            value={form.instructions}
            onChangeText={(v) => edit('instructions', v)}
          />
        </Field>

        {interactions ? (
          <Notice tone="warning" title={`Interaction found for ${form.medication.trim()}`}>
            {interactions.map((hit) => (
              <Text key={`${hit.kind}-${hit.with}`} style={shared.body}>
                {hit.message}
              </Text>
            ))}
            <Text style={shared.body}>
              The prescription is not saved yet. Review it, then choose Save prescription to record it anyway.
            </Text>
            <Button label="Change prescription" onPress={() => setInteractions(null)} />
          </Notice>
        ) : null}
        {failed ? (
          <Notice tone="danger" title="Prescription not saved.">
            <Text style={shared.body}>The service did not accept it. Nothing was recorded. Try again in a moment.</Text>
          </Notice>
        ) : null}

        <Text style={shared.meta}>
          Saving adds the prescription to {patientName ? `${patientName}'s` : 'the'} medication list. It is a record
          only: nothing is sent to a pharmacy.
        </Text>
        <Button label="Cancel" onPress={onClose} />
        <Button variant="primary" label="Save prescription" disabled={busy !== null} onPress={submit} />
        {busy ? <Text style={shared.meta}>{busy}</Text> : null}
      </ScrollView>
    </Modal>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View style={styles.field}>
      <Text style={shared.bold}>{label}</Text>
      {children}
      {error ? (
        <Text accessibilityRole="alert" style={[shared.meta, { color: theme.color.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={shared.meta}>{hint}</Text>
      ) : null}
    </View>
  );
}

function DetailSheet({ prescription: p, onClose }: { prescription: Prescription; onClose: () => void }) {
  const rows: [string, string][] = [
    ['Dose', p.dose],
    ['Frequency', p.frequency],
    ['Started', formatDate(p.startedAt)],
    ['Prescribed by', p.prescriberName],
    ['Instructions', p.instructions || 'None recorded'],
  ];
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={shared.screen}>
        <Text accessibilityRole="header" style={shared.bold}>
          Prescription
        </Text>
        <Text style={shared.bold}>{p.medication}</Text>
        {rows.map(([term, value]) => (
          <View key={term}>
            <Text style={shared.meta}>{term}</Text>
            <Text style={shared.body}>{value}</Text>
          </View>
        ))}
        <Text style={shared.meta}>
          Record only. This prescription is part of the medication list and is not sent to a pharmacy.
        </Text>
        <Button label="Close" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  patientBar: { padding: theme.space[3], backgroundColor: theme.color.bgSubtle, borderRadius: theme.radius.md },
  empty: { gap: theme.space[2], padding: theme.space[4] },
  field: { gap: theme.space[1] },
  input: {
    minHeight: theme.size.tap,
    borderWidth: 1,
    borderColor: theme.color.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.space[3],
    fontSize: theme.fontSize.md,
    color: theme.color.fg,
  },
  multiline: { minHeight: theme.size.tap * 2, textAlignVertical: 'top' },
  options: { gap: theme.space[2] },
  option: {
    minHeight: theme.size.tap,
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderWidth: 1,
    borderColor: theme.color.border,
    borderRadius: theme.radius.md,
  },
  optionSelected: { borderColor: theme.color.primary, backgroundColor: theme.color.infoSubtle },
});
