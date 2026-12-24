import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import * as api from './adherence/api';

vi.mock('./adherence/api');

describe('App', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getDoses).mockResolvedValue([]);
    vi.mocked(api.getMedications).mockResolvedValue([]);
    vi.mocked(api.getHistory).mockResolvedValue([]);
  });

  it("renders the Today's doses heading", async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: "Today's doses" })).toBeInTheDocument();
    expect(await screen.findByText('No doses to mark')).toBeInTheDocument();
  });

  it('switches between the three screens', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'My medications' }));
    expect(await screen.findByRole('heading', { name: 'My medications' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: "Back to today's doses" }));
    fireEvent.click(await screen.findByRole('button', { name: 'Adherence history' }));
    expect(await screen.findByRole('heading', { name: 'Adherence history' })).toBeInTheDocument();
  });
});
