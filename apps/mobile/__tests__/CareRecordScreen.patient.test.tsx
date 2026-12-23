import { hasButton, note, open, rendered, Stub } from './testUtils';

// The first render pays the cold module-transform cost, which can pass Jest's 5s default.
jest.setTimeout(30000);

describe('CareRecordScreen patient', () => {
  let stub: Stub;
  beforeEach(() => {
    stub = { notes: [], calls: [] };
  });

  it('AC4/AC7: shows notes and diagnoses, including a 1997 note, with no write controls', async () => {
    stub.notes = [note(), note({ id: 'old', recordedAt: '1997-11-20T10:00:00Z', text: 'Tonsillitis review', diagnoses: [] })];
    const renderer = await open('patient', stub);
    const json = rendered(renderer);
    expect(json).toContain('Cough');
    expect(json).toContain('Bronchitis');
    expect(json).toContain('Tonsillitis review');
    expect(json).toContain('20 Nov 1997');
    expect(json).toContain('Only your own notes are shown. Health records are kept for 30 years.');
    expect(json).not.toContain('Edit note');
    expect(json).not.toContain('View history');
    expect(json).not.toContain('Record visit note');
    expect(hasButton(renderer, 'Edit note')).toBe(false);
  });

  it('shows the empty state', async () => {
    const renderer = await open('patient', stub);
    expect(rendered(renderer)).toContain('No visit notes yet.');
  });

  it('AC8: an admin sees the notice and no notes', async () => {
    stub.careRecordStatus = 403;
    stub.notes = [note()];
    const renderer = await open('admin', stub);
    expect(rendered(renderer)).toContain('Visit notes and diagnoses are not shown to admins.');
    expect(rendered(renderer)).not.toContain('Cough');
  });

  it('shows an error with Retry when the record does not load', async () => {
    stub.careRecordStatus = 500;
    const renderer = await open('patient', stub);
    expect(rendered(renderer)).toContain('Visit notes did not load.');
    expect(hasButton(renderer, 'Retry')).toBe(true);
  });
});
