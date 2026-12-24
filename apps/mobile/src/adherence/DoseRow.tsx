import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import type { Dose, MarkValue } from './api';
import { Badge, Button, styles as ui } from './ui';

const BADGE = {
  unmarked: { label: 'Unmarked', tone: 'neutral' },
  taken: { label: 'Taken', tone: 'success' },
  missed: { label: 'Missed', tone: 'danger' },
} as const;

interface Props {
  dose: Dose;
  onMark: (dose: Dose, mark: MarkValue) => void;
}

export function DoseRow({ dose, onMark }: Props) {
  const status = dose.mark ?? 'unmarked';
  const locked = !dose.markable;
  const taken = dose.mark === 'taken';
  const missed = dose.mark === 'missed';

  return (
    <View
      accessibilityState={{ disabled: locked }}
      style={[
        styles.dose,
        taken && { borderLeftWidth: theme.borderWidthThick, borderLeftColor: theme.color.success },
        missed && { borderLeftWidth: theme.borderWidthThick, borderLeftColor: theme.color.danger },
        locked && { backgroundColor: theme.color.bgSubtle },
      ]}
    >
      <View style={ui.stackSm}>
        <Text style={[ui.body, ui.strong]}>{dose.name}</Text>
        <Badge {...BADGE[status]} />
        <Text style={ui.muted}>
          {dose.scheduledTime} · {dose.strength}
        </Text>
      </View>
      <View style={ui.cluster}>
        <Button
          label={missed ? 'Change to taken' : taken ? 'Marked taken' : 'Mark taken'}
          variant={taken ? 'secondary' : 'primary'}
          pressed={taken}
          disabled={locked}
          onPress={() => onMark(dose, 'taken')}
        />
        <Button
          label={taken ? 'Change to missed' : missed ? 'Marked missed' : 'Mark missed'}
          pressed={missed}
          disabled={locked}
          onPress={() => onMark(dose, 'missed')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dose: {
    gap: theme.space[2],
    padding: theme.space[3],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.bg,
  },
});
