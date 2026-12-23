import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

export default function HomeScreen({ onOpenAvailability }: { onOpenAvailability?: () => void }): React.JSX.Element {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mobile App</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Availability" onPress={onOpenAvailability} style={styles.button}>
        <Text style={styles.buttonText}>Availability</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme['space-3'] },
  title: { fontSize: 24, fontWeight: '600' },
  button: {
    minHeight: theme['size-control-md'],
    paddingHorizontal: theme['space-3'],
    borderRadius: theme['radius-md'],
    backgroundColor: theme['color-primary'],
    justifyContent: 'center',
  },
  buttonText: { color: theme['color-on-primary'], fontSize: theme['font-size-md'], fontWeight: theme['font-weight-bold'] },
});
