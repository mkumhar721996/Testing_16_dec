import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('App', () => {
  afterEach(() => {
    window.location.hash = '';
    vi.unstubAllGlobals();
  });

  it('renders the heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument();
  });

  it('renders the clinical background page at its hash route', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    window.location.hash = '#/patients/11111111-1111-4111-8111-111111111111/clinical-background';
    const { container } = render(<App getAccessToken={async () => 'fake-token'} />);
    expect(screen.queryByRole('heading', { name: 'Web App' })).not.toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });
});
