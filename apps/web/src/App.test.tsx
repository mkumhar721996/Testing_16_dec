import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the My results heading', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }));
    render(<App />);
    expect(screen.getByRole('heading', { name: 'My results' })).toBeInTheDocument();
    expect(await screen.findByText('No results to show yet.')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
