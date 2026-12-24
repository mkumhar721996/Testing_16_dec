import { render, screen } from '@testing-library/react';
import { afterEach } from 'vitest';
import { App } from './App';
import { SessionProvider } from './session';
import { installFakeApi, sample } from './test/fakeApi';

afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  it('renders the heading', async () => {
    installFakeApi([sample()]);
    render(
      <SessionProvider session={{ accessToken: 'patient-token', role: 'patient' }}>
        <App />
      </SessionProvider>,
    );
    expect(screen.getByRole('heading', { name: 'My health readings' })).toBeInTheDocument();
    expect(await screen.findByText('72.4 kg')).toBeInTheDocument();
  });
});
