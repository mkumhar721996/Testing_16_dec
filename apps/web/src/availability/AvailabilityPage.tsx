import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './availability.css';
import { AddExceptionDrawer } from './AddExceptionDrawer';
import { AdminClinicianPicker } from './AdminClinicianPicker';
import { AffectedAppointmentsPanel } from './AffectedAppointmentsPanel';
import {
  AffectedAppointment,
  ApiError,
  Availability,
  AvailabilityClient,
  AvailabilityException,
  ChangeResult,
  Clinician,
  createAvailabilityClient,
  NewException,
  Session,
} from './availabilityClient';
import { EXCEPTION_LABELS, ExceptionsCard } from './ExceptionsCard';
import { formatRange, localDate } from './format';
import { DaySlots, PatientPreviewCard } from './PatientPreviewCard';
import { DayDraft, WeeklyHoursCard } from './WeeklyHoursCard';

export type AvailabilityPageProps = {
  session: Session;
  /** Defaults to a client calling the Common API with the session's access token. */
  client?: AvailabilityClient;
  /** Open this clinician instead of the signed-in one. */
  clinician?: Clinician;
};

type View = 'loading' | 'ready' | 'error' | 'refused';
type Conflict = { saved: string; relation: string; appointments: AffectedAppointment[] };

const PREVIEW_DAYS = 7;

function toDraft(availability: Availability): DayDraft[] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const found = availability.weeklyHours.find((d) => d.weekday === weekday);
    return {
      weekday,
      on: Boolean(found),
      startTime: found?.startTime ?? '09:00',
      endTime: found?.endTime ?? '17:00',
    };
  });
}

export function AvailabilityPage({ session, client: injected, clinician }: AvailabilityPageProps) {
  const client = useMemo(() => injected ?? createAvailabilityClient(session.getAccessToken), [injected, session]);
  const isAdmin = session.role === 'admin';
  const self: Clinician = { id: session.userId, name: session.name };

  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [target, setTarget] = useState<Clinician | null>(clinician ?? (isAdmin ? null : self));
  const [view, setView] = useState<View>('loading');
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
  // Latest selected clinician; async results for any other id are stale and ignored.
  const targetIdRef = useRef<string | null>(null);
  targetIdRef.current = target?.id ?? null;

  // Admins pick from the clinicians who have opened their availability.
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

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const applyChange = async (
    run: () => Promise<ChangeResult>,
    message: string,
    onAffected: (a: AffectedAppointment[]) => Conflict,
  ) => {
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
        setConflict(onAffected(result.affectedAppointments));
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

  const addException = async (input: NewException) => {
    setDrawerOpen(false);
    await applyChange(
      () => client.addException(target!.id, input),
      `${EXCEPTION_LABELS[input.type]} saved`,
      (appointments) => ({ saved: `${EXCEPTION_LABELS[input.type]} saved.`, relation: 'inside it', appointments }),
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

  const name = target?.name ?? '';
  const retry = () => setReloadKey((k) => k + 1);

  return (
    <div className="availability-page stack">
      <div className="page-head">
        <div>
          <h1>Availability</h1>
          {isAdmin ? (
            <p className="off">Editing as admin. Changes apply to the clinician selected below.</p>
          ) : (
            <p className="off">{name} · signed in as {session.role}</p>
          )}
        </div>
        {view === 'ready' && target && editing && (
          <div className="cluster">
            <button type="button" className="btn btn-secondary" onClick={() => setDrawerOpen(true)}>
              Add exception
            </button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={saveWeeklyHours}>
              Save weekly hours
            </button>
          </div>
        )}
      </div>

      {isAdmin && clinicians.length > 0 && (
        <AdminClinicianPicker
          clinicians={clinicians}
          selectedId={target?.id ?? ''}
          onSelect={(id) => setTarget(clinicians.find((c) => c.id === id) ?? null)}
        />
      )}

      {notice && isAdmin && (
        <div className="alert alert-success" role="status">
          <span>{`${notice} for ${name}. Their availability now shows the change.`}</span>
        </div>
      )}

      {problem && (
        <div className="alert alert-danger" role="alert">
          <div className="stack stack-sm">
            <strong>Your changes weren't saved</strong>
            <span>{problem}</span>
          </div>
        </div>
      )}

      {view === 'loading' && (
        <div aria-busy="true">
          <div className="cols">
            <div className="card stack">
              <span className="skeleton sk-row" />
              <span className="skeleton sk-row" />
              <span className="skeleton sk-row" />
              <span className="skeleton sk-row" />
            </div>
            <div className="card stack">
              <span className="skeleton sk-row" />
              <span className="skeleton sk-row" />
            </div>
          </div>
        </div>
      )}

      {view === 'error' && (
        <div className="alert alert-danger" role="alert">
          <div className="stack stack-sm">
            <strong>Availability didn't load</strong>
            <span>We couldn't reach the server. Your hours are unchanged. Check your connection and try again.</span>
            <div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'refused' && (
        <div>
          <div className="alert alert-danger" role="alert">
            <div className="stack stack-sm">
              <strong>{`You can't change ${name}'s availability`}</strong>
              <span>{`Only ${name} or an admin can change these hours. Nothing was saved.`}</span>
              {session.role === 'clinician' && (
                <div className="cluster">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setTarget(self)}>
                    Go to my availability
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="card" style={{ marginTop: 'var(--space-3)' }}>
            <h2 className="card-title">{`${name}, weekly hours`}</h2>
            <p className="off">Read only.</p>
            <button type="button" className="btn btn-secondary" disabled aria-disabled="true">
              Save weekly hours
            </button>
          </div>
        </div>
      )}

      {view === 'ready' && isAdmin && !target && (
        <div className="empty-state">
          <h3>No clinicians to show</h3>
          <p>A clinician appears here after they first open their availability.</p>
        </div>
      )}

      {view === 'ready' && target && !editing && (
        <div className="empty-state">
          <h3>No working hours set</h3>
          <p>Patients can't book {isAdmin ? 'this clinician' : 'you'} until weekly hours are set. Start with the days usually worked.</p>
          <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>
            Set weekly hours
          </button>
        </div>
      )}

      {view === 'ready' && target && editing && (
        <>
          {conflict && (
            <AffectedAppointmentsPanel
              saved={conflict.saved}
              relation={conflict.relation}
              appointments={conflict.appointments}
              onDone={() => setConflict(null)}
            />
          )}
          <div className="cols">
            <WeeklyHoursCard days={draft} onChange={setDraft} />
            <div className="stack">
              <ExceptionsCard exceptions={availability.exceptions} onRemove={setRemoving} />
              <PatientPreviewCard days={preview} />
            </div>
          </div>
        </>
      )}

      {drawerOpen && <AddExceptionDrawer busy={busy} onSubmit={addException} onClose={() => setDrawerOpen(false)} />}

      {removing && (
        <>
          <div className="backdrop" onClick={() => setRemoving(null)} />
          <div className="modal stack" role="dialog" aria-modal="true" aria-labelledby="rm-t">
            <h2 id="rm-t" className="card-title">
              Remove this exception?
            </h2>
            <p>
              {removing.note ? `${removing.note}, ` : ''}
              {formatRange(removing.startDate, removing.endDate)} will be removed and your weekly hours apply on those
              days again. Patients can book open slots then.
            </p>
            <div className="cluster">
              <button type="button" className="btn btn-danger" onClick={removeException}>
                Remove exception
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setRemoving(null)}>
                Keep exception
              </button>
            </div>
          </div>
        </>
      )}

      {notice && !isAdmin && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
