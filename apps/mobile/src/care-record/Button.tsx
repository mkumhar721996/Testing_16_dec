import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { theme } from './theme';

interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
}

export default function Button({ label, onPress, variant = 'secondary', disabled }: Props): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[styles.base, styles[variant], disabled && styles.disabled]}>
      <Text style={[styles.text, variant === 'primary' && styles.primaryText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: theme.sizeTap,
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: theme.color.primary },
  secondary: { backgroundColor: theme.color.bg, borderWidth: theme.borderWidth, borderColor: theme.color.borderStrong },
  ghost: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.5 },
  text: { fontSize: theme.fontSize.md, fontWeight: '500', color: theme.color.fg },
  primaryText: { color: theme.color.onPrimary },
});
