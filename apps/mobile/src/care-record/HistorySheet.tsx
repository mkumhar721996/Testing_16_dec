import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { CareRecordApi } from './api';
import Button from './Button';
import { formatDate } from './format';
import { theme } from './theme';
import type { NoteVersion, NoteView } from './types';

interface Props {
  note: NoteView;
  api: CareRecordApi;
  onClose: () => void;
}

export default function HistorySheet({ note, api, onClose }: Props): React.JSX.Element {
  const [versions, setVersions] = useState<NoteVersion[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.getHistory(note.id).then(
      (history) => setVersions(history.versions),
      () => setFailed(true),
    );
  }, [api, note.id]);

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheet}>
        <Text accessibilityRole="header" style={styles.title}>
          Note history
        </Text>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.hint}>
            Earlier versions are visible only to you, the recording doctor. Patients see the current note.
          </Text>
          {failed && <Text style={styles.error}>History did not load. Close this panel and try again.</Text>}
          {!failed && !versions && <Text style={styles.hint}>Loading history…</Text>}
          {versions && (
            <>
              <View style={styles.version}>
                <Text style={[styles.badge, styles.current]}>Current</Text>
                {note.editedAt && <Text style={styles.hint}>{`Edited ${formatDate(note.editedAt)}`}</Text>}
                <Text style={styles.text}>{note.text}</Text>
              </View>
              {versions.map((version) => (
                <View style={styles.version} key={version.version}>
                  <Text style={styles.badge}>Earlier version</Text>
                  <Text style={styles.hint}>{formatDate(version.savedAt)}</Text>
                  <Text style={styles.text}>{version.text}</Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
        <View style={styles.foot}>
          <Button label="Close" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: theme.color.bg },
  title: { fontSize: theme.fontSize.lg, fontWeight: '700', color: theme.color.fg, padding: theme.space[3] },
  body: { padding: theme.space[3], gap: theme.space[3] },
  version: {
    padding: theme.space[3],
    gap: theme.space[2],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    borderRadius: theme.radius.md,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingVertical: theme.space[1],
    paddingHorizontal: theme.space[2],
    fontSize: theme.fontSize.sm,
    color: theme.color.fg,
    backgroundColor: theme.color.bgSubtle,
  },
  current: { color: theme.color.success, backgroundColor: theme.color.successSubtle },
  hint: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  error: { fontSize: theme.fontSize.sm, color: theme.color.danger },
  text: { fontSize: theme.fontSize.md, color: theme.color.fg },
  foot: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: theme.space[3],
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.color.border,
  },
});
