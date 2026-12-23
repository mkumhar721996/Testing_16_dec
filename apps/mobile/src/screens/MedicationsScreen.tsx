import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MedicationRow } from '../medications/MedicationRow';
import { MedicationSheet } from '../medications/MedicationSheet';
import { useMedications } from '../medications/useMedications';
import { tokens } from '../theme/tokens';

function Button({ id, label, onPress }: { id: string; label: string; onPress: () => void }) {
  return (
    <Pressable testID={id} accessibilityRole="button" onPress={onPress} style={styles.button}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export default function MedicationsScreen(): React.JSX.Element {
  const { state, reload } = useMedications();
  const [openId, setOpenId] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);

  const data = state.status === 'ready' ? state.data : null;
  const opened = data?.medications.find((m) => m.id === openId) ?? null;

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View>
        <Text accessibilityRole="header" style={styles.title}>
          My medications
        </Text>
        {data ? (
          <Text style={styles.meta}>{`${data.patient.name}, ${data.patient.mrn}`}</Text>
        ) : null}
      </View>

      {state.status === 'loading' ? (
        <View accessibilityRole="progressbar" style={styles.stack}>
          <Text style={styles.meta}>Loading your medications…</Text>
          <View style={styles.skeleton} />
          <View style={styles.skeleton} />
          <View style={styles.skeleton} />
        </View>
      ) : null}

      {state.status === 'error' ? (
        <View accessibilityRole="alert" style={[styles.alert, styles.alertDanger]}>
          <Text style={styles.bold}>Your medications did not load.</Text>
          <Text style={styles.text}>
            The medications service did not respond. Nothing has been changed. Try again in a moment.
          </Text>
          <Button id="retry" label="Retry" onPress={reload} />
        </View>
      ) : null}

      {state.status === 'ready' && (!data || data.medications.length === 0) ? (
        <View style={styles.empty}>
          <Text style={styles.bold}>No medications are recorded.</Text>
          <Text style={styles.muted}>
            When a doctor prescribes a medication, it appears here with its dose and how often to take it. Questions
            about a medicine you take? Contact your clinic.
          </Text>
        </View>
      ) : null}

      {data && data.medications.length > 0 ? (
        <View style={styles.stack}>
          {refused ? (
            <View accessibilityRole="alert" style={[styles.alert, styles.alertDanger]}>
              <Text style={styles.bold}>Change not made.</Text>
              <Text style={styles.text}>
                You cannot add, change or remove medications. Only your prescriber can update this list. Your
                medications are unchanged.
              </Text>
              <Button id="back" label="Back to my medications" onPress={() => setRefused(false)} />
            </View>
          ) : data.patient.relationship === 'caregiver' ? (
            <View style={styles.patientBar}>
              <Text style={styles.bold}>
                {`You are viewing ${data.patient.name}'s medications as her caregiver.`}
              </Text>
              <Text style={styles.meta}>You can view this list but not change it.</Text>
            </View>
          ) : (
            <View style={[styles.alert, styles.alertInfo]}>
              <Text style={styles.text}>
                Your medication list is read-only. To add, change or stop a medication, contact your clinic.
              </Text>
            </View>
          )}
          <Text style={styles.meta}>{`${data.medications.length} current medications`}</Text>
          <View>
            {data.medications.map((medication) => (
              <MedicationRow key={medication.id} medication={medication} onOpen={() => setOpenId(medication.id)} />
            ))}
          </View>
        </View>
      ) : null}

      <MedicationSheet
        medication={opened}
        onClose={() => setOpenId(null)}
        onRequestChange={() => {
          setOpenId(null);
          setRefused(true);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: tokens['space-3'], gap: tokens['space-3'] },
  stack: { gap: tokens['space-3'] },
  title: { fontSize: tokens['font-size-xl'], fontWeight: tokens['font-weight-bold'], color: tokens['color-fg'] },
  meta: { fontSize: tokens['font-size-sm'], color: tokens['color-fg-muted'] },
  text: { fontSize: tokens['font-size-md'], color: tokens['color-fg'] },
  muted: { fontSize: tokens['font-size-md'], color: tokens['color-fg-muted'] },
  bold: { fontSize: tokens['font-size-md'], fontWeight: tokens['font-weight-bold'], color: tokens['color-fg'] },
  skeleton: { height: tokens['size-control-lg'], backgroundColor: tokens['color-bg-subtle'], borderRadius: tokens['radius-md'] },
  alert: {
    padding: tokens['space-3'],
    gap: tokens['space-2'],
    borderWidth: tokens['border-width'],
    borderRadius: tokens['radius-md'],
  },
  alertInfo: { borderColor: tokens['color-info'], backgroundColor: tokens['color-info-subtle'] },
  alertDanger: { borderColor: tokens['color-danger'], backgroundColor: tokens['color-danger-subtle'] },
  patientBar: {
    padding: tokens['space-3'],
    gap: tokens['space-2'],
    backgroundColor: tokens['color-bg-subtle'],
    borderRadius: tokens['radius-md'],
  },
  empty: { padding: tokens['space-4'], gap: tokens['space-2'], alignItems: 'center' },
  button: {
    minHeight: tokens['size-tap'],
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: tokens['space-3'],
    borderWidth: tokens['border-width'],
    borderColor: tokens['color-border-strong'],
    borderRadius: tokens['radius-md'],
    backgroundColor: tokens['color-bg'],
  },
  buttonText: { color: tokens['color-fg'], fontWeight: tokens['font-weight-bold'] },
});
