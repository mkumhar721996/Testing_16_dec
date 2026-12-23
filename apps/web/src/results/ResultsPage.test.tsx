import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { ResultsPage } from './ResultsPage';

const lab = {
  id: 'r1',
  name: 'Full blood count',
  type: 'lab',
  takenOn: '2026-12-18',
  value: 'Haemoglobin 128 g/L',
  flag: 'in_range',
  reviewedBy: 'Dr. Priya Nair',
  reviewedAt: '2026-12-19',
  comment: 'Within normal limits. No action needed.',
};
const test = { ...lab, id: 'r2', name: 'Chest X-ray', type: 'test', value: 'No acute findings', flag: 'out_of_range' };

function mockFetch(...responses: Array<{ ok: boolean; body?: unknown }>) {
  const fn = vi.fn();
  responses.forEach((r) => fn.mockResolvedValueOnce({ ok: r.ok, json: async () => r.body }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('ResultsPage', () => {
  it('shows a reviewed result from the API', async () => {
    const fetchMock = mockFetch({ ok: true, body: [lab] });
    render(<ResultsPage />);
    expect(screen.getByText('Loading your results…')).toBeInTheDocument();
    expect(await screen.findByText('Full blood count')).toBeInTheDocument();
    expect(screen.getByText('Haemoglobin 128 g/L')).toBeInTheDocument();
    expect(screen.getByText('Reviewed 19 Dec 2026')).toBeInTheDocument();
    expect(screen.getByText('In range')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/results/mine'), expect.anything());
  });

  it('shows nothing the API did not send', async () => {
    mockFetch({ ok: true, body: [] });
    render(<ResultsPage />);
    expect(await screen.findByText('No results to show yet.')).toBeInTheDocument();
    expect(screen.queryByText('Full blood count')).not.toBeInTheDocument();
  });

  it('opens the detail with the clinician comment', async () => {
    mockFetch({ ok: true, body: [lab] });
    render(<ResultsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'View Full blood count from 18 Dec 2026' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Clinician comment')).toBeInTheDocument();
    expect(screen.getByText('Within normal limits. No action needed.')).toBeInTheDocument();
  });

  it('filters by type', async () => {
    mockFetch({ ok: true, body: [lab, test] });
    render(<ResultsPage />);
    await screen.findByText('Chest X-ray');
    expect(screen.getByText('Out of range')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Lab results' }));
    expect(screen.queryByText('Chest X-ray')).not.toBeInTheDocument();
    expect(screen.getByText('Full blood count')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lab results' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows an error and refetches on Retry', async () => {
    const fetchMock = mockFetch({ ok: false }, { ok: true, body: [lab] });
    render(<ResultsPage />);
    expect(await screen.findByText('Your results did not load.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Full blood count')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
