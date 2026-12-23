import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AvailabilityScreen from '../src/availability/AvailabilityScreen';
import { ApiError, AvailabilityClient, Session } from '../src/availability/availabilityClient';

const clinician: Session = {
  userId: 'c1',
  name: 'Dr Priya Raman',
  role: 'clinician',
  apiUrl: 'http://api.test',
  getAccessToken: async () => 'token',
};

const mondayHours = { weeklyHours: [{ weekday: 1, startTime: '09:00', endTime: '17:00' }], exceptions: [] };

function fakeClient(overrides: Partial<AvailabilityClient> = {}): AvailabilityClient {
  return {
    listClinicians: jest.fn(async () => []),
    getAvailability: jest.fn(async () => mondayHours),
    saveWeeklyHours: jest.fn(async (_id, days) => ({
      availability: { weeklyHours: days, exceptions: [] },
      affectedAppointments: [],
    })),
    addException: jest.fn(async (_id, input) => ({
      availability: { weeklyHours: mondayHours.weeklyHours, exceptions: [{ id: 'e1', ...input }] },
      affectedAppointments: [],
    })),
    removeException: jest.fn(async () => ({ availability: mondayHours, affectedAppointments: [] })),
    getSlots: jest.fn(async () => ['09:00', '09:30']),
    ...overrides,
  };
}

async function render(client: AvailabilityClient, session: Session = clinician) {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<AvailabilityScreen session={session} client={client} />);
  });
  return renderer;
}

const text = (r: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(r.toJSON());

const find = (r: ReactTestRenderer.ReactTestRenderer, label: string, handler: string) =>
  r.root.find(
    (n) => n.props.accessibilityLabel === label && typeof n.props[handler] === 'function' && typeof n.type !== 'string',
  );

const press = (r: ReactTestRenderer.ReactTestRenderer, label: string) =>
  ReactTestRenderer.act(async () => {
    find(r, label, 'onPress').props.onPress();
  });

const type = (r: ReactTestRenderer.ReactTestRenderer, label: string, value: string) =>
  ReactTestRenderer.act(async () => {
    find(r, label, 'onChangeText').props.onChangeText(value);
  });

describe('AvailabilityScreen', () => {
  it('lets a clinician set weekly hours and add exceptions (AC10)', async () => {
    const r = await render(fakeClient());
    expect(text(r)).toContain('Weekly working hours');
    expect(text(r)).toContain('Add exception');
    expect(text(r)).toContain('Save weekly hours');
  });

  it('saves the weekly hours with the day turned on', async () => {
    const client = fakeClient();
    const r = await render(client);
    await ReactTestRenderer.act(async () => {
      find(r, 'Wednesday working', 'onValueChange').props.onValueChange(true);
    });
    await press(r, 'Save weekly hours');
    expect(client.saveWeeklyHours).toHaveBeenCalledWith('c1', [
      { weekday: 1, startTime: '09:00', endTime: '17:00' },
      { weekday: 3, startTime: '09:00', endTime: '17:00' },
    ]);
    expect(text(r)).toContain('Weekly hours saved');
  });

  it('adds an exception and lists it', async () => {
    const client = fakeClient();
    const r = await render(client);
    await press(r, 'Add exception');
    await type(r, 'First day', '2026-12-28');
    await type(r, 'Note', 'Winter break');
    await press(r, 'Save exception');
    expect(client.addException).toHaveBeenCalledWith('c1', {
      type: 'leave',
      startDate: '2026-12-28',
      endDate: '2026-12-28',
      note: 'Winter break',
    });
    expect(text(r)).toContain('Winter break');
  });

  it('shows the affected appointments, which stay booked (AC7)', async () => {
    const client = fakeClient({
      addException: jest.fn(async (_id, input) => ({
        availability: { weeklyHours: mondayHours.weeklyHours, exceptions: [{ id: 'e1', ...input }] },
        affectedAppointments: [
          { id: 'a1', patientName: 'Amara Okafor', date: '2026-12-29', startTime: '10:00', status: 'Booked' as const },
        ],
      })),
    });
    const r = await render(client);
    await press(r, 'Add exception');
    await type(r, 'First day', '2026-12-28');
    await press(r, 'Save exception');
    expect(text(r)).toContain('Leave saved. 1 booked appointment falls inside it and stays booked.');
    expect(text(r)).toContain('Amara Okafor');
    expect(text(r)).toContain('Tue 29 Dec 2026, 10:00');
  });

  it('shows the refusal for another clinician (AC4)', async () => {
    const client = fakeClient({
      getAvailability: jest.fn(async () => {
        throw new ApiError(403, 'Forbidden');
      }),
    });
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <AvailabilityScreen session={clinician} client={client} clinician={{ id: 'c2', name: 'Dr Samuel Adeyemi' }} />,
      );
    });
    expect(text(renderer)).toContain("You can't change Dr Samuel Adeyemi's availability");
  });
});
