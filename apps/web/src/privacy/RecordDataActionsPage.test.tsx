import { fireEvent, render, screen } from '@testing-library/react';
import { ApiError, PrivacyApi } from './api';
import { RecordDataActionsPage } from './RecordDataActionsPage';

const refusing = () =>
  ({
    exportRecord: vi.fn().mockRejectedValue(new ApiError(403)),
    deleteRecord: vi.fn().mockRejectedValue(new ApiError(403)),
  }) as unknown as PrivacyApi;

describe('RecordDataActionsPage', () => {
  it('shows "Export refused." and focuses the alert on 403 (AC3)', async () => {
    const api = refusing();
    render(<RecordDataActionsPage api={api} patientId="p1" patientName="Marcus Delaney" />);
    expect(screen.getByRole('heading', { name: 'Marcus Delaney: record data' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Export record' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Export refused.');
    expect(alert).toHaveTextContent('Only an admin can export');
    expect(api.exportRecord).toHaveBeenCalledWith('p1');
    expect(alert).toHaveFocus();
  });

  it('shows "Deletion refused." and says the record is unchanged on 403 (AC4)', async () => {
    const api = refusing();
    render(<RecordDataActionsPage api={api} patientId="p1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete record' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Deletion refused.');
    expect(alert).toHaveTextContent('The record is unchanged.');
    expect(api.deleteRecord).toHaveBeenCalledWith('p1');
  });

  it('reports other failures without claiming a refusal', async () => {
    const api = {
      exportRecord: vi.fn().mockRejectedValue(new Error('down')),
    } as unknown as PrivacyApi;
    render(<RecordDataActionsPage api={api} patientId="p1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Export record' }));
    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('refused');
    expect(alert).toHaveTextContent("We couldn't export the record.");
  });
});
