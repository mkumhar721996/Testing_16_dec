import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, buttonStyles[variant]]}
    >
      <Text style={[styles.buttonLabel, variant === 'primary' && styles.primaryLabel]}>{label}</Text>
    </Pressable>
  );
}

export function Note({
  tone,
  children,
}: {
  tone: 'danger' | 'success' | 'info';
  children: string;
}): React.JSX.Element {
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.note, noteStyles[tone]]}
    >
      <Text style={styles.noteText}>{children}</Text>
    </View>
  );
}

export function Badge({ label, success }: { label: string; success?: boolean }): React.JSX.Element {
  return (
    <View style={[styles.badge, success && styles.badgeSuccess]}>
      <Text style={[styles.badgeText, success && styles.badgeSuccessText]}>{label}</Text>
    </View>
  );
}

export const layout = StyleSheet.create({
  screen: { gap: theme.space[3], padding: theme.space[3] },
  brand: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  title: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  muted: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
});

const styles = StyleSheet.create({
  button: {
    minHeight: theme.sizeTap,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderWidth: theme.borderWidth,
  },
  buttonLabel: { fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  primaryLabel: { color: theme.color.onPrimary },
  note: {
    padding: theme.space[3],
    borderWidth: theme.borderWidth,
    borderRadius: theme.radius.md,
  },
  noteText: { fontSize: theme.fontSize.sm, color: theme.color.fg },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.space[2],
    paddingVertical: theme.space[1],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    backgroundColor: theme.color.bgSubtle,
  },
  badgeSuccess: { borderColor: theme.color.success, backgroundColor: theme.color.successSubtle },
  badgeText: { fontSize: theme.fontSize.sm, color: theme.color.fg },
  badgeSuccessText: { color: theme.color.success },
});

const buttonStyles = StyleSheet.create({
  primary: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  secondary: { backgroundColor: theme.color.bg, borderColor: theme.color.borderStrong },
  ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
});

const noteStyles = StyleSheet.create({
  danger: { borderColor: theme.color.danger, backgroundColor: theme.color.dangerSubtle },
  success: { borderColor: theme.color.success, backgroundColor: theme.color.successSubtle },
  info: { borderColor: theme.color.info, backgroundColor: theme.color.infoSubtle },
});
