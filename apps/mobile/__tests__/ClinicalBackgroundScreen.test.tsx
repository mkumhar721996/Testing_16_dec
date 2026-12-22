import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import ClinicalBackgroundScreen from '../src/clinical-background/ClinicalBackgroundScreen';
import * as api from '../src/clinical-background/api';
import type { ClinicalBackgroundRecord, Entry } from '../src/clinical-background/types';

jest.mock('../src/clinical-background/api', () => ({
  ...jest.requireActual('../src/clinical-background/api'),
  getRecord: jest.fn(),
  addEntry: jest.fn(),
  updateEntry: jest.fn(),
}));

const mocked = api as jest.Mocked<typeof api>;
const patientId = '11111111-1111-4111-8111-111111111111';
const config = { baseUrl: '', getAccessToken: async () => 'fake-token' };

const entry = (over: Partial<Entry>): Entry => ({
  id: 'x',
  patientId,
  category: 'history',
  name: 'Appendectomy',
  status: 'Past',
  detail: 'Laparoscopic.',
  updatedById: 'clin-a',
  updatedByName: 'Dr Samuel Brandt',
  updatedAt: '2024-03-14T09:00:00.000Z',
  ...over,
});

const record = (canEdit: boolean, entries: Entry[]): ClinicalBackgroundRecord => ({
  patientDisplayName: 'Marcus Delaney',
  version: 0,
  entries,
  permissions: { canEdit, canExport: false, canDelete: false },
});

const seed = [
  entry({ id: 'h1' }),
  entry({ id: 'a1', category: 'allergies', name: 'Penicillin', status: 'Severe' }),
  entry({ id: 'c1', category: 'conditions', name: 'Asthma', status: 'Managed' }),
];

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

async function show() {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<ClinicalBackgroundScreen patientId={patientId} config={config} />);
  });
  mounted.push(renderer);
  return renderer;
}

const press = (r: ReactTestRenderer.ReactTestRenderer, label: string) =>
  ReactTestRenderer.act(async () => {
    r.root.findByProps({ accessibilityLabel: label }).props.onPress();
  });

const tree = (r: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(r.toJSON());

jest.setTimeout(30000);

beforeEach(() => jest.clearAllMocks());

// Unmounting clears the toast timer so it cannot fire after the test ends.
afterEach(() => {
  mounted.splice(0).forEach((r) => ReactTestRenderer.act(() => r.unmount()));
});

describe('ClinicalBackgroundScreen', () => {
  it('AC5: a clinician adds an entry and it shows', async () => {
    const saved = entry({ id: 'new', name: 'Tonsillectomy', detail: '' });
    mocked.getRecord.mockResolvedValueOnce(record(true, seed)).mockResolvedValueOnce({
      ...record(true, [...seed, saved]),
      version: 1,
    });
    mocked.addEntry.mockResolvedValue(undefined);
    const r = await show();
    await press(r, 'Add entry');
    await ReactTestRenderer.act(async () => {
      r.root.findByProps({ accessibilityLabel: 'Name' }).props.onChangeText('Tonsillectomy');
    });
    await press(r, 'Save entry');
    expect(tree(r)).toContain('Tonsillectomy');
    expect(mocked.addEntry).toHaveBeenCalledWith(
      config,
      patientId,
      expect.objectContaining({ name: 'Tonsillectomy', expectedVersion: 0 }),
    );
  });

  it('shows the name error and sends nothing for a blank name', async () => {
    mocked.getRecord.mockResolvedValue(record(true, seed));
    const r = await show();
    await press(r, 'Add entry');
    await press(r, 'Save entry');
    expect(tree(r)).toContain('Enter a name for the entry.');
    expect(mocked.addEntry).not.toHaveBeenCalled();
  });

  it('AC6: a patient sees every entry and no add or edit control', async () => {
    mocked.getRecord.mockResolvedValue(record(false, seed));
    const r = await show();
    const out = tree(r);
    for (const text of ['Medical history', 'Allergies', 'Conditions', 'Penicillin', 'Appendectomy', 'Asthma']) {
      expect(out).toContain(text);
    }
    expect(out).not.toContain('Add entry');
    expect(out).not.toContain('Edit');
    expect(out).toContain('Your care team keeps these entries up to date');
  });

  it('shows the conflict when the record changed', async () => {
    mocked.getRecord.mockResolvedValue(record(true, seed));
    mocked.addEntry.mockRejectedValue(
      new api.ApiError(409, { code: 'STALE_RECORD', lastUpdatedByName: 'Dr Samuel Brandt', lastUpdatedAt: null }),
    );
    const r = await show();
    await press(r, 'Add entry');
    await ReactTestRenderer.act(async () => {
      r.root.findByProps({ accessibilityLabel: 'Name' }).props.onChangeText('Latex');
    });
    await press(r, 'Save entry');
    expect(tree(r)).toContain('Your change was not saved.');
    expect(tree(r)).toContain('Reload record');
  });

  it('shows the empty, error and no-access states', async () => {
    mocked.getRecord.mockResolvedValue(record(true, []));
    expect(tree(await show())).toContain('No history, allergies or conditions recorded');
    mocked.getRecord.mockRejectedValue(new api.ApiError(500, null));
    expect(tree(await show())).toContain("We couldn't load the clinical background.");
    mocked.getRecord.mockRejectedValue(new api.ApiError(403, null));
    expect(tree(await show())).toContain("You can't see this record.");
  });
});
