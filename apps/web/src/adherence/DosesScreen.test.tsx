import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DosesScreen } from './DosesScreen';
import { dayOffset } from './dates';
import type { Dose } from './api';
import * as api from './api';

vi.mock('./api');

const today = dayOffset(0);
const yesterday = dayOffset(-1);

function dose(over: Partial<Dose>): Dose {
  return {
    id: `m1:${today}:08:00`,
    medicationId: 'm1',
    name: 'Metformin',
    strength: '500 mg',
    scheduledDate: today,
    scheduledTime: '08:00',
    mark: null,
    markable: true,
    ...over,
  };
}

/** Fake server: serves `store`, and applies marks to it. */
function serve(store: Dose[]) {
  vi.mocked(api.getDoses).mockImplementation(async (date: string) =>
    store.filter((d) => d.scheduledDate === date).map((d) => ({ ...d })),
  );
  vi.mocked(api.markDose).mockImplementation(async (id, mark) => {
    const d = store.find((x) => x.id === id)!;
    d.mark = mark;
  });
}

const noop = () => {};

describe('DosesScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows mark controls for a scheduled dose (AC7)', async () => {
    serve([dose({})]);
    render(<DosesScreen onNavigate={noop} />);
    expect(await screen.findByRole('button', { name: 'Mark taken' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mark missed' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add|remove|edit|delete/i })).toBeNull();
  });

  it('marks a dose taken and shows the Taken badge (AC1, AC7)', async () => {
    serve([dose({})]);
    render(<DosesScreen onNavigate={noop} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark taken' }));
    expect(await screen.findByText('Taken')).toBeInTheDocument();
    expect(api.markDose).toHaveBeenCalledWith(`m1:${today}:08:00`, 'taken');
    expect(screen.getByRole('button', { name: 'Marked taken' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await screen.findByText('Metformin at 08:00 marked taken.')).toBeInTheDocument();
  });

  it('marks a dose missed and shows the Missed badge (AC2)', async () => {
    serve([dose({})]);
    render(<DosesScreen onNavigate={noop} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark missed' }));
    expect(await screen.findByText('Missed')).toBeInTheDocument();
  });

  it('leaves the sibling dose unmarked (AC3)', async () => {
    serve([
      dose({}),
      dose({ id: `m1:${today}:19:00`, scheduledTime: '19:00' }),
    ]);
    render(<DosesScreen onNavigate={noop} />);
    const buttons = await screen.findAllByRole('button', { name: 'Mark taken' });
    fireEvent.click(buttons[0]);
    await screen.findByText('Taken');
    expect(screen.getAllByText('Unmarked')).toHaveLength(1);
  });

  it('changes a taken mark to missed (AC9)', async () => {
    serve([dose({ mark: 'taken' })]);
    render(<DosesScreen onNavigate={noop} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change to missed' }));
    expect(await screen.findByText('Missed')).toBeInTheDocument();
    expect(api.markDose).toHaveBeenCalledWith(`m1:${today}:08:00`, 'missed');
  });

  it('shows no dose to mark for an empty list (AC5)', async () => {
    serve([]);
    render(<DosesScreen onNavigate={noop} />);
    expect(await screen.findByText('No doses to mark')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /mark (taken|missed)/i })).toBeNull();
  });

  it('locks a dose whose day has passed and sends no request (AC10)', async () => {
    serve([
      dose({
        id: `m1:${yesterday}:08:00`,
        scheduledDate: yesterday,
        markable: false,
      }),
    ]);
    render(<DosesScreen onNavigate={noop} />);
    const button = await screen.findByRole('button', { name: 'Mark taken' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button);
    expect(await screen.findByText("Can't mark this dose: its day has passed.")).toBeInTheDocument();
    expect(api.markDose).not.toHaveBeenCalled();
    expect(screen.getByText('Unmarked')).toBeInTheDocument();
  });

  it('shows the loading skeleton while busy', () => {
    vi.mocked(api.getDoses).mockReturnValue(new Promise(() => {}));
    const { container } = render(<DosesScreen onNavigate={noop} />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows an error with a retry', async () => {
    vi.mocked(api.getDoses).mockRejectedValueOnce(new Error('down')).mockRejectedValueOnce(new Error('down'));
    render(<DosesScreen onNavigate={noop} />);
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load your doses.");
    serve([dose({})]);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mark taken' })).toBeInTheDocument());
  });

  it('navigates with the page links', async () => {
    serve([]);
    const onNavigate = vi.fn();
    render(<DosesScreen onNavigate={onNavigate} />);
    fireEvent.click(await screen.findByRole('button', { name: 'My medications' }));
    expect(onNavigate).toHaveBeenCalledWith('medications');
    fireEvent.click(screen.getByRole('button', { name: 'Adherence history' }));
    expect(onNavigate).toHaveBeenCalledWith('history');
  });
});
