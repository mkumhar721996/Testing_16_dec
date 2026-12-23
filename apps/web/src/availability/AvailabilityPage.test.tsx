import { fireEvent, render, screen, within } from '@testing-library/react';
import { AvailabilityPage } from './AvailabilityPage';
import { ApiError, Availability, AvailabilityClient, Session } from './availabilityClient';

const userEvent = {
  click: async (el: Element) => {
    fireEvent.click(el);
  },
  type: async (el: Element, value: string) => {
    fireEvent.change(el, { target: { value } });
  },
  selectOptions: async (el: Element, value: string) => {
    fireEvent.change(el, { target: { value } });
  },
};

const hours = (endTime = '17:00'): Availability => ({
  weeklyHours: [{ weekday: 1, startTime: '09:00', endTime }],
  exceptions: [],
});

const clinician: Session = {
  userId: 'c1',
  name: 'Dr Priya Raman',
  role: 'clinician',
  getAccessToken: async () => 'token',
};
const admin: Session = { ...clinician, userId: 'admin-1', name: 'Admin', role: 'admin' };

function fakeClient(overrides: Partial<AvailabilityClient> = {}): AvailabilityClient {
  return {
    listClinicians: vi.fn(async () => [
      { id: 'c1', name: 'Dr Priya Raman' },
      { id: 'c2', name: 'Dr Samuel Adeyemi' },
    ]),
    getAvailability: vi.fn(async () => hours()),
    saveWeeklyHours: vi.fn(async (_id, days) => ({
      availability: { weeklyHours: days, exceptions: [] },
      affectedAppointments: [],
    })),
    addException: vi.fn(async (_id, input) => ({
      availability: { weeklyHours: hours().weeklyHours, exceptions: [{ id: 'e1', ...input }] },
      affectedAppointments: [],
    })),
    removeException: vi.fn(async () => ({ availability: hours(), affectedAppointments: [] })),
    getSlots: vi.fn(async () => ['09:00', '09:30']),
    ...overrides,
  };
}

