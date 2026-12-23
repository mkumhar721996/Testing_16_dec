import { hasButton, note, open, press, rendered, Stub, type } from './testUtils';

// The first render pays the cold module-transform cost, which can pass Jest's 5s default.
jest.setTimeout(30000);

describe('CareRecordScreen doctor', () => {
  let stub: Stub;
  beforeEach(() => {
    stub = { notes: [], calls: [] };
  });

  it('AC2: records a note with diagnoses and shows it', async () => {
    const renderer = await open('doctor', stub);
    await press(renderer, 'Record visit note');
    await type(renderer, 'note-text', 'Cough');
    await type(renderer, 'dx-text', 'Bronchitis\n\n Asthma ');
    await press(renderer, 'Save visit note');
    expect(stub.calls.find((c) => c.method === 'POST')?.body).toEqual({ text: 'Cough', diagnoses: ['Bronchitis', 'Asthma'] });
    expect(rendered(renderer)).toContain('Cough');
    expect(rendered(renderer)).toContain('Bronchitis');
    expect(rendered(renderer)).toContain('Visit note saved to Maria Okafor’s care record');
  });

  it('refuses diagnoses without a note and sends nothing', async () => {
    const renderer = await open('doctor', stub);
    await press(renderer, 'Record visit note');
    await type(renderer, 'dx-text', 'Asthma');
    await press(renderer, 'Save visit note');
    expect(rendered(renderer)).toContain('Visit note is required. Diagnoses cannot be saved without one.');
    expect(stub.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('shows "Save refused." when the API refuses', async () => {
    stub.postStatus = 403;
    const renderer = await open('doctor', stub);
    await press(renderer, 'Record visit note');
    await type(renderer, 'note-text', 'x');
    await press(renderer, 'Save visit note');
    expect(rendered(renderer)).toContain('Save refused.');
  });

  it('shows edit and history only when the API allows them', async () => {
    stub.notes = [note({ canEdit: true, hasHistory: true }), note({ id: 'n2', text: 'Other doctor note' })];
    const renderer = await open('doctor', stub);
    expect(hasButton(renderer, 'Edit note')).toBe(true);
    expect(hasButton(renderer, 'View history')).toBe(true);
    expect(rendered(renderer)).toContain('Other doctor note');
  });

  it('shows the doctor empty state', async () => {
    const renderer = await open('doctor', stub);
    expect(rendered(renderer)).toContain('No visit notes for Maria Okafor yet.');
  });
});
