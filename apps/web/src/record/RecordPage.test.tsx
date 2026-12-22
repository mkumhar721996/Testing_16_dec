import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApi, type HealthRecord } from './api';
import { RecordPage } from './RecordPage';

const base: HealthRecord = {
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

const patientView: HealthRecord = { ...base, viewerRole: 'patient', editableSections: ['profile'] };
const flagged: HealthRecord = { ...base, reviewFlag: { possibleDuplicateOf: 'p0' } };

type Reply = { status: number; body: unknown };
let replies: Reply[];
let calls: { url: string; init?: RequestInit }[];

beforeEach(() => {
  calls = [];
  replies = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      const reply = replies.shift() ?? { status: 500, body: {} };
      return new Response(JSON.stringify(reply.body), {
        status: reply.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  configureApi({ getAccessToken: () => null });
});

describe('RecordPage', () => {
  it('shows every section in one view with the footer line (AC3, AC11)', async () => {
    replies = [{ status: 200, body: base }];
    render(<RecordPage patientId="p1" />);
    expect(await screen.findByRole('heading', { name: 'Marta Okafor' })).toBeInTheDocument();
    for (const name of ['Profile', 'Allergies', 'Conditions', 'Medical history', 'Documents', 'Care and medications']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(screen.getByText('Everything on this record was entered in this product.')).toBeInTheDocument();
    expect(screen.getByText(/PT-004172 · Born 17 Mar 1984 · Record version 7 · Last saved/)).toBeInTheDocument();
    expect(screen.getByText('Severe')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('shows staff the record, the edit button and no flag text when unflagged (AC8, AC20)', async () => {
    replies = [{ status: 200, body: base }];
    render(<RecordPage patientId="p1" />);
    expect(await screen.findByRole('button', { name: 'Edit record' })).toBeInTheDocument();
    expect(screen.queryByText(/Possible duplicate/)).not.toBeInTheDocument();
    expect(screen.getByText(/Only one record exists for this patient\./)).toBeInTheDocument();
  });

  it('shows the review flag to staff when flagged (AC17)', async () => {
    replies = [{ status: 200, body: flagged }];
    render(<RecordPage patientId="p1" />);
    expect(await screen.findByText(/Possible duplicate – review needed\./)).toBeInTheDocument();
  });

  it('shows a patient their own record with the badge and notice (AC7)', async () => {
    replies = [{ status: 200, body: patientView }];
    render(<RecordPage patientId="p1" />);
    expect(await screen.findByText('Your record')).toBeInTheDocument();
    expect(screen.getByText(/You are viewing your own record/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit contact details' })).toBeInTheDocument();
    expect(screen.queryByText(/Possible duplicate/)).not.toBeInTheDocument();
  });

  it('shows the denied state with no record content on 403 (AC6)', async () => {
    replies = [{ status: 403, body: { statusCode: 403, message: 'Forbidden' } }];
    render(<RecordPage patientId="p1" />);
    expect(await screen.findByRole('heading', { name: "You don't have access to this record" })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Allergies' })).not.toBeInTheDocument();
  });

  it('shows a loading skeleton, then an error with a working Try again', async () => {
    replies = [
      { status: 500, body: {} },
      { status: 200, body: base },
    ];
    const { container } = render(<RecordPage patientId="p1" />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(await screen.findByText("The record didn't load.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Marta Okafor' })).toBeInTheDocument();
  });

  it('lets a patient save contact details and shows the change (AC12)', async () => {
    const saved = {
      ...patientView,
      version: 8,
      sections: { ...patientView.sections, profile: { ...patientView.sections.profile, phone: '+1 415 555 0199' } },
    };
    replies = [
      { status: 200, body: patientView },
      { status: 200, body: saved },
    ];
    const user = userEvent.setup();
    render(<RecordPage patientId="p1" />);
    await user.click(await screen.findByRole('button', { name: 'Edit contact details' }));
    expect(screen.queryByRole('textbox', { name: /Allergies/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Editing version 7\./)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Phone'));
    await user.type(screen.getByLabelText('Phone'), '+1 415 555 0199');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/Changes saved\. Record is now version 8/)).toBeInTheDocument();
    expect(screen.getByText('+1 415 555 0199')).toBeInTheDocument();
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ version: 7, changes: { phone: '+1 415 555 0199' } });
    expect(calls[1].init?.method).toBe('PATCH');
  });

  it('lets staff edit allergies and shows them in the Allergies card (AC14)', async () => {
    const saved = {
      ...base,
      version: 8,
      sections: { ...base.sections, allergies: [{ name: 'Latex', reaction: 'Rash', severity: 'moderate' as const }] },
    };
    replies = [
      { status: 200, body: base },
      { status: 200, body: saved },
    ];
    const user = userEvent.setup();
    render(<RecordPage patientId="p1" />);
    await user.click(await screen.findByRole('button', { name: 'Edit record' }));
    const box = screen.getByLabelText('Allergies (clinicians only)');
    expect(box).toHaveValue('Penicillin – Hives (severe)');
    await user.clear(box);
    await user.type(box, 'Latex – Rash (moderate)');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText(/Changes saved\. Record is now version 8/);
    const card = screen.getByRole('heading', { name: 'Allergies' }).closest('section')!;
    expect(within(card).getByText('Latex – Rash')).toBeInTheDocument();
    expect(JSON.parse(String(calls[1].init?.body)).changes.allergies).toEqual([
      { name: 'Latex', reaction: 'Rash', severity: 'moderate' },
    ]);
  });

  it('shows a conflict on 409 and reloads the latest record (AC19)', async () => {
    const latest = { ...base, version: 8, sections: { ...base.sections, profile: { ...base.sections.profile, phone: 'theirs' } } };
    replies = [
      { status: 200, body: base },
      { status: 409, body: { code: 'RECORD_VERSION_CONFLICT', message: 'Reload the record' } },
      { status: 200, body: latest },
    ];
    const user = userEvent.setup();
    render(<RecordPage patientId="p1" />);
    await user.click(await screen.findByRole('button', { name: 'Edit record' }));
    await user.type(screen.getByLabelText('Phone'), '1');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Your changes were not saved.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reload record' }));
    expect(await screen.findByText('theirs')).toBeInTheDocument();
    expect(screen.queryByText('Your changes were not saved.')).not.toBeInTheDocument();
    expect(screen.getByText(/Record version 8/)).toBeInTheDocument();
  });

  it('sends the bearer token from the injected provider', async () => {
    configureApi({ getAccessToken: () => 'fake-token' });
    replies = [{ status: 200, body: base }];
    render(<RecordPage patientId="p1" />);
    await screen.findByRole('heading', { name: 'Marta Okafor' });
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe('Bearer fake-token');
  });

  it('keeps the drawer open with an error when a save fails, and sends nothing when unchanged', async () => {
    replies = [
      { status: 200, body: base },
      { status: 500, body: {} },
    ];
    const user = userEvent.setup();
    render(<RecordPage patientId="p1" />);
    await user.click(await screen.findByRole('button', { name: 'Edit record' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(calls).toHaveLength(1);
    await user.click(await screen.findByRole('button', { name: 'Edit record' }));
    await user.type(screen.getByLabelText('Phone'), '1');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/weren't saved/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('rejects an allergy line that does not follow the format', async () => {
    replies = [{ status: 200, body: base }];
    const user = userEvent.setup();
    render(<RecordPage patientId="p1" />);
    await user.click(await screen.findByRole('button', { name: 'Edit record' }));
    await user.type(screen.getByLabelText('Allergies (clinicians only)'), '\nPollen');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/Check: Pollen/)).toBeInTheDocument();
    expect(calls).toHaveLength(1);
  });
});
