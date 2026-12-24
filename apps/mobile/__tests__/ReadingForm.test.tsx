import { has, installFakeApi, press, renderScreen, sample, text, type } from './support';

// The first render cold-loads React Native and the screen, which takes ~5s, the default timeout.
jest.setTimeout(20000);

describe('ReadingForm', () => {
  it('offers the units of each type', async () => {
    installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    expect(has(r, 'Unit kg') && has(r, 'Unit lb')).toBe(true);
    await press(r, 'Type Glucose');
    expect(has(r, 'Unit mg/dL') && has(r, 'Unit mmol/L')).toBe(true);
    expect(has(r, 'Unit kg')).toBe(false);
    await press(r, 'Type Activity');
    expect(text(r)).toContain('Amount');
  });

  it('posts systolic, diastolic and the fixed mmHg for blood pressure', async () => {
    const { fetchMock } = installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await press(r, 'Type Blood pressure');
    expect(has(r, 'Value')).toBe(false);
    expect(text(r)).toContain('mmHg');
    await type(r, 'Systolic', '128');
    await type(r, 'Diastolic', '82');
    await press(r, 'Save reading');
    expect(text(r)).toContain('128/82 mmHg');
    const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')!;
    expect(JSON.parse((post[1] as RequestInit).body as string)).toMatchObject({
      type: 'blood_pressure',
      systolic: 128,
      diastolic: 82,
    });
  });

  it('sends the chosen unit, date, time and note and shows the note', async () => {
    const { fetchMock } = installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await type(r, 'Value', '160.2');
    await press(r, 'Unit lb');
    await type(r, 'Date', '2026-12-01');
    await type(r, 'Time', '08:30');
    await type(r, 'Note', 'Fasting');
    await press(r, 'Save reading');
    expect(text(r)).toContain('160.2 lb');
    expect(text(r)).toContain('Fasting');
    const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')!;
    const body = JSON.parse((post[1] as RequestInit).body as string);
    expect(body).toMatchObject({ unit: 'lb', note: 'Fasting' });
    expect(new Date(body.measuredAt).getTime()).toBe(new Date('2026-12-01T08:30').getTime());
  });

  it('shows "No note" for a reading saved without a note', async () => {
    installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await type(r, 'Value', '72.4');
    await press(r, 'Unit kg');
    await press(r, 'Save reading');
    expect(text(r)).toContain('No note');
  });

  it('names a missing value and unit next to their fields', async () => {
    installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await press(r, 'Save reading');
    expect(text(r)).toContain('Value is required');
    expect(text(r)).toContain('Unit is required');
    expect(r.root.findAll((n) => n.props.accessibilityLabel === 'Value' && n.props.accessibilityHint === 'Value is required')).not.toHaveLength(0);
  });

  it('names a missing systolic and diastolic value', async () => {
    installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await press(r, 'Type Blood pressure');
    await press(r, 'Save reading');
    expect(text(r)).toContain('Systolic value is required');
    expect(text(r)).toContain('Diastolic value is required');
  });

  it('refuses a future date and time with the field named', async () => {
    installFakeApi([]);
    const r = await renderScreen();
    await press(r, 'Log reading');
    await type(r, 'Value', '72.4');
    await press(r, 'Unit kg');
    await type(r, 'Date', '2999-01-01');
    await press(r, 'Save reading');
    expect(text(r)).toContain("Date and time can't be in the future. Choose now or earlier");
  });

  it('keeps the type fixed while editing', async () => {
    installFakeApi([sample()]);
    const r = await renderScreen();
    await press(r, 'Edit Weight reading');
    expect(r.root.findAll((n) => n.props.accessibilityLabel === 'Type Glucose' && n.props.disabled === true)).not.toHaveLength(0);
  });
});
