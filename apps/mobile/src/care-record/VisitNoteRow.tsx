import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from './Button';
import { formatDate } from './format';
import { theme } from './theme';
import type { NoteView } from './types';

interface Props {
  note: NoteView;
  onEdit: (note: NoteView) => void;
  onHistory: (note: NoteView) => void;
}

export default function VisitNoteRow({ note, onEdit, onHistory }: Props): React.JSX.Element {
  return (
    <View style={styles.row}>
      <View style={styles.cluster}>
        <Text style={styles.date}>{formatDate(note.recordedAt)}</Text>
        <Text style={styles.meta}>{note.author.name}</Text>
        {note.editedAt && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{`Edited ${formatDate(note.editedAt)}`}</Text>
          </View>
        )}
      </View>
      <Text style={styles.text}>{note.text}</Text>
      {note.diagnoses.length > 0 ? (
        <View style={styles.cluster}>
          {note.diagnoses.map((diagnosis, index) => (
            <View style={styles.chip} key={`${index}-${diagnosis}`}>
              <Text style={styles.chipText}>{diagnosis}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.meta}>No diagnoses recorded</Text>
      )}
      {(note.canEdit || note.hasHistory) && (
        <View style={styles.cluster}>
          {note.canEdit && <Button label="Edit note" onPress={() => onEdit(note)} />}
          {note.hasHistory && <Button label="View history" variant="ghost" onPress={() => onHistory(note)} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: theme.space[3],
    gap: theme.space[2],
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.color.border,
  },
  cluster: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.space[2] },
  date: { fontSize: theme.fontSize.md, fontWeight: '700', color: theme.color.fg },
  meta: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  text: { fontSize: theme.fontSize.md, color: theme.color.fg },
  badge: {
    paddingVertical: theme.space[1],
    paddingHorizontal: theme.space[2],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    backgroundColor: theme.color.bgSubtle,
  },
  badgeText: { fontSize: theme.fontSize.sm, color: theme.color.fg },
  chip: {
    paddingVertical: theme.space[1],
    paddingHorizontal: theme.space[2],
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
  },
  chipText: { fontSize: theme.fontSize.sm, color: theme.color.fg },
});
