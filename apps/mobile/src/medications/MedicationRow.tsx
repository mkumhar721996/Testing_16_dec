import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '../theme/tokens';
import type { Medication } from './medicationsApi';

export function MedicationRow({ medication, onOpen }: { medication: Medication; onOpen: () => void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.name}>{medication.name}</Text>
      {medication.purpose ? <Text style={styles.meta}>{medication.purpose}</Text> : null}
      <Text style={styles.dose}>{medication.dose}</Text>
      <Text style={styles.text}>{medication.frequency}</Text>
      <Pressable
        testID="view-details"
        accessibilityRole="button"
        accessibilityLabel={`View details for ${medication.name}`}
        onPress={onOpen}
        style={styles.button}
      >
        <Text style={styles.buttonText}>View details</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: tokens['space-3'],
    borderBottomWidth: tokens['border-width'],
    borderBottomColor: tokens['color-border'],
    gap: tokens['space-1'],
  },
  name: { fontWeight: tokens['font-weight-bold'], fontSize: tokens['font-size-md'], color: tokens['color-fg'] },
  meta: { fontSize: tokens['font-size-sm'], color: tokens['color-fg-muted'] },
  dose: { fontWeight: tokens['font-weight-bold'], fontSize: tokens['font-size-md'], color: tokens['color-fg'] },
  text: { fontSize: tokens['font-size-md'], color: tokens['color-fg'] },
  button: {
    minHeight: tokens['size-tap'],
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: tokens['space-2'],
  },
  buttonText: {
    color: tokens['color-primary'],
    fontSize: tokens['font-size-sm'],
    fontWeight: tokens['font-weight-bold'],
  },
});
