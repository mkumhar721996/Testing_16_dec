import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

type ButtonVariant = 'primary' | 'secondary';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  pressed?: boolean;
  disabled?: boolean;
}

/** A disabled button is announced as disabled but still takes the press, so it can explain itself. */
export function Button({ label, onPress, variant = 'secondary', pressed, disabled }: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: pressed, disabled }}
      onPress={onPress}
      style={[styles.button, primary && styles.buttonPrimary, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, primary && styles.buttonTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

type BadgeTone = 'neutral' | 'success' | 'danger';

export function Badge({ label, tone }: { label: string; tone: BadgeTone }) {
  return (
    <View style={[styles.badge, tone === 'success' && styles.badgeSuccess, tone === 'danger' && styles.badgeDanger]}>
      <Text
        style={[
          styles.badgeText,
          tone === 'success' && { color: theme.color.success },
          tone === 'danger' && { color: theme.color.danger },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function Alert({
  tone,
  title,
  children,
  role = 'alert',
}: {
  tone: 'info' | 'warning' | 'danger';
  title?: string;
  children: string;
  role?: 'alert' | 'none';
}) {
  return (
    <View
      accessibilityRole={role}
      style={[
        styles.alert,
        tone === 'info' && styles.alertInfo,
        tone === 'warning' && styles.alertWarning,
        tone === 'danger' && styles.alertDanger,
      ]}
    >
      <Text style={styles.body}>
        {title ? <Text style={styles.strong}>{title} </Text> : null}
        {children}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: { label: string; onPress: () => void; variant?: ButtonVariant };
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.h2}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <Button label={action.label} onPress={action.onPress} variant={action.variant} />
    </View>
  );
}

export function Skeleton() {
  return (
    <View accessibilityState={{ busy: true }} style={styles.skeletonGroup}>
      <View style={styles.skeleton} />
      <View style={styles.skeleton} />
      <View style={styles.skeleton} />
    </View>
  );
}

export function LoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <View style={styles.stack}>
      <Alert tone="danger" title={title}>
        Check your connection and try again.
      </Alert>
      <Button label="Retry" onPress={onRetry} />
    </View>
  );
}

export function Toast({ message }: { message: string }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.toast}>
      <Text style={styles.toastText}>{message}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.bg },
  content: { padding: theme.space[3], gap: theme.space[3] },
  stack: { gap: theme.space[3] },
  stackSm: { gap: theme.space[2] },
  cluster: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  h1: { fontSize: theme.fontSize.xl, fontWeight: '600', color: theme.color.fg },
  h2: { fontSize: theme.fontSize.lg, fontWeight: '600', color: theme.color.fg },
  dayTitle: { fontSize: theme.fontSize.md, fontWeight: '600', color: theme.color.fg },
  body: { fontSize: theme.fontSize.md, color: theme.color.fg },
  strong: { fontWeight: '600' },
  muted: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  button: {
    minHeight: theme.sizeTap,
    paddingHorizontal: theme.space[3],
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.bg,
  },
  buttonPrimary: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  buttonText: { fontSize: theme.fontSize.sm, fontWeight: '600', color: theme.color.fg },
  buttonTextPrimary: { color: theme.color.onPrimary },
  disabled: { opacity: theme.opacityDisabled },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.space[2],
    paddingVertical: theme.space[1],
    borderRadius: theme.radius.full,
    backgroundColor: theme.color.bgSubtle,
  },
  badgeSuccess: { backgroundColor: theme.color.successSubtle },
  badgeDanger: { backgroundColor: theme.color.dangerSubtle },
  badgeText: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  alert: { padding: theme.space[3], borderRadius: theme.radius.md, borderWidth: theme.borderWidth },
  alertInfo: { backgroundColor: theme.color.infoSubtle, borderColor: theme.color.info },
  alertWarning: { backgroundColor: theme.color.warningSubtle, borderColor: theme.color.warning },
  alertDanger: { backgroundColor: theme.color.dangerSubtle, borderColor: theme.color.danger },
  empty: {
    padding: theme.space[4],
    gap: theme.space[2],
    alignItems: 'flex-start',
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    borderRadius: theme.radius.md,
  },
  skeletonGroup: { gap: theme.space[2] },
  skeleton: { height: theme.sizeControlLg, borderRadius: theme.radius.md, backgroundColor: theme.color.bgSubtle },
  toast: {
    padding: theme.space[3],
    margin: theme.space[3],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.fg,
  },
  toastText: { fontSize: theme.fontSize.sm, color: theme.color.bg },
});
