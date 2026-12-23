import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';
import {
  AffectedAppointment,
  ApiError,
  Availability,
  AvailabilityClient,
  AvailabilityException,
  ChangeResult,
  Clinician,
  createAvailabilityClient,
  ExceptionType,
  Session,
} from './availabilityClient';
import { formatDayHeading, formatRange, formatWhen, localDate, WEEKDAYS } from './format';

type Props = {
  session: Session;
  /** Defaults to a client calling the Common API with the session's access token. */
  client?: AvailabilityClient;
  /** Open this clinician instead of the signed-in one. */
  clinician?: Clinician;
};

type DayDraft = { weekday: number; on: boolean; startTime: string; endTime: string };
type View_ = 'loading' | 'ready' | 'error' | 'refused';
type Conflict = { saved: string; relation: string; appointments: AffectedAppointment[] };
type DaySlots = { date: string; slots: string[] };

const EXCEPTION_TYPES: { id: ExceptionType; label: string }[] = [
  { id: 'leave', label: 'Leave' },
  { id: 'training', label: 'Training' },
  { id: 'other', label: 'Other' },
];
const typeLabel = (id: ExceptionType) => EXCEPTION_TYPES.find((t) => t.id === id)!.label;
const PREVIEW_DAYS = 7;

function toDraft(availability: Availability): DayDraft[] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const found = availability.weeklyHours.find((d) => d.weekday === weekday);
    return { weekday, on: Boolean(found), startTime: found?.startTime ?? '09:00', endTime: found?.endTime ?? '17:00' };
  });
}

function Button(props: { label: string; kind?: 'primary' | 'secondary' | 'danger'; disabled?: boolean; onPress: () => void }) {
  const kind = props.kind ?? 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.button, styles[kind], props.disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, kind !== 'secondary' && styles.onFill]}>{props.label}</Text>
    </Pressable>
  );
}

function Alert(props: { tone: 'info' | 'success' | 'warning' | 'danger'; title?: string; children?: string }) {
  return (
    <View accessibilityRole="alert" style={[styles.alert, styles[`alert_${props.tone}`]]}>
      {props.title && <Text style={styles.strong}>{props.title}</Text>}
      {props.children && <Text style={styles.body}>{props.children}</Text>}
    </View>
  );
}

