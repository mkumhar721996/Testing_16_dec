import { fireEvent, render, screen } from '@testing-library/react';
import { ValidationError } from '../api/errors';
import { fakeApi, marcus } from '../test/fakeApi';
import { NewPatientPage } from './NewPatientPage';

function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Save patient record' }));
}

const entered = {
  'First name': 'Marcus',
  'Last name': 'Delaney',
  'Date of birth': '1971-11-02',
  Phone: '07700 900456',
  Email: 'm.delaney@example.com',
};

describe('NewPatientPage', () => {
  it('offers no import option', () => {
    render(<NewPatientPage api={fakeApi()} />);
    expect(screen.queryByText(/import/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /import/i })).toBeNull();
    expect(screen.getByText("Enter the patient's details by hand.")).toBeInTheDocument();
  });

  it('shows the saved values after save', async () => {
    const create = vi.fn().mockResolvedValue({ ...marcus, reviewFlag: false });
    render(<NewPatientPage api={fakeApi({ create })} />);
    fill(entered);
    expect(await screen.findByText('07700 900456')).toBeInTheDocument();
    expect(screen.getByText('m.delaney@example.com')).toBeInTheDocument();
    expect(screen.getByText('02 Nov 1971')).toBeInTheDocument();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Marcus', dateOfBirth: '1971-11-02' }));
  });

  it('marks a matching record for review', async () => {
    const create = vi.fn().mockResolvedValue({ ...marcus, reviewFlag: true });
    render(<NewPatientPage api={fakeApi({ create })} />);
    fill(entered);
    expect(await screen.findByText('Record saved and marked for review.')).toBeInTheDocument();
    expect(screen.getByText('Marked for review')).toBeInTheDocument();
  });

  it('does not mark a non-matching record for review', async () => {
    const create = vi.fn().mockResolvedValue({ ...marcus, reviewFlag: false });
    render(<NewPatientPage api={fakeApi({ create })} />);
    fill(entered);
    expect(await screen.findByText('Record saved.')).toBeInTheDocument();
    expect(screen.getByText(/No matching patient found, so it is not marked for review\./)).toBeInTheDocument();
    expect(screen.getByText('No review needed')).toBeInTheDocument();
  });

  it('lists the fields to fix', async () => {
    const create = vi
      .fn()
      .mockRejectedValue(new ValidationError({ email: 'Enter an email like name@example.com.' }));
    render(<NewPatientPage api={fakeApi({ create })} />);
    fill({ ...entered, Email: 'm.delaney@' });
    expect(await screen.findByText('Fix 1 field before saving.')).toBeInTheDocument();
    expect(screen.getByText('Enter an email like name@example.com.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveClass('is-invalid');
  });
});
