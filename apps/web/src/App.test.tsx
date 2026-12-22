import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  window.history.pushState({}, '', '/');
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('renders the shell with the sidebar and Projects current', () => {
    render(<App />);
    expect(screen.getByText('Care Portal')).toBeInTheDocument();
    for (const name of ['Dashboard', 'Projects', 'Reports', 'Settings']) {
      expect(screen.getByRole('link', { name, hidden: true })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Projects', hidden: true })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Page not found.')).toBeInTheDocument();
  });

  it('toggles the sidebar from the menu button', async () => {
    render(<App />);
    const button = screen.getByRole('button', { name: 'Menu' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('routes /patients/:id/record to the record page', async () => {
    window.history.pushState({}, '', '/patients/p1/record');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 403 })));
    render(<App />);
    expect(await screen.findByRole('heading', { name: "You don't have access to this record" })).toBeInTheDocument();
  });
});
