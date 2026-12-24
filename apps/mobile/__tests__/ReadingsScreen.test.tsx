import { Alert } from 'react-native';
import { has, installFakeApi, patient, press, renderScreen, sample, text, type } from './support';

// The first render cold-loads React Native and the screen; that alone takes ~4s, close to the 5s default.
jest.setTimeout(20000);

afterEach(() => jest.restoreAllMocks());

describe('ReadingsScreen', () => {
  it('sends the bearer token and shows web and mobile readings in one history', async () => {
    const { fetchMock } = installFakeApi([
      sample({ id: 'a', source: 'web' }),
      sample({ id: 'b', type: 'glucose', value: 5.6, unit: 'mmol/L', source: 'mobile' }),
    ]);
    const r = await renderScreen();
    expect(text(r)).toContain('72.4 kg');
    expect(text(r)).toContain('5.6 mmol/L');
    expect(text(r)).toContain('Web');
    expect(text(r)).toContain('Mobile app');
    const [, init] = fetchMock.mock.calls[0];
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer patient-token' });
  });

  it('re-fetches after saving, marking the reading as logged on mobile', async () => {
    const { fetchMock } = installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await type(r, 'Value', '72.4');
    await press(r, 'Unit kg');
    await press(r, 'Save reading');
    expect(text(r)).toContain('72.4 kg');
    expect(text(r)).toContain('Reading saved');
    const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')!;
    expect(JSON.parse((post[1] as RequestInit).body as string)).toMatchObject({ source: 'mobile', type: 'weight' });
    expect(fetchMock.mock.calls.filter(([, init]) => !(init as RequestInit)?.method)).toHaveLength(2);
  });

  it('shows the changed value after an edit', async () => {
    installFakeApi([sample()]);
    const r = await renderScreen();
    await press(r, 'Edit Weight reading');
    await type(r, 'Value', '73');
    await press(r, 'Save reading');
    expect(text(r)).toContain('73 kg');
    expect(text(r)).not.toContain('72.4 kg');
    expect(text(r)).toContain('Reading updated');
  });

  it('removes a reading once the delete is confirmed', async () => {
    installFakeApi([sample()]);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const r = await renderScreen();
    await press(r, 'Delete Weight reading');
    const buttons = alert.mock.calls[0][2]!;
    expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Delete reading']);
    const { act } = require('react-test-renderer');
    await act(async () => {
      buttons[1].onPress!();
    });
    expect(text(r)).not.toContain('72.4 kg');
    expect(text(r)).toContain('Reading deleted');
  });
});

describe('ReadingsScreen states', () => {
  it('hides every entry control from staff and explains why', async () => {
    const { fetchMock } = installFakeApi([sample()]);
    const r = await renderScreen({ ...patient, role: 'clinician' });
    expect(text(r)).toContain('Readings are entered by patients');
    expect(has(r, 'Log reading')).toBe(false);
    expect(has(r, 'Edit Weight reading')).toBe(false);
    expect(has(r, 'Delete Weight reading')).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the forbidden notice when the API refuses an edit', async () => {
    const { fetchMock } = installFakeApi([sample()]);
    const r = await renderScreen();
    await press(r, 'Edit Weight reading');
    fetchMock.mockImplementationOnce(async () => ({ ok: false, status: 403, json: async () => ({}) }) as Response);
    await press(r, 'Save reading');
    expect(text(r)).toContain('You can only edit your own readings');
    await press(r, 'Back to my readings');
    expect(text(r)).toContain('72.4 kg');
  });

  it('shows the empty state', async () => {
    installFakeApi([]);
    const r = await renderScreen();
    expect(text(r)).toContain('No readings yet');
  });

  it('shows an error with Retry, and never data without a token', async () => {
    installFakeApi([sample()], { status: 500 });
    const r = await renderScreen();
    expect(text(r)).toContain('Your readings did not load');
    expect(has(r, 'Retry')).toBe(true);

    const { fetchMock } = installFakeApi([sample()]);
    const noToken = await renderScreen({ ...patient, accessToken: null });
    expect(text(noToken)).toContain('Your readings did not load');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('filters by type', async () => {
    installFakeApi([sample(), sample({ id: 'r2', type: 'glucose', value: 5.6, unit: 'mmol/L' })]);
    const r = await renderScreen();
    await press(r, 'Filter Glucose');
    expect(text(r)).not.toContain('72.4 kg');
    expect(text(r)).toContain('5.6 mmol/L');
  });

  it('states the 30-year retention', async () => {
    installFakeApi([sample()]);
    const r = await renderScreen();
    expect(text(r)).toContain('Readings older than 30 years are not shown');
  });
});
