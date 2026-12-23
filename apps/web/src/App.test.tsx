import { render, screen, within } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { App } from './App';

afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  it('renders the shell and the My medications page', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<App />);
    expect(screen.getByRole('heading', { name: 'My medications' })).toBeInTheDocument();
    // The nav is collapsed below 768px (hidden attribute); wide screens show it through CSS.
    const nav = screen.getByLabelText('Main');
    expect(screen.getByRole('link', { name: 'Account' })).toBeInTheDocument();
    expect(nav).toHaveTextContent('Dashboard');
    expect(within(nav).getByText('Projects')).toHaveAttribute('aria-current', 'page');
  });
});
