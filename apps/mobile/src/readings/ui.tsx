import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  /** Accessible name; defaults to the visible label. */
  accessibilityLabel?: string;
  variant?: Variant;
  small?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function Button({ label, accessibilityLabel, variant = 'secondary', small, disabled, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, small && styles.buttonSmall, styles[variant], disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, (variant === 'primary' || variant === 'danger') && styles.onFill]}>{label}</Text>
    </Pressable>
  );
}

interface NoticeProps {
  tone: 'danger' | 'info';
  title: string;
  children: string;
  action?: React.ReactNode;
}

export function Notice({ tone, title, children, action }: NoticeProps) {
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.notice, tone === 'danger' ? styles.noticeDanger : styles.noticeInfo]}
    >
      <Text style={styles.noticeTitle}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
      {action}
    </View>
  );
}

export const styles = StyleSheet.create({
  button: {
    minHeight: theme.size.controlMd,
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSmall: { minHeight: theme.size.controlSm, paddingHorizontal: theme.space[2] },
  primary: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  secondary: { backgroundColor: theme.color.bg, borderColor: theme.color.borderStrong },
  ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  danger: { backgroundColor: theme.color.danger, borderColor: theme.color.danger },
  disabled: { opacity: theme.opacity.backdrop },
  buttonText: { color: theme.color.fg, fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold },
  onFill: { color: theme.color.onPrimary },
  notice: { padding: theme.space[3], borderRadius: theme.radius.md, borderWidth: theme.borderWidth, gap: theme.space[2] },
  noticeDanger: { borderColor: theme.color.danger, backgroundColor: theme.color.dangerSubtle },
  noticeInfo: { borderColor: theme.color.info, backgroundColor: theme.color.infoSubtle },
  noticeTitle: { color: theme.color.fg, fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold },
  body: { color: theme.color.fg, fontSize: theme.fontSize.md },
});
