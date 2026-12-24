import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EnvSessionProvider, useSession } from './session';

function tokenWith(claims: Record<string, unknown>): string {
  const encode = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'none' })}.${encode(claims)}.signature`;
}

function Probe() {
  const { accessToken, role } = useSession();
  return (
    <p>
      {role}:{accessToken ?? 'none'}
    </p>
  );
}

describe('EnvSessionProvider', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('takes the token and the role from the environment', () => {
    const token = tokenWith({ 'https://example.test/roles': ['clinician'] });
    vi.stubEnv('VITE_ACCESS_TOKEN', token);
    vi.stubEnv('VITE_ROLES_CLAIM', 'https://example.test/roles');
    render(
      <EnvSessionProvider>
        <Probe />
      </EnvSessionProvider>,
    );
    expect(screen.getByText(`clinician:${token}`)).toBeInTheDocument();
  });

  it('has no token when none is configured', () => {
    vi.stubEnv('VITE_ACCESS_TOKEN', '');
    render(
      <EnvSessionProvider>
        <Probe />
      </EnvSessionProvider>,
    );
    expect(screen.getByText('patient:none')).toBeInTheDocument();
  });
});
