import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { App } from './App';

vi.mock('@auth0/auth0-react', () => ({
  useAuth0: () => ({ isLoading: false, isAuthenticated: false, loginWithRedirect: vi.fn() }),
}));

describe('App', () => {
  it('renders the sign-in screen when there is no session', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });
});