describe('AvailabilityPage', () => {
  it('lets a clinician set weekly hours and add exceptions (AC9)', async () => {
    render(<AvailabilityPage session={clinician} client={fakeClient()} />);
    expect(await screen.findByRole('group', { name: 'Weekly working hours' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add exception' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save weekly hours' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Clinician')).not.toBeInTheDocument();
  });

  it('shows a loading state, an empty state and an error state with retry', async () => {
    let fail = true;
    const client = fakeClient({
      getAvailability: vi.fn(async () => {
        if (fail) throw new Error('offline');
        return { weeklyHours: [], exceptions: [] };
      }),
    });
    const { container } = render(<AvailabilityPage session={clinician} client={client} />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(await screen.findByText("Availability didn't load")).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No working hours set')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Set weekly hours' }));
    expect(screen.getByRole('group', { name: 'Weekly working hours' })).toBeInTheDocument();
  });

  it('shows the saved weekly hours (AC1)', async () => {
    const client = fakeClient();
    render(<AvailabilityPage session={clinician} client={client} />);
    await screen.findByRole('group', { name: 'Weekly working hours' });
    await userEvent.click(screen.getByLabelText('Wednesday working'));
    await userEvent.click(screen.getByRole('button', { name: 'Save weekly hours' }));
    expect(client.saveWeeklyHours).toHaveBeenCalledWith('c1', [
      { weekday: 1, startTime: '09:00', endTime: '17:00' },
      { weekday: 3, startTime: '09:00', endTime: '17:00' },
    ]);
    expect(await screen.findByText('Weekly hours saved')).toBeInTheDocument();
    expect(screen.getByLabelText('Wednesday working')).toBeChecked();
    expect(screen.getByLabelText('Wednesday from')).toHaveValue('09:00');
  });

  it('lists an added exception (AC2)', async () => {
    const client = fakeClient();
    render(<AvailabilityPage session={clinician} client={client} />);
    await screen.findByRole('group', { name: 'Weekly working hours' });
    await userEvent.click(screen.getByRole('button', { name: 'Add exception' }));
    const drawer = screen.getByRole('dialog', { name: 'Add exception' });
    await userEvent.type(within(drawer).getByLabelText('First day'), '2026-12-28');
    await userEvent.type(within(drawer).getByLabelText('Last day'), '2027-01-01');
    await userEvent.type(within(drawer).getByLabelText('Note'), 'Winter break');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add exception' }));
    expect(client.addException).toHaveBeenCalledWith('c1', {
      type: 'leave',
      startDate: '2026-12-28',
      endDate: '2027-01-01',
      note: 'Winter break',
    });
    expect(await screen.findByText('Winter break')).toBeInTheDocument();
  });

  it('removes an exception after confirming', async () => {
    const client = fakeClient({
      getAvailability: vi.fn(async () => ({
        ...hours(),
        exceptions: [{ id: 'e1', type: 'leave' as const, startDate: '2026-12-28', endDate: '2027-01-01', note: 'Winter break' }],
      })),
    });
    render(<AvailabilityPage session={clinician} client={client} />);
    await userEvent.click(await screen.findByRole('button', { name: /Remove leave/ }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove exception' }));
    expect(client.removeException).toHaveBeenCalledWith('c1', 'e1');
    expect(await screen.findByText('Exception removed')).toBeInTheDocument();
  });

  it('lets an admin pick a clinician and edit theirs (AC3)', async () => {
    const client = fakeClient();
    render(<AvailabilityPage session={admin} client={client} />);
    const picker = await screen.findByLabelText('Clinician');
    expect(screen.getByText('Admin edit')).toBeInTheDocument();
    await userEvent.selectOptions(picker, 'c2');
    await screen.findByRole('group', { name: 'Weekly working hours' });
    expect(client.getAvailability).toHaveBeenLastCalledWith('c2');
    await userEvent.click(screen.getByRole('button', { name: 'Save weekly hours' }));
    expect(client.saveWeeklyHours).toHaveBeenCalledWith('c2', expect.any(Array));
    expect(screen.getByText('Admin edit')).toBeInTheDocument();
  });

  it("refuses changes to another clinician's availability (AC4)", async () => {
    const client = fakeClient({
      getAvailability: vi.fn(async () => {
        throw new ApiError(403, 'Forbidden');
      }),
    });
    render(
      <AvailabilityPage session={clinician} client={client} clinician={{ id: 'c2', name: 'Dr Samuel Adeyemi' }} />,
    );
    expect(await screen.findByText("You can't change Dr Samuel Adeyemi's availability")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save weekly hours' })).toBeDisabled();
  });

  it('shows affected appointments after an exception is saved and keeps them booked (AC7)', async () => {
    const client = fakeClient({
      addException: vi.fn(async (_id, input) => ({
        availability: { weeklyHours: hours().weeklyHours, exceptions: [{ id: 'e1', ...input }] },
        affectedAppointments: [
          { id: 'a1', patientName: 'Amara Okafor', date: '2026-12-29', startTime: '10:00', status: 'Booked' as const },
        ],
      })),
    });
    render(<AvailabilityPage session={clinician} client={client} />);
    await screen.findByRole('group', { name: 'Weekly working hours' });
    await userEvent.click(screen.getByRole('button', { name: 'Add exception' }));
    const drawer = screen.getByRole('dialog', { name: 'Add exception' });
    await userEvent.type(within(drawer).getByLabelText('First day'), '2026-12-28');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add exception' }));
    expect(
      await screen.findByText('Leave saved. 1 booked appointment falls inside it and stays booked.'),
    ).toBeInTheDocument();
    const row = screen.getByRole('row', { name: /Amara Okafor/ });
    expect(within(row).getByText('Tue 29 Dec 2026, 10:00')).toBeInTheDocument();
    expect(within(row).getByText('Booked')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Done, keep appointments booked' }));
    expect(screen.queryByText('Amara Okafor')).not.toBeInTheDocument();
  });

  it('shows what patients see from the open slots', async () => {
    render(<AvailabilityPage session={clinician} client={fakeClient()} />);
    expect(await screen.findByRole('heading', { name: 'What patients see' })).toBeInTheDocument();
    expect((await screen.findAllByText('09:30')).length).toBeGreaterThan(0);
  });
});
