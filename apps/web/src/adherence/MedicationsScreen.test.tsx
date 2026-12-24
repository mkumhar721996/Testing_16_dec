import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MedicationsScreen } from './MedicationsScreen';
import * as api from './api';

vi.mock('./api');

describe('MedicationsScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('lists the doctor-set medications with no add, remove or edit control (AC4)', async () => {
    vi.mocked(api.getMedications).mockResolvedValue([
      { id: 'm1', name: 'Metformin', strength: '500 mg', times: ['08:00', '19:00'], prescribedOn: '2024-03-12' },
    ]);
    render(<MedicationsScreen onNavigate={() => {}} />);
    expect(await screen.findByText('Metformin')).toBeInTheDocument();
    expect(screen.getByText('08:00 and 19:00')).toBeInTheDocument();
    expect(screen.getByText('12 Mar 2024')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('contact your care team');
    expect(screen.queryByRole('button', { name: /add|remove|edit|delete/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /add|remove|edit|delete/i })).toBeNull();
  });

  it('shows the empty state when the list has no medications (AC4, AC5)', async () => {
    vi.mocked(api.getMedications).mockResolvedValue([]);
    render(<MedicationsScreen onNavigate={() => {}} />);
    expect(await screen.findByText('No medications on your list')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add|remove|edit|delete/i })).toBeNull();
  });

  it('goes back to the doses', async () => {
    vi.mocked(api.getMedications).mockResolvedValue([]);
    const onNavigate = vi.fn();
    render(<MedicationsScreen onNavigate={onNavigate} />);
    fireEvent.click(await screen.findByRole('button', { name: "Back to today's doses" }));
    expect(onNavigate).toHaveBeenCalledWith('doses');
  });

  it('shows an error with retry', async () => {
    vi.mocked(api.getMedications).mockRejectedValue(new Error('down'));
    render(<MedicationsScreen onNavigate={() => {}} />);
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load your medications.");
  });
});
