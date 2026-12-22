import React from 'react';
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import RecordScreen from '../src/record/RecordScreen';

const base = {
  id: 'p1',
  mrn: 'PT-004172',
  version: 7,
  lastSavedAt: '2026-12-22T09:14:00.000Z',
  lastSavedBy: 'Dr. Lena Brandt',
  viewerRole: 'clinician',
  editableSections: ['profile', 'allergies', 'conditions', 'history'],
  sections: {
    profile: {
      firstName: 'Marta',
      lastName: 'Okafor',
      dateOfBirth: '1984-03-17',
      phone: '+1 415 555 0142',
      email: 'marta.okafor@example.com',
      address: '48 Alder Street, Oakland, CA',
    },
    allergies: [{ name: 'Penicillin', reaction: 'Hives', severity: 'severe' }],
    conditions: [{ name: 'Type 2 diabetes', since: '2019', status: 'active' }],
    history: [{ title: 'Appendectomy', when: '2008' }],
    documents: [{ name: 'HbA1c lab report', addedOn: '2026-11-30', addedBy: 'Dr. Lena Brandt' }],
    care: [{ text: 'Metformin 500 mg, twice daily', status: 'current' }],
  },
};
const patientView = { ...base, viewerRole: 'patient', editableSections: ['profile'] };

jest.setTimeout(30000);

let replies: { status: number; body: unknown }[];
let calls: { url: string; init?: RequestInit }[];

beforeEach(() => {
  replies = [];
  calls = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const r = replies.shift() ?? { status: 500, body: {} };
    return { ok: r.status < 400, status: r.status, json: async () => r.body };
  });
});

async function mount(): Promise<ReactTestRenderer.ReactTestRenderer> {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<RecordScreen patientId="p1" />);
  });
  return renderer;
}

const text = (r: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(r.toJSON());
const byId = (r: ReactTestRenderer.ReactTestRenderer, testID: string): ReactTestInstance =>
  r.root.findAll((n) => n.props.testID === testID && (n.props.onPress || n.props.onChangeText))[0];
const press = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  ReactTestRenderer.act(async () => byId(r, id).props.onPress());
const type = (r: ReactTestRenderer.ReactTestRenderer, id: string, value: string) =>
  ReactTestRenderer.act(async () => byId(r, id).props.onChangeText(value));

describe('RecordScreen', () => {
  it('shows every section and the footer line (AC3, AC11)', async () => {
    replies = [{ status: 200, body: base }];
    const r = await mount();
    for (const name of ['Profile', 'Allergies', 'Conditions', 'Medical history', 'Documents', 'Care and medications']) {
      expect(text(r)).toContain(`"${name}"`);
    }
    expect(text(r)).toContain('Everything on this record was entered in this product.');
    expect(text(r)).toContain('Severe');
  });

  it('shows staff the record and the Edit record control; flags show for staff (AC10, AC17)', async () => {
    replies = [{ status: 200, body: { ...base, reviewFlag: { possibleDuplicateOf: 'p0' } } }];
    const r = await mount();
    expect(text(r)).toContain('Edit record');
    expect(text(r)).toContain('Possible duplicate – review needed.');
  });

  it('shows no flag text for an unflagged record (AC20)', async () => {
    replies = [{ status: 200, body: base }];
    const r = await mount();
    expect(text(r)).not.toContain('Possible duplicate');
    expect(text(r)).toContain('Only one record exists for this patient.');
  });

  it('shows a patient their own record (AC9)', async () => {
    replies = [{ status: 200, body: patientView }];
    const r = await mount();
    expect(text(r)).toContain('Your record');
    expect(text(r)).toContain('Edit contact details');
  });

  it('shows the denied state with no record content on 403 (AC6)', async () => {
    replies = [{ status: 403, body: {} }];
    const r = await mount();
    expect(text(r)).toContain("You don't have access to this record");
    expect(text(r)).not.toContain('"Allergies"');
  });

  it('shows loading, then an error whose Try again refetches', async () => {
    replies = [
      { status: 500, body: {} },
      { status: 200, body: base },
    ];
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<RecordScreen patientId="p1" />);
    });
    expect(text(renderer)).toContain("The record didn't load.");
    await press(renderer, 'retry-button');
    expect(text(renderer)).toContain('Marta Okafor');
  });

  it('lets a patient save a phone change and shows it (AC13)', async () => {
    const saved = {
      ...patientView,
      version: 8,
      sections: { ...patientView.sections, profile: { ...patientView.sections.profile, phone: '+1 415 555 0199' } },
    };
    replies = [
      { status: 200, body: patientView },
      { status: 200, body: saved },
    ];
    const r = await mount();
    await press(r, 'edit-button');
    expect(text(r)).not.toContain('Allergies (clinicians only)');
    await type(r, 'phone-input', '+1 415 555 0199');
    await press(r, 'save-button');
    expect(text(r)).toContain('Changes saved. Record is now version 8 and shows your update.');
    expect(text(r)).toContain('+1 415 555 0199');
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ version: 7, changes: { phone: '+1 415 555 0199' } });
  });

  it('lets staff edit allergies and shows the change (AC15)', async () => {
    const saved = {
      ...base,
      version: 8,
      sections: { ...base.sections, allergies: [{ name: 'Latex', reaction: 'Rash', severity: 'moderate' }] },
    };
    replies = [
      { status: 200, body: base },
      { status: 200, body: saved },
    ];
    const r = await mount();
    await press(r, 'edit-button');
    await type(r, 'allergies-input', 'Latex – Rash (moderate)');
    await press(r, 'save-button');
    expect(text(r)).toContain('Latex – Rash');
    expect(text(r)).toContain('Moderate');
  });

  it('shows a conflict on 409 and reloads on Reload record (AC19)', async () => {
    const latest = {
      ...base,
      version: 8,
      sections: { ...base.sections, profile: { ...base.sections.profile, phone: 'theirs' } },
    };
    replies = [
      { status: 200, body: base },
      { status: 409, body: { code: 'RECORD_VERSION_CONFLICT' } },
      { status: 200, body: latest },
    ];
    const r = await mount();
    await press(r, 'edit-button');
    await type(r, 'phone-input', '1');
    await press(r, 'save-button');
    expect(text(r)).toContain('Your changes were not saved.');
    await press(r, 'reload-button');
    expect(text(r)).toContain('theirs');
    expect(text(r)).not.toContain('Your changes were not saved.');
    expect(text(r)).toContain('Record version 8');
  });
});
