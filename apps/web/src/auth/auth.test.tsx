import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { SIGNED_UP_FLAG } from './auth-flags';

const auth0 = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('@auth0/auth0-react', () => ({ useAuth0: () => auth0.state }));

const loginWithRedirect = vi.fn();
const logout = vi.fn();
const getAccessTokenSilently = vi.fn();
const fetchMock = vi.fn();

function signedOut(extra: Record<string, unknown> = {}) {
  auth0.state = {
    isLoading: false,
    isAuthenticated: false,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
    ...extra,
  };
}

function signedIn() {
  signedOut({ isAuthenticated: true, user: { name: 'Amara Okafor' } });
}

function reply(status: number, body: unknown = {}) {
  return Promise.resolve({ ok: status < 400, status, json: async () => body });
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  getAccessTokenSilently.mockResolvedValue('access-token');
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Web auth screens', () => {
  it('sends a person with no session to Auth0 when they sign in (AC10)', () => {
    signedOut();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('Taking you to the Auth0 sign-in page');
  });

  it('starts patient sign-up on the hosted sign-up page (AC1)', () => {
    signedOut();
    render(<App />);
    fireEvent.click(screen.getByRole('link', { name: 'Create a patient account' }));
    expect(screen.getByText('For patients only. Clinic staff are invited by an admin.')).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(loginWithRedirect).toHaveBeenCalledWith({ authorizationParams: { screen_hint: 'signup' } });
  });

  it('shows the account is ready after returning from sign-up (AC1)', () => {
    sessionStorage.setItem(SIGNED_UP_FLAG, '1');
    signedIn();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Your account is ready' })).toBeInTheDocument();
  });

  it('signs a patient in (AC3, AC5)', () => {
    signedIn();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'You are signed in' })).toBeInTheDocument();
    expect(screen.getByText('Signed in')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalled();
  });

  it('does not sign in when the second factor was skipped (AC7)', () => {
    signedOut({ error: Object.assign(new Error('denied'), { error: 'access_denied' }) });
    render(<App />);
    expect(screen.getByRole('heading', { name: 'You are not signed in' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'A second factor is required for clinician and admin accounts',
    );
    expect(screen.queryByRole('heading', { name: 'You are signed in' })).toBeNull();
  });

  it('asks for a new sign-in when the API refuses the request (AC11)', async () => {
    signedIn();
    fetchMock.mockImplementation(() => reply(401));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open account settings' }));
    expect(await screen.findByRole('heading', { name: 'Session required' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('turns two-step sign-in on from account settings with an authenticator app only (AC12, AC14)', async () => {
    signedIn();
    fetchMock.mockImplementation((url: string, init?: { method?: string }) => {
      if (url.endsWith('/me/mfa/enrolment')) {
        return reply(200, { otpauthUri: 'otpauth://totp/Clinic?secret=ABC', secret: 'ABC' });
      }
      if (url.endsWith('/me/mfa/confirm')) return reply(200, { enabled: true });
      return reply(200, { enabled: false });
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open account settings' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Turn on two-step sign-in' }));
    expect(await screen.findByRole('img', { name: /QR code/ })).toBeInTheDocument();
    expect(screen.getByText('Setting up')).toBeInTheDocument();
    expect(
      screen.getByText('Authenticator app is the only second factor available.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/sms|email|push/i)).toBeNull();

    fireEvent.change(screen.getByLabelText('Code from your app'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and turn on' }));

    expect(await screen.findByText('Two-step sign-in is on.', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('On')).toBeInTheDocument();
    const confirm = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/me/mfa/confirm'));
    expect(confirm?.[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ code: '123456' }),
      headers: expect.objectContaining({ authorization: 'Bearer access-token' }),
    });
  });

  it('keeps two-step sign-in off and explains a wrong code', async () => {
    signedIn();
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/me/mfa/enrolment')) return reply(200, { otpauthUri: 'otpauth://x', secret: 'S' });
      if (url.endsWith('/me/mfa/confirm')) return reply(400);
      return reply(200, { enabled: false });
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open account settings' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Turn on two-step sign-in' }));
    fireEvent.change(await screen.findByLabelText('Code from your app'), { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and turn on' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('That code is not correct'));
    expect(screen.queryByText('On')).toBeNull();
  });
});
