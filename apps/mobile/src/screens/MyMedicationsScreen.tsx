import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ApiError, GetAccessToken, PrescriptionInput, savePrescription } from '../api/medicationsApi';
import { Button, MedicationRow, Notice, shared, useMedications } from '../components/medicationParts';
import { theme } from '../theme';

export interface MyMedicationsScreenProps {
  patientId: string;
  getAccessToken: GetAccessToken;
  /** A prescription the signed-in user tried to record; the API decides, and refuses a patient. */
  attempt?: PrescriptionInput;
}

export default function MyMedicationsScreen({
  patientId,
  getAccessToken,
  attempt,
}: MyMedicationsScreenProps): React.JSX.Element {
  const { state, items, reload } = useMedications(patientId, getAccessToken);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    if (!attempt) return;
    savePrescription(patientId, attempt, false, getAccessToken).catch((error) => {
      if (error instanceof ApiError && error.httpStatus === 403) setRefused(true);
    });
  }, [attempt, patientId, getAccessToken]);

  return (
    <ScrollView contentContainerStyle={shared.screen}>
      <Text accessibilityRole="header" style={shared.title}>
        My medications
      </Text>

      {refused ? (
        <Notice tone="danger" title="Prescription not recorded.">
          <Text style={shared.body}>Only doctors can record prescriptions. Your medication list was not changed.</Text>
          <Button label="Back to my medications" onPress={() => setRefused(false)} />
        </Notice>
      ) : null}

      {state === 'loading' ? <Text style={shared.meta}>Loading medications…</Text> : null}

      {state === 'error' ? (
        <Notice tone="danger" title="Medications did not load.">
          <Text style={shared.body}>Nothing was changed. Try again in a moment.</Text>
          <Button label="Retry" onPress={reload} />
        </Notice>
      ) : null}

      {state === 'ready' && items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={shared.bold}>No medications recorded.</Text>
          <Text style={shared.meta}>
            When your doctor prescribes a medication, it appears here. Questions? Contact your clinic.
          </Text>
        </View>
      ) : null}

      {state === 'ready' && items.length > 0 ? (
        <View>
          <Notice tone="info">
            <Text style={shared.body}>Your doctor records your prescriptions. To change one, contact your clinic.</Text>
          </Notice>
          <Text accessibilityLiveRegion="polite" style={shared.meta}>
            {`${items.length} ${items.length === 1 ? 'medication' : 'medications'}`}
          </Text>
          {items.map((p) => (
            <MedicationRow key={p.id} prescription={p} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  empty: { gap: theme.space[2], padding: theme.space[4] },
});
