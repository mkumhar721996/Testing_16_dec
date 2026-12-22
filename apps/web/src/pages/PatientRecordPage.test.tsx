import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RecordChangedError, RefusedError } from '../api/errors';
import { fakeApi, marcus } from '../test/fakeApi';
import { PatientRecordPage } from './PatientRecordPage';

async function openDrawerAndChange(label: string, value: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Edit details' }));
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
}

describe('PatientRecordPage', () => {
  it('clinician edit shows saved demographic', async () => {
    const update = vi.fn().mockResolvedValue({ ...marcus, sex: 'Female', version: 2 });
    render(<PatientRecordPage id="p-2" api={fakeApi({ update })} />);
    await openDrawerAndChange('Sex', 'Female');
    // The drawer's own "Female" option goes away when it closes after the save.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull());
    expect(screen.getByText('Female')).toBeInTheDocument();
    expect(update).toHaveBeenCalledWith('p-2', 1, { sex: 'Female' });
  });

  it('clinician edit shows saved contact detail', async () => {
    const update = vi.fn().mockResolvedValue({ ...marcus, email: 'new@example.com', version: 2 });
    render(<PatientRecordPage id="p-2" api={fakeApi({ update })} />);
    await openDrawerAndChange('Email', 'new@example.com');
    expect(await screen.findByText('new@example.com')).toBeInTheDocument();
  });

  it('shows no review marker for an unflagged record', async () => {
    render(<PatientRecordPage id="p-2" api={fakeApi()} />);
    expect(await screen.findByRole('heading', { name: 'Marcus Delaney' })).toBeInTheDocument();
    expect(screen.queryByText('Possible duplicate.')).toBeNull();
  });

  it('shows the duplicate alert for a flagged record', async () => {
    const getById = vi.fn().mockResolvedValue({ ...marcus, reviewFlag: true });
    render(<PatientRecordPage id="p-2" api={fakeApi({ getById })} />);
    expect(await screen.findByText('Possible duplicate.')).toBeInTheDocument();
    expect(screen.getByText('Marked for review')).toBeInTheDocument();
  });

  it('warns on a changed record and blocks saving until reload', async () => {
    const changed = { ...marcus, phone: '07700 900456', version: 2 };
    const update = vi
      .fn()
      .mockRejectedValue(new RecordChangedError(changed, 'Dr Amara Okafor', '2026-12-22T10:42:00.000Z'));
    const getById = vi.fn().mockResolvedValue(marcus);
    render(<PatientRecordPage id="p-2" api={fakeApi({ update, getById })} />);
    await openDrawerAndChange('Phone', '07700 900789');

    expect(await screen.findByText('This record changed while you were editing.')).toBeInTheDocument();
    expect(screen.getByText('07700 900789')).toBeInTheDocument();
    expect(screen.getAllByText('07700 900456').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(update).toHaveBeenCalledTimes(1);
    expect(getById).toHaveBeenCalledTimes(1);

    getById.mockResolvedValue(changed);
    fireEvent.click(screen.getByRole('button', { name: 'Reload record' }));
    await screen.findByRole('button', { name: 'Edit details' });
    expect(getById).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('This record changed while you were editing.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
  });

  it.each([
    ['Export patient data', 'exportData'],
    ['Delete patient data', 'deleteData'],
  ] as const)('shows a refusal when %s is refused', async (label, method) => {
    const api = fakeApi({ [method]: vi.fn().mockRejectedValue(new RefusedError()) });
    render(<PatientRecordPage id="p-2" api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: /More actions/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: label }));
    expect(await screen.findByText('Request refused.')).toBeInTheDocument();
    expect(
      screen.getByText(/Only an administrator can export or delete a patient's demographics or contact details/),
    ).toBeInTheDocument();
  });

  it('offers no import option', async () => {
    render(<PatientRecordPage id="p-2" api={fakeApi()} />);
    fireEvent.click(await screen.findByRole('button', { name: /More actions/ }));
    expect(screen.queryByText(/import/i)).toBeNull();
  });
});
