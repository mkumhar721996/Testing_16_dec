import { fireEvent, render, screen, within } from '@testing-library/react';
import { ApiError, PrivacyApi, QueueRow } from './api';
import { RequestQueuePage } from './RequestQueuePage';

const row = (over: Partial<QueueRow>): QueueRow => ({
  id: 'id-1',
  reference: 'REQ-1058',
  patientName: 'Marcus Delaney',
  type: 'copy',
  submittedAt: '2026-12-18T09:00:00.000Z',
  dueAt: '2027-01-17T09:00:00.000Z',
  status: 'open',
  extendedOnce: false,
  overdue: false,
  notices: [],
  ...over,
});

const rows = [
  row({}),
  row({
    id: 'id-2',
    reference: 'REQ-1042',
    patientName: 'Priya Nair',
    type: 'erasure',
    submittedAt: '2026-11-20T09:00:00.000Z',
    dueAt: '2026-12-20T09:00:00.000Z',
    overdue: true,
  }),
  row({
    id: 'id-3',
    reference: 'REQ-1047',
    patientName: 'Tomás Herrera',
    status: 'extended',
    extendedOnce: true,
    dueAt: '2027-02-08T09:00:00.000Z',
  }),
];

const copyResult = {
  reference: 'REQ-1058',
  type: 'copy' as const,
  patientName: 'Marcus Delaney',
  counts: { medicalHistory: 3, allergies: 3, conditions: 3, documents: 4 },
  files: [
    { kind: 'pdf' as const, name: 'delaney-marcus-record.pdf' },
    { kind: 'json' as const, name: 'delaney-marcus-record.json' },
  ],
};

function fakeApi(overrides: Partial<PrivacyApi> = {}): PrivacyApi {
  return { queue: vi.fn().mockResolvedValue(rows), ...overrides } as unknown as PrivacyApi;
}

describe('RequestQueuePage', () => {
  it('lists the requests with status and filter counts (AC6)', async () => {
    render(<RequestQueuePage api={fakeApi()} />);
    const marcus = await screen.findByRole('row', { name: /Marcus Delaney/ });
    expect(marcus).toHaveTextContent('REQ-1058');
    expect(screen.getByRole('row', { name: /Priya Nair/ })).toHaveTextContent('Overdue');
    expect(screen.getByRole('row', { name: /Tomás Herrera/ })).toHaveTextContent('Extended once');
    expect(screen.getByRole('button', { name: 'All (3)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overdue (1)' })).toBeInTheDocument();
  });

  it('filters by type', async () => {
    render(<RequestQueuePage api={fakeApi()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Erasure (1)' }));
    expect(screen.queryByRole('row', { name: /Marcus Delaney/ })).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Priya Nair/ })).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    render(<RequestQueuePage api={fakeApi({ queue: vi.fn().mockResolvedValue([]) })} />);
    expect(await screen.findByText('No open requests')).toBeInTheDocument();
  });

  it('shows an error with Retry', async () => {
    const queue = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(rows);
    render(<RequestQueuePage api={fakeApi({ queue })} />);
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the queue.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('row', { name: /Marcus Delaney/ })).toBeInTheDocument();
  });

  it('fulfils a copy request and lists the content and both files (AC7, AC8, AC9)', async () => {
    const fulfil = vi.fn().mockResolvedValue(copyResult);
    render(<RequestQueuePage api={fakeApi({ fulfil })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Fulfil copy request REQ-1058' }));
    expect(await screen.findByText('Copy ready for Marcus Delaney (REQ-1058)')).toBeInTheDocument();
    expect(fulfil).toHaveBeenCalledWith('id-1');
    expect(screen.getByText('Documents (4 files)')).toBeInTheDocument();
    expect(screen.getByText('Medical history (3 entries)')).toBeInTheDocument();
    expect(screen.getByText('delaney-marcus-record.pdf')).toBeInTheDocument();
    expect(screen.getByText('Machine-readable')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Download/ })).toHaveLength(2);
  });

  it('downloads a file from the copy panel', async () => {
    const download = vi.fn().mockResolvedValue(undefined);
    const fulfil = vi.fn().mockResolvedValue(copyResult);
    render(<RequestQueuePage api={fakeApi({ fulfil, download })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Fulfil copy request REQ-1058' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Download delaney-marcus-record.pdf' }));
    expect(download).toHaveBeenCalledWith('id-1', 'pdf', 'delaney-marcus-record.pdf');
  });

  it('fulfils an erasure request: personal data removed, clinical record kept (AC10, AC11)', async () => {
    const fulfil = vi.fn().mockResolvedValue({
      ...copyResult,
      reference: 'REQ-1042',
      type: 'erasure',
      patientName: 'Priya Nair',
      counts: { medicalHistory: 2, allergies: 1, conditions: 2, documents: 3 },
      files: [],
    });
    render(<RequestQueuePage api={fakeApi({ fulfil })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Fulfil erasure request REQ-1042' }));
    expect(await screen.findByText('Erasure complete for Priya Nair (REQ-1042)')).toBeInTheDocument();
    expect(screen.getByText('Personal data removed.')).toBeInTheDocument();
    expect(screen.getByText('Clinical record kept.')).toBeInTheDocument();
  });

  it('extends after confirmation and says the patient was notified (AC12)', async () => {
    const extend = vi.fn().mockResolvedValue(rows[1]);
    render(<RequestQueuePage api={fakeApi({ extend })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Extend REQ-1042' }));
    const dialog = screen.getByRole('dialog', { name: 'Extend REQ-1042 by 60 days?' });
    expect(dialog).toHaveTextContent('The new due date is 18 Feb 2027');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Extend and notify patient' }));
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Request extended.');
    expect(status).toHaveTextContent('Priya Nair was notified');
    expect(extend).toHaveBeenCalledWith('id-2');
  });

  it('shows "Extension refused." on a second extension (AC13)', async () => {
    const extend = vi
      .fn()
      .mockRejectedValue(new ApiError(409, { code: 'ALREADY_EXTENDED', dueAt: '2027-02-08T09:00:00.000Z' }));
    render(<RequestQueuePage api={fakeApi({ extend })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Extend REQ-1047' }));
    fireEvent.click(screen.getByRole('button', { name: 'Extend and notify patient' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Extension refused.');
    expect(alert).toHaveTextContent('8 Feb 2027');
  });
});
