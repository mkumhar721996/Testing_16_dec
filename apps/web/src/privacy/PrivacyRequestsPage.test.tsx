import { fireEvent, render, screen } from '@testing-library/react';
import { PrivacyApi } from './api';
import { PrivacyRequestsPage } from './PrivacyRequestsPage';

const submitted = (type: 'copy' | 'erasure') => ({
  reference: 'REQ-1063',
  type,
  submittedAt: '2026-12-22T09:00:00.000Z',
  dueAt: '2027-01-21T09:00:00.000Z',
  status: 'open' as const,
});

function fakeApi(overrides: Partial<PrivacyApi> = {}): PrivacyApi {
  return {
    mine: vi.fn().mockResolvedValue([]),
    submit: vi.fn().mockImplementation(async (type) => submitted(type)),
    ...overrides,
  } as unknown as PrivacyApi;
}

describe('PrivacyRequestsPage', () => {
  it('shows "Request received." after a copy request (AC1, AC5)', async () => {
    const api = fakeApi();
    render(<PrivacyRequestsPage api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Request copy' }));
    fireEvent.change(screen.getByLabelText(/Note for the admin/), { target: { value: 'For clinic' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Request received.');
    expect(status).toHaveTextContent('REQ-1063');
    expect(status).toHaveTextContent('21 Jan 2027');
    expect(api.submit).toHaveBeenCalledWith('copy', 'For clinic');
  });

  it('confirms erasure in a dialog, then shows "Request received." (AC2, AC5)', async () => {
    const api = fakeApi();
    render(<PrivacyRequestsPage api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Request erasure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    const dialog = screen.getByRole('dialog', { name: 'Submit erasure request?' });
    expect(dialog).toHaveTextContent('Your clinical record is not deleted');
    expect(api.submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Submit erasure request' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Request received.');
    expect(api.submit).toHaveBeenCalledWith('erasure', undefined);
  });

  it('lists requests with their extension notice', async () => {
    const api = fakeApi({
      mine: vi.fn().mockResolvedValue([
        {
          ...submitted('copy'),
          id: 'a',
          status: 'extended',
          extendedOnce: true,
          dueAt: '2027-03-22T09:00:00.000Z',
          notices: [{ sentAt: '2026-12-22T09:00:00.000Z', kind: 'extended', newDueAt: '2027-03-22T09:00:00.000Z' }],
        },
      ]),
    });
    render(<PrivacyRequestsPage api={api} />);
    expect(await screen.findByRole('row', { name: /REQ-1063/ })).toHaveTextContent(/extended/i);
    expect(screen.getByText(/new answer date 22 Mar 2027/)).toBeInTheDocument();
  });

  it('shows an error with Retry when the list cannot load', async () => {
    const mine = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue([]);
    render(<PrivacyRequestsPage api={fakeApi({ mine })} />);
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load your requests.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: 'Request copy' })).toBeInTheDocument();
  });

  it('shows an error when the submission fails', async () => {
    const submit = vi.fn().mockRejectedValue(new Error('down'));
    render(<PrivacyRequestsPage api={fakeApi({ submit })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Request copy' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't submit your request.");
  });
});
