import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../session';
import { installFakeApi, sample } from '../test/fakeApi';
import { ReadingsPage } from './ReadingsPage';

function renderPage() {
  return render(
    <SessionProvider session={{ accessToken: 'patient-token', role: 'patient' }}>
      <ReadingsPage />
    </SessionProvider>,
  );
}

async function openDrawer() {
  fireEvent.click((await screen.findAllByRole('button', { name: 'Log reading' }))[0]);
  return screen.getByRole('form', { name: 'Log reading' });
}

const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));
const postBody = (fetchMock: ReturnType<typeof installFakeApi>['fetchMock']) => {
  const call = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')!;
  return JSON.parse((call[1] as RequestInit).body as string);
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ReadingDrawer', () => {
  it('offers the units of each type', async () => {
    installFakeApi([]);
    renderPage();
    const drawer = await openDrawer();
    const units = () => within(screen.getByLabelText('Unit')).getAllByRole('option').map((o) => o.textContent);
    expect(units()).toEqual(['Select unit', 'kg', 'lb']);
    choose('Reading type', 'glucose');
    expect(units()).toEqual(['Select unit', 'mg/dL', 'mmol/L']);
    choose('Reading type', 'activity');
    expect(screen.getByLabelText('Amount')).toBeInTheDocument();
    expect(drawer).toBeInTheDocument();
  });

  it('posts systolic, diastolic and the fixed unit for blood pressure', async () => {
    const { fetchMock } = installFakeApi([]);
    renderPage();
    await openDrawer();
    choose('Reading type', 'blood_pressure');
    expect(screen.queryByLabelText('Value')).toBeNull();
    expect(screen.getByText('mmHg')).toBeInTheDocument();
    choose('Systolic', '128');
    choose('Diastolic', '82');
    save();
    expect(await screen.findByText('128/82 mmHg')).toBeInTheDocument();
    expect(postBody(fetchMock)).toMatchObject({ type: 'blood_pressure', systolic: 128, diastolic: 82 });
  });

  it('sends the chosen unit, date, time and note, and shows the note on the row', async () => {
    const { fetchMock } = installFakeApi([]);
    renderPage();
    await openDrawer();
    choose('Value', '160.2');
    choose('Unit', 'lb');
    choose('Date', '2026-12-01');
    choose('Time', '08:30');
    choose('Note (optional)', 'Fasting');
    save();
    expect(await screen.findByText('160.2 lb')).toBeInTheDocument();
    expect(screen.getByText('Fasting')).toBeInTheDocument();
    const body = postBody(fetchMock);
    expect(body).toMatchObject({ unit: 'lb', note: 'Fasting' });
    expect(new Date(body.measuredAt).getTime()).toBe(new Date('2026-12-01T08:30').getTime());
  });

  it('shows "No note" for a reading saved without a note', async () => {
    installFakeApi([]);
    renderPage();
    await openDrawer();
    choose('Value', '72.4');
    choose('Unit', 'kg');
    save();
    expect(await screen.findByText('No note')).toBeInTheDocument();
  });

  it('names a missing value and a missing unit next to their fields', async () => {
    installFakeApi([]);
    renderPage();
    await openDrawer();
    save();
    const value = await screen.findByLabelText('Value');
    expect(await screen.findByText('Value is required')).toBeInTheDocument();
    expect(value).toHaveAttribute('aria-invalid', 'true');
    expect(value).toHaveClass('is-invalid');
    expect(screen.getByText('Unit is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Unit')).toHaveAttribute('aria-invalid', 'true');
  });

  it('names a missing systolic and diastolic value', async () => {
    installFakeApi([]);
    renderPage();
    await openDrawer();
    choose('Reading type', 'blood_pressure');
    save();
    expect(await screen.findByText('Systolic value is required')).toBeInTheDocument();
    expect(screen.getByText('Diastolic value is required')).toBeInTheDocument();
  });

  it('refuses a future date and time with the date and time field named', async () => {
    installFakeApi([]);
    renderPage();
    await openDrawer();
    choose('Value', '72.4');
    choose('Unit', 'kg');
    choose('Date', '2999-01-01');
    save();
    expect(await screen.findByText("Date and time can't be in the future. Choose now or earlier")).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Time')).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps the type fixed while editing', async () => {
    installFakeApi([sample()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^Edit Weight reading/ }));
    expect(screen.getByLabelText('Reading type')).toBeDisabled();
    expect(screen.getByLabelText('Value')).toHaveValue(72.4);
  });
});
