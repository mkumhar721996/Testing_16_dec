import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { tokens } from '../theme/tokens';
import type { Medication } from './medicationsApi';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-09-02' -> '2 Sep 2026'. */
function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function Detail({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

export function MedicationSheet({
  medication,
  onClose,
  onRequestChange,
}: {
  medication: Medication | null;
  onClose: () => void;
  onRequestChange: () => void;
}) {
  const prescribedBy = medication
    ? [medication.prescriber, medication.startedOn ? formatDate(medication.startedOn) : undefined]
        .filter(Boolean)
        .join(', ')
    : '';
  return (
    <Modal visible={medication !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close medication" onPress={onClose} style={styles.scrim} />
        {medication ? (
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.title}>
              {medication.name}
            </Text>
            <ScrollView contentContainerStyle={styles.body}>
              <Detail label="Dose" value={medication.dose} bold />
              <Detail label="Frequency" value={medication.frequency} bold />
              {medication.purpose ? <Detail label="Used for" value={medication.purpose} /> : null}
              {prescribedBy ? <Detail label="Prescribed by" value={prescribedBy} /> : null}
              {medication.instructions ? (
                <View style={styles.instructions}>
                  <Text style={styles.bold}>Instructions</Text>
                  <Text style={styles.value}>{medication.instructions}</Text>
                </View>
              ) : null}
            </ScrollView>
            <View style={styles.foot}>
              <Pressable testID="request-change" accessibilityRole="button" onPress={onRequestChange} style={styles.button}>
                <Text style={styles.ghostText}>Request a change</Text>
              </Pressable>
              <Pressable testID="close-sheet" accessibilityRole="button" onPress={onClose} style={[styles.button, styles.secondary]}>
                <Text style={styles.secondaryText}>Close</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: tokens['color-fg'], opacity: tokens['opacity-backdrop'] },
  sheet: {
    backgroundColor: tokens['color-bg'],
    padding: tokens['space-3'],
    gap: tokens['space-3'],
    maxHeight: '90%',
  },
  title: { fontSize: tokens['font-size-lg'], fontWeight: tokens['font-weight-bold'], color: tokens['color-fg'] },
  body: { gap: tokens['space-2'] },
  detail: { gap: tokens['space-1'] },
  label: { fontSize: tokens['font-size-sm'], color: tokens['color-fg-muted'] },
  value: { fontSize: tokens['font-size-md'], color: tokens['color-fg'] },
  bold: { fontWeight: tokens['font-weight-bold'], color: tokens['color-fg'] },
  instructions: {
    padding: tokens['space-3'],
    backgroundColor: tokens['color-bg-subtle'],
    borderRadius: tokens['radius-md'],
    gap: tokens['space-1'],
  },
  foot: { flexDirection: 'row', justifyContent: 'flex-end', gap: tokens['space-2'] },
  button: { minHeight: tokens['size-tap'], justifyContent: 'center', paddingHorizontal: tokens['space-3'] },
  secondary: {
    borderWidth: tokens['border-width'],
    borderColor: tokens['color-border-strong'],
    borderRadius: tokens['radius-md'],
  },
  ghostText: { color: tokens['color-primary'], fontWeight: tokens['font-weight-bold'] },
  secondaryText: { color: tokens['color-fg'], fontWeight: tokens['font-weight-bold'] },
});
