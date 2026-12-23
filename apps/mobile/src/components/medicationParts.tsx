import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GetAccessToken, listMedications, Prescription } from '../api/medicationsApi';
import { theme } from '../theme';

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export type MedicationsState = 'loading' | 'error' | 'ready';

export function useMedications(patientId: string, getAccessToken: GetAccessToken) {
  const [state, setState] = useState<MedicationsState>('loading');
  const [items, setItems] = useState<Prescription[]>([]);

  const load = useCallback(() => {
    let current = true;
    setState('loading');
    listMedications(patientId, getAccessToken).then(
      (list) => {
        if (!current) return;
        setItems(list);
        setState('ready');
      },
      () => current && setState('error'),
    );
    return () => {
      current = false;
    };
  }, [patientId, getAccessToken]);

  useEffect(() => load(), [load]);

  const prepend = useCallback((p: Prescription) => setItems((list) => [p, ...list]), []);
  return { state, items, reload: load, prepend };
}

export function Button({
  label,
  onPress,
  variant = 'secondary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}): React.JSX.Element {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, primary ? styles.buttonPrimary : styles.buttonSecondary]}
    >
      <Text style={[styles.buttonText, primary && { color: theme.color.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

export function Notice({
  tone,
  title,
  children,
}: {
  tone: 'danger' | 'warning' | 'info';
  title?: string;
  children?: React.ReactNode;
}): React.JSX.Element {
  const colors = {
    danger: { bg: theme.color.dangerSubtle, fg: theme.color.danger },
    warning: { bg: theme.color.warningSubtle, fg: theme.color.warning },
    info: { bg: theme.color.infoSubtle, fg: theme.color.info },
  }[tone];
  return (
    <View
      accessibilityRole={tone === 'info' ? undefined : 'alert'}
      style={[styles.notice, { backgroundColor: colors.bg, borderColor: colors.fg }]}
    >
      {title ? <Text style={[styles.bold, { color: colors.fg }]}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function MedicationRow({
  prescription: p,
  onView,
}: {
  prescription: Prescription;
  onView?: (p: Prescription) => void;
}): React.JSX.Element {
  return (
    <View style={styles.row}>
      <Text style={styles.name}>{p.medication}</Text>
      <Text style={styles.meta}>Prescribed by {p.prescriberName}</Text>
      <Text style={styles.body}>{p.dose}</Text>
      <Text style={styles.meta}>{p.frequency}</Text>
      <Text style={styles.body}>{formatDate(p.startedAt)}</Text>
      <Text style={styles.badge}>Active</Text>
      {onView ? <Button label={`View prescription for ${p.medication}`} onPress={() => onView(p)} /> : null}
    </View>
  );
}

export const shared = StyleSheet.create({
  screen: { padding: theme.space[3], gap: theme.space[3], backgroundColor: theme.color.bg },
  title: { fontSize: theme.fontSize.xl, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  meta: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  body: { fontSize: theme.fontSize.md, color: theme.color.fg },
  bold: { fontWeight: theme.fontWeight.bold, color: theme.color.fg, fontSize: theme.fontSize.md },
});

const styles = StyleSheet.create({
  ...shared,
  button: {
    minHeight: theme.size.tap,
    minWidth: theme.size.tap,
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: theme.color.primary },
  buttonSecondary: { borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.bg },
  buttonText: { fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  notice: { borderWidth: 1, borderRadius: theme.radius.md, padding: theme.space[3], gap: theme.space[2] },
  row: {
    paddingVertical: theme.space[3],
    gap: theme.space[1],
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  name: { fontWeight: theme.fontWeight.bold, fontSize: theme.fontSize.md, color: theme.color.fg },
  badge: {
    alignSelf: 'flex-start',
    fontSize: theme.fontSize.sm,
    color: theme.color.success,
    backgroundColor: theme.color.successSubtle,
    paddingHorizontal: theme.space[2],
    borderRadius: theme.radius.md,
  },
});
