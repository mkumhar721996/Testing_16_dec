import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoryScreen } from './HistoryScreen';
import { dayOffset } from './dates';
import * as api from './api';

vi.mock('./api');

const entry = (over: Partial<api.HistoryEntry>): api.HistoryEntry => ({
  doseId: 'x',
  scheduledDate: '2026-12-24',
  scheduledTime: '08:30',
  medicationName: 'Lisinopril',
  strength: '10 mg',
  mark: 'taken',
  ...over,
});

describe('HistoryScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows rows with Taken and Missed badges (AC6)', async () => {
    vi.mocked(api.getHistory).mockResolvedValue([
      entry({ doseId: 'a' }),
      entry({ doseId: 'b', mark: 'missed', medicationName: 'Metformin', strength: '500 mg', scheduledTime: '19:00' }),
    ]);
    render(<HistoryScreen onNavigate={() => {}} />);
    const table = await screen.findByRole('table');
    expect(within(table).getByText('Taken')).toBeInTheDocument();
    expect(within(table).getByText('Missed')).toBeInTheDocument();
    expect(within(table).getByText('Lisinopril 10 mg')).toBeInTheDocument();
    expect(screen.getByText('Your own marked doses, kept for 30 years.')).toBeInTheDocument();
  });

  it('filters in place with the chips (AC6)', async () => {
    vi.mocked(api.getHistory).mockResolvedValue([
      entry({ doseId: 'a' }),
      entry({ doseId: 'b', mark: 'missed', medicationName: 'Metformin' }),
    ]);
    render(<HistoryScreen onNavigate={() => {}} />);
    await screen.findByRole('table');
    fireEvent.click(screen.getByRole('button', { name: 'Missed' }));
    expect(screen.getByRole('button', { name: 'Missed' })).toHaveAttribute('aria-pressed', 'true');
    const table = screen.getByRole('table');
    expect(within(table).queryByText('Taken')).toBeNull();
    expect(within(table).getByText('Missed')).toBeInTheDocument();
  });

  it('shows the empty state (AC6)', async () => {
    vi.mocked(api.getHistory).mockResolvedValue([]);
    render(<HistoryScreen onNavigate={() => {}} />);
    expect(await screen.findByText('No marked doses yet')).toBeInTheDocument();
  });

  it('shows a record dated 29 years back (AC11)', async () => {
    const old = dayOffset(0).replace(/^\d{4}/, (y) => String(Number(y) - 29));
    vi.mocked(api.getHistory).mockResolvedValue([
      entry({ scheduledDate: old, medicationName: 'Enalapril', strength: '5 mg', scheduledTime: '09:00' }),
    ]);
    render(<HistoryScreen onNavigate={() => {}} />);
    expect(await screen.findByText('Enalapril 5 mg')).toBeInTheDocument();
  });

  it('shows a skeleton while loading and an error with retry', async () => {
    vi.mocked(api.getHistory).mockReturnValueOnce(new Promise(() => {}));
    const { container, unmount } = render(<HistoryScreen onNavigate={() => {}} />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    unmount();
    vi.mocked(api.getHistory).mockRejectedValue(new Error('down'));
    render(<HistoryScreen onNavigate={() => {}} />);
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load your history.");
  });
});
