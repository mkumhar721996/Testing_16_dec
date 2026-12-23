import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import CareRecordMedicationsScreen from '../src/screens/CareRecordMedicationsScreen';

type Renderer = ReactTestRenderer.ReactTestRenderer;

const warfarin = {
  id: 'rx0',
  patientId: 'p1',
  medication: 'Warfarin',
  dose: '5 mg tablet',
  frequency: 'Once daily',
  instructions: null,
  prescriberId: 'd0',
  prescriberName: 'Dr. Priya Nair',
  startedAt: '2026-03-11T09:00:00.000Z',
  status: 'active',
};
const saved = { ...warfarin, id: 'rx1', medication: 'Atorvastatin', startedAt: '2026-12-23T09:00:00.000Z' };
const hit = { kind: 'medication', with: 'Warfarin', message: 'Interacts with your existing medication Warfarin: bleeding.' };

const reply = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body });

const text = (r: Renderer) => JSON.stringify(r.toJSON());
const button = (r: Renderer, label: string) =>
  r.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
const input = (r: Renderer, testID: string) =>
  r.root.findAll((n) => n.props.testID === testID && typeof n.props.onChangeText === 'function')[0];
const flush = () => ReactTestRenderer.act(async () => {});

async function render(post: jest.Mock): Promise<Renderer> {
  globalThis.fetch = jest.fn((_url: string, init?: { method?: string }) =>
    init?.method === 'POST' ? post() : reply(200, [warfarin]),
  ) as unknown as typeof fetch;
  let r!: Renderer;
  await ReactTestRenderer.act(async () => {
    r = ReactTestRenderer.create(
      <CareRecordMedicationsScreen patientId="p1" getAccessToken={async () => 'fake-token'} />,
    );
  });
  return r;
}

async function fillAndSave(r: Renderer, medication: string) {
  await ReactTestRenderer.act(async () => button(r, 'New prescription').props.onPress());
  await ReactTestRenderer.act(async () => {
    input(r, 'medication-input').props.onChangeText(medication);
    input(r, 'dose-input').props.onChangeText('20 mg tablet');
  });
  await ReactTestRenderer.act(async () => button(r, 'Save prescription').props.onPress());
  await flush();
}

// The first render lazily loads React Native's Modal/TextInput; on a cold transform cache that alone
// exceeds the 5 s default, and the timed-out test then leaks its fetch mock into the next one.
jest.setTimeout(30000);

describe('CareRecordMedicationsScreen', () => {
  it('doctor saves a prescription (AC7)', async () => {
    const r = await render(jest.fn(() => reply(201, saved)));
    expect(text(r)).toContain('Warfarin');
    await fillAndSave(r, 'Atorvastatin');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/patients/p1/prescriptions'),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(text(r)).toContain('Atorvastatin');
    expect(text(r)).toContain('Prescription saved to the care record.');
    expect(text(r)).not.toContain('Interaction found');
  });

  it('shows the interaction result, then saves once acknowledged (AC2, AC3, AC9)', async () => {
    const post = jest
      .fn()
      .mockImplementationOnce(() => reply(409, { code: 'interaction_found', interactions: [hit] }))
      .mockImplementationOnce(() => reply(201, saved));
    const r = await render(post);
    await fillAndSave(r, 'Ibuprofen');
    expect(text(r)).toContain('Interaction found for Ibuprofen');
    expect(text(r)).toContain('The prescription is not saved yet');
    expect(text(r)).not.toContain('Prescription saved to the care record.');
    await ReactTestRenderer.act(async () => button(r, 'Save prescription').props.onPress());
    await flush();
    const last = (globalThis.fetch as jest.Mock).mock.calls.at(-1);
    expect(last[1].body).toContain('"acknowledgedInteractions":true');
    expect(text(r)).toContain('Prescription saved to the care record.');
  });

  it('Change prescription clears the interaction result', async () => {
    const r = await render(jest.fn(() => reply(409, { code: 'interaction_found', interactions: [hit] })));
    await fillAndSave(r, 'Ibuprofen');
    await ReactTestRenderer.act(async () => button(r, 'Change prescription').props.onPress());
    expect(text(r)).not.toContain('Interaction found');
  });

  it('is record only in the detail view (AC8)', async () => {
    const r = await render(jest.fn());
    await ReactTestRenderer.act(async () => button(r, 'View prescription for Warfarin').props.onPress());
    expect(text(r)).toContain('not sent to a pharmacy');
    expect(text(r)).toContain('Dr. Priya Nair');
    expect(text(r)).not.toMatch(/refill|renew|discontinue|cancel prescription|send to pharmacy/i);
  });
});
