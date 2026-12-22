import React, { ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import EditRecordSheet from './EditRecordSheet';
import { formatDate, formatDateTime, SEVERITY_LABEL } from './format';
import { HealthRecord } from './api';
import { useHealthRecord } from './useHealthRecord';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<Tone, { bg: string; border: string; fg: string }> = {
  neutral: { bg: theme.color.bgSubtle, border: theme.color.borderStrong, fg: theme.color.fg },
  success: { bg: theme.color.successSubtle, border: theme.color.success, fg: theme.color.success },
  warning: { bg: theme.color.warningSubtle, border: theme.color.warning, fg: theme.color.warning },
  danger: { bg: theme.color.dangerSubtle, border: theme.color.danger, fg: theme.color.danger },
  info: { bg: theme.color.infoSubtle, border: theme.color.info, fg: theme.color.info },
};

function Badge({ tone, label }: { tone: Tone; label: string }) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Text style={[styles.badgeText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

function Alert({ tone, role, children }: { tone: Tone; role?: 'alert'; children: ReactNode }) {
  const t = TONES[tone];
  return (
    <View accessibilityRole={role} style={[styles.alert, { backgroundColor: t.bg, borderColor: t.border }]}>
      {children}
    </View>
  );
}

function Button({ id, label, onPress, primary = true }: { id: string; label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      style={primary ? styles.primary : styles.secondary}
      onPress={onPress}
    >
      <Text style={primary ? styles.primaryText : styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const Row = ({ label, badge }: { label: string; badge?: ReactNode }) => (
  <View style={styles.row}>
    <Text style={styles.rowText}>{label}</Text>
    {badge}
  </View>
);

const Empty = ({ text }: { text: string }) => <Text style={styles.meta}>{text}</Text>;

function Sections({ record }: { record: HealthRecord }) {
  const { profile, allergies, conditions, history, documents, care } = record.sections;
  const severityTone = { mild: 'neutral', moderate: 'warning', severe: 'danger' } as const;
  return (
    <>
      <Card title="Profile">
        {(
          [
            ['Full name', `${profile.firstName} ${profile.lastName}`],
            ['Date of birth', formatDate(profile.dateOfBirth)],
            ['Phone', profile.phone || '—'],
            ['Email', profile.email || '—'],
            ['Address', profile.address || '—'],
          ] as const
        ).map(([k, v]) => (
          <View key={k} style={styles.kv}>
            <Text style={styles.meta}>{k}</Text>
            <Text style={styles.rowText}>{v}</Text>
          </View>
        ))}
      </Card>
      <Card title="Allergies">
        {allergies.length === 0 && <Empty text="No allergies recorded." />}
        {allergies.map((a) => (
          <Row
            key={`${a.name}-${a.reaction}`}
            label={`${a.name} – ${a.reaction}`}
            badge={<Badge tone={severityTone[a.severity]} label={SEVERITY_LABEL[a.severity]} />}
          />
        ))}
      </Card>
      <Card title="Conditions">
        {conditions.length === 0 && <Empty text="No conditions recorded." />}
        {conditions.map((c) => (
          <Row
            key={`${c.name}-${c.since}`}
            label={`${c.name} · since ${c.since}`}
            badge={
              <Badge tone={c.status === 'active' ? 'warning' : 'success'} label={c.status === 'active' ? 'Active' : 'Resolved'} />
            }
          />
        ))}
      </Card>
      <Card title="Medical history">
        {history.length === 0 && <Empty text="No history recorded." />}
        {history.map((h) => (
          <Row key={`${h.title}-${h.when}`} label={`${h.title} · ${h.when}`} />
        ))}
      </Card>
      <Card title="Documents">
        {documents.length === 0 && <Empty text="No documents added yet." />}
        {documents.map((d) => (
          <Row key={`${d.name}-${d.addedOn}`} label={`${d.name} · ${formatDate(d.addedOn)} · ${d.addedBy}`} />
        ))}
      </Card>
      <Card title="Care and medications">
        {care.length === 0 && <Empty text="No care content yet." />}
        {care.map((c) => (
          <Row key={c.text} label={c.text} badge={c.status === 'current' ? <Badge tone="success" label="Current" /> : undefined} />
        ))}
      </Card>
      <Text style={styles.meta}>Everything on this record was entered in this product.</Text>
    </>
  );
}

export default function RecordScreen({ patientId }: { patientId: string }): React.JSX.Element {
  const { state, notice, save, reload, retry } = useHealthRecord(patientId);
  const [editing, setEditing] = useState(false);

  if (state.status === 'loading') {
    return (
      <View style={styles.page} accessibilityState={{ busy: true }} accessibilityLabel="Loading record">
        <ActivityIndicator />
      </View>
    );
  }
  if (state.status === 'denied') {
    return (
      <View style={styles.page}>
        <Text accessibilityRole="header" style={styles.h1}>
          You don't have access to this record
        </Text>
        <Text style={styles.meta}>
          No record details are shown. Ask an administrator to add you to this patient's care team.
        </Text>
      </View>
    );
  }
  if (state.status === 'error') {
    return (
      <View style={styles.page}>
        <Alert tone="danger" role="alert">
          <Text style={styles.strong}>The record didn't load.</Text>
          <Text style={styles.rowText}>
            We couldn't reach the server. Your last saved changes are safe. Check your connection and try again.
          </Text>
          <Button id="retry-button" label="Try again" onPress={retry} />
        </Alert>
      </View>
    );
  }

  const { record } = state;
  const { profile } = record.sections;
  const isPatient = record.viewerRole === 'patient';
  const canEdit = record.editableSections.includes('profile');

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text accessibilityRole="header" style={styles.h1}>{`${profile.firstName} ${profile.lastName}`}</Text>
      <Text style={styles.meta}>
        {`${record.mrn} · Born ${formatDate(profile.dateOfBirth)} · Record version ${record.version} · Last saved ${formatDateTime(record.lastSavedAt)} by ${record.lastSavedBy}`}
      </Text>
      {isPatient && <Badge tone="success" label="Your record" />}
      {canEdit && (
        <Button
          id="edit-button"
          label={isPatient ? 'Edit contact details' : 'Edit record'}
          onPress={() => setEditing(true)}
        />
      )}

      {isPatient ? (
        <Alert tone="info">
          <Text style={styles.rowText}>
            You are viewing your own record. Your care team maintains history, allergies and conditions; you can update
            your contact details.
          </Text>
        </Alert>
      ) : record.reviewFlag ? (
        <Alert tone="warning">
          <Text style={styles.rowText}>
            <Text style={styles.strong}>Possible duplicate – review needed.</Text> Same first name, last name and date
            of birth as another record. This record was saved as entered.
          </Text>
        </Alert>
      ) : (
        <Alert tone="info">
          <Text style={styles.rowText}>Only one record exists for this patient. No duplicate review flag.</Text>
        </Alert>
      )}
      {notice === 'saved' && (
        <Alert tone="success">
          <Text style={styles.rowText}>{`Changes saved. Record is now version ${record.version} and shows your update.`}</Text>
        </Alert>
      )}
      {notice === 'conflict' && (
        <Alert tone="danger" role="alert">
          <Text style={styles.strong}>Your changes were not saved.</Text>
          <Text style={styles.rowText}>
            Someone saved this record after you opened it. Reload the record to see their change, then make your update
            again.
          </Text>
          <Button id="reload-button" label="Reload record" onPress={reload} />
        </Alert>
      )}

      <Sections record={record} />

      {editing && <EditRecordSheet key={record.version} record={record} onSave={save} onClose={() => setEditing(false)} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: theme.space[3], gap: theme.space[3], backgroundColor: theme.color.bg },
  h1: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  meta: { fontSize: theme.fontSize.sm, color: theme.color.fgMuted },
  strong: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  card: {
    padding: theme.space[3],
    gap: theme.space[2],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.border,
    borderRadius: theme.radius.md,
  },
  cardTitle: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: theme.space[2],
    paddingVertical: theme.space[2],
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.color.border,
  },
  kv: { gap: theme.space[1] },
  rowText: { fontSize: theme.fontSize.sm, color: theme.color.fg, flexShrink: 1 },
  badge: { paddingHorizontal: theme.space[2], borderWidth: theme.borderWidth, borderRadius: theme.radius.full, alignSelf: 'flex-start' },
  badgeText: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.medium },
  alert: { padding: theme.space[3], gap: theme.space[2], borderWidth: theme.borderWidth, borderRadius: theme.radius.md },
  primary: {
    minHeight: theme.sizeTap,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.primary,
    borderRadius: theme.radius.md,
  },
  primaryText: { color: theme.color.onPrimary, fontWeight: theme.fontWeight.bold, fontSize: theme.fontSize.md },
  secondary: {
    minHeight: theme.sizeTap,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
  },
  secondaryText: { color: theme.color.fg, fontWeight: theme.fontWeight.bold, fontSize: theme.fontSize.md },
});
