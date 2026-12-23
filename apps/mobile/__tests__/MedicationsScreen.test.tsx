import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import MedicationsScreen from '../src/screens/MedicationsScreen';
import { SessionProvider } from '../src/session/session';

const metformin = {
  id: 'm1',
  name: 'Metformin',
  dose: '500 mg tablet',
  frequency: 'Twice a day with meals',
  purpose: 'Blood sugar control',
  prescriber: 'Dr. Tomas Weber',
  startedOn: '2026-09-02',
  instructions: 'Take with food to reduce stomach upset.',
};
const maria = { id: 'p1', name: 'Maria Okafor', mrn: 'MRN 004821' };
const session = { getAccessToken: async () => 'fake-token', subject: 'auth0|patient-1' };

// A plain stub, not a real Response: reading a real body takes macrotasks, which the microtask flush cannot await.
const json = (body: unknown, status = 200) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) });

function mockApi(opts: { relationship?: 'self' | 'caregiver'; medications: unknown[] }) {
  const patient = { ...maria, relationship: opts.relationship ?? 'self' };
  const fetchMock = jest.fn((url: string) =>
    url.endsWith('/me/patients') ? json([patient]) : json({ patient, medications: opts.medications }),
  );
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
  return fetchMock;
}

async function flush() {
  await ReactTestRenderer.act(async () => {
    // The React Native preset may fake timers, so drain microtasks instead of using setTimeout.
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
  });
}

async function renderScreen() {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <SessionProvider value={session}>
        <MedicationsScreen />
      </SessionProvider>,
    );
  });
  await flush();
  return renderer;
}

const text = (renderer: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(renderer.toJSON());

describe('MedicationsScreen', () => {
  it('shows the medication list', async () => {
    mockApi({ medications: [metformin] });
    const json = text(await renderScreen());
    expect(json).toContain('Metformin');
    expect(json).toContain('My medications');
    expect(json).toContain('Maria Okafor, MRN 004821');
  });

  it('shows name, dose and frequency and no discontinued medication', async () => {
    mockApi({ medications: [metformin] });
    const json = text(await renderScreen());
    expect(json).toContain('500 mg tablet');
    expect(json).toContain('Twice a day with meals');
    expect(json).not.toContain('Amoxicillin');
  });

  it('shows the caregiver banner', async () => {
    mockApi({ relationship: 'caregiver', medications: [metformin] });
    expect(text(await renderScreen())).toContain("You are viewing Maria Okafor's medications as her caregiver.");
  });

  it('shows a message when no medications are recorded', async () => {
    mockApi({ medications: [] });
    const renderer = await renderScreen();
    expect(text(renderer)).toContain('No medications are recorded.');
    expect(renderer.root.findAllByProps({ testID: 'view-details' })).toHaveLength(0);
  });

  it('shows the loading state while the request is pending', async () => {
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => new Promise(() => {}));
    expect(text(await renderScreen())).toContain('Loading your medications…');
  });

  it('shows an error and retries once', async () => {
    const fetchMock = jest.fn(() => json({ message: 'down' }, 500));
    (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
    const renderer = await renderScreen();
    expect(text(renderer)).toContain('Your medications did not load.');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await ReactTestRenderer.act(() => {
      renderer.root.findByProps({ testID: 'retry' }).props.onPress();
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('has no add, edit or remove controls and refuses a change request', async () => {
    mockApi({ medications: [metformin] });
    const renderer = await renderScreen();
    expect(text(renderer)).not.toMatch(/Add medication|Edit|Remove|Delete/);

    await ReactTestRenderer.act(() => {
      renderer.root.findByProps({ testID: 'view-details' }).props.onPress();
    });
    expect(text(renderer)).toContain('Blood sugar control');
    expect(text(renderer)).toContain('Dr. Tomas Weber, 2 Sep 2026');
    expect(text(renderer)).toContain('Take with food to reduce stomach upset.');

    await ReactTestRenderer.act(() => {
      renderer.root.findByProps({ testID: 'request-change' }).props.onPress();
    });
    expect(text(renderer)).toContain('Change not made.');
    expect(text(renderer)).toContain('Metformin');
  });
});
