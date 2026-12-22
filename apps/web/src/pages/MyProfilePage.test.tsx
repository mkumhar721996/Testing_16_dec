import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RefusedError } from '../api/errors';
import { fakeApi, priya } from '../test/fakeApi';
import { MyProfilePage } from './MyProfilePage';

async function saveField(label: string, value: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Edit my details' }));
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
}

describe('MyProfilePage', () => {
  it('shows demographics and contact details', async () => {
    render(<MyProfilePage api={fakeApi()} />);
    expect(await screen.findByRole('heading', { name: 'Contact details' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Demographics' })).toBeInTheDocument();
    expect(screen.getByText('07700 900123')).toBeInTheDocument();
    expect(screen.getByText('14 Mar 1986')).toBeInTheDocument();
    expect(screen.getByText(/contact an administrator/)).toBeInTheDocument();
  });

  it('shows a loading skeleton while the profile loads', () => {
    const { container } = render(
      <MyProfilePage api={fakeApi({ getMe: () => new Promise(() => {}) })} />,
    );
    expect(container.querySelectorAll('.skeleton')).toHaveLength(2);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows an error and retries', async () => {
    const getMe = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(priya);
    render(<MyProfilePage api={fakeApi({ getMe })} />);
    expect(await screen.findByText("We couldn't load your profile.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('07700 900123')).toBeInTheDocument();
    expect(getMe).toHaveBeenCalledTimes(2);
  });

  it('patient saves a demographic change', async () => {
    const updateMe = vi.fn().mockResolvedValue({ ...priya, language: 'French', version: 2 });
    render(<MyProfilePage api={fakeApi({ updateMe })} />);
    await saveField('Language', 'French');
    expect(await screen.findByText('French')).toBeInTheDocument();
    expect(screen.getByText('Profile saved.')).toBeInTheDocument();
    expect(updateMe).toHaveBeenCalledWith(1, { language: 'French' });
  });

  it('patient saves a contact detail change on the web app', async () => {
    const updateMe = vi.fn().mockResolvedValue({ ...priya, phone: '07700 900999', version: 2 });
    render(<MyProfilePage api={fakeApi({ updateMe })} />);
    await saveField('Phone', '07700 900999');
    expect(await screen.findByText('07700 900999')).toBeInTheDocument();
    expect(screen.getByText('Profile saved.')).toBeInTheDocument();
  });

  it('shows a refusal when the edit is refused', async () => {
    const updateMe = vi.fn().mockRejectedValue(new RefusedError());
    render(<MyProfilePage api={fakeApi({ updateMe })} />);
    await saveField('Phone', '1');
    expect(await screen.findByText('Edit refused.')).toBeInTheDocument();
    expect(screen.getByText(/You can only change your own details\. Nothing was changed/)).toBeInTheDocument();
  });

  it('shows field errors from the API and keeps the drawer open', async () => {
    const { ValidationError } = await import('../api/errors');
    const updateMe = vi.fn().mockRejectedValue(new ValidationError({ email: 'Enter an email like name@example.com.' }));
    render(<MyProfilePage api={fakeApi({ updateMe })} />);
    await saveField('Email', 'bad@');
    expect(await screen.findByText('Enter an email like name@example.com.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true'));
  });
});
