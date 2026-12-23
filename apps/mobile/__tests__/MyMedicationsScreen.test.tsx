import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import MyMedicationsScreen from '../src/screens/MyMedicationsScreen';

type Renderer = ReactTestRenderer.ReactTestRenderer;

const rx = {
  id: 'rx1',
  patientId: 'p1',
  medication: 'Atorvastatin',
  dose: '20 mg tablet',
  frequency: 'Once daily',
  instructions: null,
  prescriberId: 'd1',
  prescriberName: 'Dr. Tomas Weber',
  startedAt: '2026-12-23T09:00:00.000Z',
  status: 'active',
};

const reply = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body });

async function render(list: unknown[], attempt?: object): Promise<Renderer> {
  globalThis.fetch = jest.fn((_url: string, init?: { method?: string }) =>
    init?.method === 'POST' ? reply(403, {}) : reply(200, list),
  ) as unknown as typeof fetch;
  let r!: Renderer;
  await ReactTestRenderer.act(async () => {
    r = ReactTestRenderer.create(
      <MyMedicationsScreen patientId="p1" getAccessToken={async () => 'fake-token'} attempt={attempt as never} />,
    );
  });
  return r;
}

const text = (r: Renderer) => JSON.stringify(r.toJSON());

describe('MyMedicationsScreen', () => {
  it('lists the saved prescription without a View control (AC5)', async () => {
    const r = await render([rx]);
    expect(text(r)).toContain('Atorvastatin');
    expect(text(r)).toContain('1 medication');
    expect(text(r)).not.toContain('View prescription');
  });

  it('shows the empty state', async () => {
    const r = await render([]);
    expect(text(r)).toContain('No medications recorded.');
  });

  it('shows the refused state when the API answers 403 to a save attempt (AC6)', async () => {
    const r = await render([rx], { medication: 'X', dose: '1 mg', frequency: 'Once daily' });
    expect(text(r)).toContain('Prescription not recorded.');
    expect(text(r)).toContain('Only doctors can record prescriptions.');
  });
});
