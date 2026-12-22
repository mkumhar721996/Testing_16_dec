import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import ProfileScreen from './screens/ProfileScreen';
import { theme } from './theme';

export default function App(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ProfileScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.bg },
});