export default function AvailabilityScreen({ session, client: injected, clinician }: Props): React.JSX.Element {
  const client = useMemo(() => injected ?? createAvailabilityClient(session), [injected, session]);
  const isAdmin = session.role === 'admin';
  const self: Clinician = { id: session.userId, name: session.name };

  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [target, setTarget] = useState<Clinician | null>(clinician ?? (isAdmin ? null : self));
  const [view, setView] = useState<View_>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [availability, setAvailability] = useState<Availability>({ weeklyHours: [], exceptions: [] });
  const [draft, setDraft] = useState<DayDraft[]>(() => toDraft({ weeklyHours: [], exceptions: [] }));
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState<DaySlots[]>([]);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [removing, setRemoving] = useState<AvailabilityException | null>(null);
  const [exType, setExType] = useState<ExceptionType>('leave');
  const [exStart, setExStart] = useState('');
  const [exEnd, setExEnd] = useState('');
  const [exNote, setExNote] = useState('');
  const [exMissing, setExMissing] = useState(false);
  // Latest selected clinician; async results for any other id are stale and ignored.
  const targetIdRef = useRef<string | null>(null);
  targetIdRef.current = target?.id ?? null;

  useEffect(() => {
    if (!isAdmin) return;
    client
      .listClinicians()
      .then((list) => {
        setClinicians(list);
        setTarget((current) => current ?? list[0] ?? null);
        if (list.length === 0) setView('ready');
      })
      .catch(() => setView('error'));
  }, [client, isAdmin, reloadKey]);

  const loadPreview = useCallback(
    async (id: string) => {
      const dates = Array.from({ length: PREVIEW_DAYS }, (_, i) => localDate(i));
      try {
        const days = await Promise.all(dates.map(async (date) => ({ date, slots: await client.getSlots(id, date) })));
        if (targetIdRef.current === id) setPreview(days);
      } catch {
        if (targetIdRef.current === id) setPreview([]);
      }
    },
    [client],
  );

  useEffect(() => {
    if (!target) return;
    let current = true;
    setView('loading');
    setConflict(null);
    setProblem('');
    client
      .getAvailability(target.id)
      .then((loaded) => {
        if (!current) return;
        setAvailability(loaded);
        setDraft(toDraft(loaded));
        setEditing(loaded.weeklyHours.length > 0 || loaded.exceptions.length > 0);
        setView('ready');
        void loadPreview(target.id);
      })
      .catch((err) => {
        if (current) setView(err instanceof ApiError && err.status === 403 ? 'refused' : 'error');
      });
    return () => {
      current = false;
    };
  }, [client, target, reloadKey, loadPreview]);

  const applyChange = async (run: () => Promise<ChangeResult>, message: string, conflictOf: (a: AffectedAppointment[]) => Conflict) => {
    if (!target) return;
    const id = target.id;
    setBusy(true);
    setProblem('');
    try {
      const result = await run();
      if (targetIdRef.current !== id) return;
      setAvailability(result.availability);
      setDraft(toDraft(result.availability));
      setEditing(true);
      if (result.affectedAppointments.length > 0) {
        setConflict(conflictOf(result.affectedAppointments));
        setNotice('');
      } else {
        setConflict(null);
        setNotice(message);
      }
      void loadPreview(id);
    } catch (err) {
      if (targetIdRef.current !== id) return;
      if (err instanceof ApiError && err.status === 403) setView('refused');
      else setProblem(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const saveWeeklyHours = () =>
    applyChange(
      () =>
        client.saveWeeklyHours(
          target!.id,
          draft.filter((d) => d.on).map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime })),
        ),
      'Weekly hours saved',
      (appointments) => ({ saved: 'Weekly hours saved.', relation: 'outside them', appointments }),
    );

  const submitException = async () => {
    if (!exStart) {
      setExMissing(true);
      return;
    }
    const input = { type: exType, startDate: exStart, endDate: exEnd || exStart, note: exNote.trim() };
    setDrawerOpen(false);
    await applyChange(
      () => client.addException(target!.id, input),
      `${typeLabel(exType)} saved`,
      (appointments) => ({ saved: `${typeLabel(exType)} saved.`, relation: 'inside it', appointments }),
    );
  };

  const removeException = async () => {
    const exception = removing;
    setRemoving(null);
    if (!exception) return;
    await applyChange(() => client.removeException(target!.id, exception.id), 'Exception removed', () => {
      throw new Error('Removing an exception cannot affect appointments');
    });
  };

  const openDrawer = () => {
    setExType('leave');
    setExStart('');
    setExEnd('');
    setExNote('');
    setExMissing(false);
    setDrawerOpen(true);
  };

  const updateDay = (weekday: number, patch: Partial<DayDraft>) =>
    setDraft((days) => days.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));

  const name = target?.name ?? '';
  const n = conflict?.appointments.length ?? 0;
  const today = localDate();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text accessibilityRole="header" style={styles.h1}>
        Availability
      </Text>
      <Text style={styles.off}>
        {isAdmin ? 'Editing as admin. Changes apply to the clinician selected below.' : `${name} · signed in as ${session.role}`}
      </Text>

      {isAdmin && clinicians.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.label}>Clinician</Text>
          <View style={styles.row}>
            {clinicians.map((c) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={`Choose ${c.name}`}
                accessibilityState={{ selected: c.id === target?.id }}
                onPress={() => setTarget(c)}
                style={[styles.chip, c.id === target?.id && styles.chipOn]}
              >
                <Text style={styles.body}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.badge, styles.badgeWarning]}>Admin edit</Text>
        </View>
      )}

      {notice !== '' && (
        <Alert tone="success">{isAdmin ? `${notice} for ${name}. Their availability now shows the change.` : notice}</Alert>
      )}
      {problem !== '' && <Alert tone="danger" title="Your changes weren't saved">{problem}</Alert>}

      {view === 'loading' && (
        <View accessibilityState={{ busy: true }} style={styles.card}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.skeleton} />
          ))}
        </View>
      )}

      {view === 'error' && (
        <View>
          <Alert tone="danger" title="Availability didn't load">
            We couldn't reach the server. Your hours are unchanged. Check your connection and try again.
          </Alert>
          <Button label="Retry" onPress={() => setReloadKey((k) => k + 1)} />
        </View>
      )}

      {view === 'refused' && (
        <View style={styles.gap}>
          <Alert tone="danger" title={`You can't change ${name}'s availability`}>
            {`Only ${name} or an admin can change these hours. Nothing was saved.`}
          </Alert>
          {session.role === 'clinician' && <Button label="Go to my availability" kind="primary" onPress={() => setTarget(self)} />}
          <View style={styles.card}>
            <Text style={styles.h2}>{`${name}, weekly hours`}</Text>
            <Text style={styles.off}>Read only.</Text>
            <Button label="Save weekly hours" disabled onPress={() => undefined} />
          </View>
        </View>
      )}

      {view === 'ready' && isAdmin && !target && (
        <View style={styles.card}>
          <Text style={styles.h2}>No clinicians to show</Text>
          <Text style={styles.off}>A clinician appears here after they first open their availability.</Text>
        </View>
      )}

      {view === 'ready' && target && !editing && (
        <View style={styles.card}>
          <Text style={styles.h2}>No working hours set</Text>
          <Text style={styles.off}>
            {`Patients can't book ${isAdmin ? 'this clinician' : 'you'} until weekly hours are set. Start with the days usually worked.`}
          </Text>
          <Button label="Set weekly hours" kind="primary" onPress={() => setEditing(true)} />
        </View>
      )}

      {view === 'ready' && target && editing && (
        <View style={styles.gap}>
          <View style={styles.row}>
            <Button label="Add exception" onPress={openDrawer} />
            <Button label="Save weekly hours" kind="primary" disabled={busy} onPress={saveWeeklyHours} />
          </View>

          {conflict && (
            <View style={styles.gap}>
              <Alert tone="warning" title={`${conflict.saved} ${n} booked ${n === 1 ? 'appointment' : 'appointments'} ${n === 1 ? 'falls' : 'fall'} ${conflict.relation} and ${n === 1 ? 'stays' : 'stay'} booked.`}>
                Nothing was cancelled. Contact each patient, or reschedule from the appointment, to clear these.
              </Alert>
              {conflict.appointments.map((a) => (
                <View key={a.id} style={styles.card}>
                  <Text style={styles.strong}>{a.patientName}</Text>
                  <Text style={styles.body}>{formatWhen(a.date, a.startTime)}</Text>
                  <Text style={[styles.badge, styles.badgeSuccess]}>{a.status}</Text>
                </View>
              ))}
              <Button label="Done, keep appointments booked" kind="primary" onPress={() => setConflict(null)} />
            </View>
          )}

          <View style={styles.card} accessibilityLabel="Weekly working hours">
            <Text accessibilityRole="header" style={styles.h2}>
              Weekly working hours
            </Text>
            <Text style={styles.off}>Repeats every week. Turn a day off to remove its hours.</Text>
            {draft.map((d) => {
              const day = WEEKDAYS[d.weekday - 1];
              return (
                <View key={d.weekday} style={styles.dayRow}>
                  <Text style={styles.strong}>{day}</Text>
                  <View style={styles.switchBox}>
                    <Switch
                      accessibilityLabel={`${day} working`}
                      value={d.on}
                      onValueChange={(on) => updateDay(d.weekday, { on })}
                    />
                  </View>
                  {d.on ? (
                    <View style={styles.row}>
                      <TextInput
                        accessibilityLabel={`${day} from`}
                        style={styles.input}
                        value={d.startTime}
                        onChangeText={(startTime) => updateDay(d.weekday, { startTime })}
                      />
                      <Text style={styles.off}>to</Text>
                      <TextInput
                        accessibilityLabel={`${day} to`}
                        style={styles.input}
                        value={d.endTime}
                        onChangeText={(endTime) => updateDay(d.weekday, { endTime })}
                      />
                    </View>
                  ) : (
                    <Text style={styles.off}>Not working</Text>
                  )}
                </View>
              );
            })}
            <Alert tone="info">Shortening hours never cancels a booked appointment. You will see any it affects when you save.</Alert>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.h2}>
              Exceptions
            </Text>
            <Text style={styles.off}>{`${availability.exceptions.filter((e) => e.endDate >= today).length} upcoming`}</Text>
            {availability.exceptions.map((e) => {
              const dates = formatRange(e.startDate, e.endDate);
              return (
                <View key={e.id} style={styles.exRow}>
                  <View style={styles.flex}>
                    <Text style={[styles.badge, e.type === 'leave' && styles.badgeWarning]}>{typeLabel(e.type)}</Text>
                    <Text style={styles.strong}>{dates}</Text>
                    {e.note !== '' && <Text style={styles.off}>{e.note}</Text>}
                  </View>
                  <Button label={`Remove ${e.type}, ${dates}`} onPress={() => setRemoving(e)} />
                </View>
              );
            })}
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.h2}>
              What patients see
            </Text>
            <Text style={styles.off}>Open slots are 30 minutes long.</Text>
            {preview.map((d) => (
              <View key={d.date}>
                <Text style={styles.strong}>{formatDayHeading(d.date)}</Text>
                {d.slots.length === 0 ? (
                  <Text style={styles.off}>No slots shown.</Text>
                ) : (
                  <View style={styles.row}>
                    {d.slots.map((s) => (
                      <Text key={s} style={styles.slot}>
                        {s}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>
      )}

      <Modal visible={drawerOpen} transparent animationType="slide" onRequestClose={() => setDrawerOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.scrim} />
          <View style={[styles.sheet, styles.gap]}>
            <Text accessibilityRole="header" style={styles.h2}>
              Add exception
            </Text>
            <Text style={styles.label}>Type</Text>
            <View style={styles.row}>
              {EXCEPTION_TYPES.map((t) => (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Type ${t.label}`}
                  accessibilityState={{ selected: exType === t.id }}
                  onPress={() => setExType(t.id)}
                  style={[styles.chip, exType === t.id && styles.chipOn]}
                >
                  <Text style={styles.body}>{t.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>First day</Text>
            <TextInput
              accessibilityLabel="First day"
              placeholder="YYYY-MM-DD"
              style={[styles.input, exMissing && styles.invalid]}
              value={exStart}
              onChangeText={(v) => {
                setExStart(v);
                setExMissing(false);
              }}
            />
            <Text style={exMissing ? styles.error : styles.off}>
              {exMissing ? 'First day is required' : 'The first day you are away.'}
            </Text>
            <Text style={styles.label}>Last day</Text>
            <TextInput accessibilityLabel="Last day" placeholder="YYYY-MM-DD" style={styles.input} value={exEnd} onChangeText={setExEnd} />
            <Text style={styles.off}>Leave blank for a single day.</Text>
            <Text style={styles.label}>Note</Text>
            <TextInput accessibilityLabel="Note" style={styles.input} value={exNote} onChangeText={setExNote} />
            <Text style={styles.off}>Booked appointments in these dates stay booked. You'll see them after saving.</Text>
            <View style={styles.row}>
              <Button label="Save exception" kind="primary" disabled={busy} onPress={submitException} />
              <Button label="Cancel" onPress={() => setDrawerOpen(false)} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={removing !== null} transparent animationType="fade" onRequestClose={() => setRemoving(null)}>
        <View style={styles.backdrop}>
          <View style={styles.scrim} />
          <View style={[styles.sheet, styles.gap]}>
            <Text accessibilityRole="header" style={styles.h2}>
              Remove this exception?
            </Text>
            <Text style={styles.body}>
              {removing
                ? `${removing.note ? `${removing.note}, ` : ''}${formatRange(removing.startDate, removing.endDate)} will be removed and your weekly hours apply on those days again.`
                : ''}
            </Text>
            <View style={styles.row}>
              <Button label="Remove exception" kind="danger" onPress={removeException} />
              <Button label="Keep exception" onPress={() => setRemoving(null)} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const t = theme;
const styles = StyleSheet.create({
  page: { padding: t['space-3'], gap: t['space-3'], backgroundColor: t['color-bg'] },
  gap: { gap: t['space-3'] },
  flex: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: t['space-2'] },
  h1: { fontSize: t['font-size-xl'], fontWeight: t['font-weight-bold'], color: t['color-fg'] },
  h2: { fontSize: t['font-size-lg'], fontWeight: t['font-weight-bold'], color: t['color-fg'] },
  strong: { fontSize: t['font-size-md'], fontWeight: t['font-weight-bold'], color: t['color-fg'] },
  body: { fontSize: t['font-size-md'], color: t['color-fg'] },
  off: { fontSize: t['font-size-sm'], color: t['color-fg-muted'] },
  label: { fontSize: t['font-size-sm'], fontWeight: t['font-weight-medium'], color: t['color-fg'] },
  error: { fontSize: t['font-size-sm'], color: t['color-danger'] },
  card: {
    borderWidth: t['border-width'],
    borderColor: t['color-border'],
    borderRadius: t['radius-md'],
    padding: t['space-3'],
    gap: t['space-2'],
    backgroundColor: t['color-bg'],
  },
  dayRow: {
    paddingVertical: t['space-2'],
    borderBottomWidth: t['border-width'],
    borderBottomColor: t['color-border'],
    gap: t['space-2'],
  },
  // The switch sits in a box as tall as a standard control so it is easy to tap.
  switchBox: { minHeight: t['size-control-md'], minWidth: t['size-control-md'], justifyContent: 'center', alignItems: 'flex-start' },
  input: {
    minHeight: t['size-control-md'],
    minWidth: t['size-control-md'] * 2,
    borderWidth: t['border-width'],
    borderColor: t['color-border-strong'],
    borderRadius: t['radius-md'],
    paddingHorizontal: t['space-2'],
    fontSize: t['font-size-md'],
    color: t['color-fg'],
  },
  invalid: { borderColor: t['color-danger'] },
  button: {
    minHeight: t['size-control-md'],
    paddingHorizontal: t['space-3'],
    borderRadius: t['radius-md'],
    borderWidth: t['border-width'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: t['color-primary'], borderColor: t['color-primary'] },
  secondary: { backgroundColor: t['color-bg'], borderColor: t['color-border-strong'] },
  danger: { backgroundColor: t['color-danger'], borderColor: t['color-danger'] },
  disabled: { opacity: 0.5 },
  buttonText: { fontSize: t['font-size-md'], fontWeight: t['font-weight-bold'], color: t['color-fg'] },
  onFill: { color: t['color-on-primary'] },
  alert: { borderWidth: t['border-width'], borderRadius: t['radius-md'], padding: t['space-3'], gap: t['space-1'] },
  alert_info: { borderColor: t['color-info'], backgroundColor: t['color-info-subtle'] },
  alert_success: { borderColor: t['color-success'], backgroundColor: t['color-success-subtle'] },
  alert_warning: { borderColor: t['color-warning'], backgroundColor: t['color-warning-subtle'] },
  alert_danger: { borderColor: t['color-danger'], backgroundColor: t['color-danger-subtle'] },
  badge: {
    alignSelf: 'flex-start',
    fontSize: t['font-size-sm'],
    color: t['color-fg'],
    backgroundColor: t['color-bg-subtle'],
    paddingHorizontal: t['space-2'],
    paddingVertical: t['space-1'],
    borderRadius: t['radius-sm'],
  },
  badgeWarning: { color: t['color-warning'], backgroundColor: t['color-warning-subtle'] },
  badgeSuccess: { color: t['color-success'], backgroundColor: t['color-success-subtle'] },
  chip: {
    minHeight: t['size-control-md'],
    paddingHorizontal: t['space-3'],
    justifyContent: 'center',
    borderWidth: t['border-width'],
    borderColor: t['color-border-strong'],
    borderRadius: t['radius-md'],
  },
  chipOn: { backgroundColor: t['color-info-subtle'], borderColor: t['color-primary'] },
  slot: {
    paddingHorizontal: t['space-2'],
    paddingVertical: t['space-1'],
    borderWidth: t['border-width'],
    borderColor: t['color-border-strong'],
    borderRadius: t['radius-sm'],
    fontSize: t['font-size-sm'],
    color: t['color-fg'],
  },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t['space-2'],
    paddingVertical: t['space-2'],
    borderBottomWidth: t['border-width'],
    borderBottomColor: t['color-border'],
  },
  skeleton: { height: t['size-control-md'], borderRadius: t['radius-sm'], backgroundColor: t['color-bg-subtle'] },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: t['color-fg'], opacity: t['opacity-backdrop'] },
  sheet: { backgroundColor: t['color-bg'], padding: t['space-3'], borderTopLeftRadius: t['radius-md'], borderTopRightRadius: t['radius-md'] },
});
