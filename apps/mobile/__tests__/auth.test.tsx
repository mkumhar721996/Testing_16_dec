import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import App from '../src/App';

const mockAuth0 = {
  authorize: jest.fn(),
  clearSession: jest.fn(),
  getCredentials: jest.fn(),
  user: null as { name: string } | null,
  error: null,
  isLoading: false,
};

jest.mock('react-native-auth0', () => ({
  Auth0Provider: ({ children }: { children: React.ReactNode }) => children,
  useAuth0: () => mockAuth0,
}));
jest.mock('react-native-qrcode-svg', () => 'QRCode');

const fetchMock = jest.fn();

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node;
  return node.children.map(textOf).join('');
}

class Screen {
  constructor(private readonly renderer: ReactTestRenderer.ReactTestRenderer) {}

  has(text: string | RegExp): boolean {
    return this.renderer.root.findAll(
      (n) =>
        typeof n.type === 'string' &&
        (typeof text === 'string' ? textOf(n) === text : text.test(textOf(n))),
    ).length > 0;
  }

  async press(label: string): Promise<void> {
    const target = this.renderer.root.findAll(
      (n) => typeof n.props.onPress === 'function' && textOf(n) === label,
    )[0];
    if (!target) throw new Error(`No button "${label}"`);
    await ReactTestRenderer.act(async () => {
      await target.props.onPress();
    });
  }

  async type(text: string): Promise<void> {
    const input = this.renderer.root.findByType(TextInput);
    await ReactTestRenderer.act(async () => {
      input.props.onChangeText(text);
    });
  }

  alert(): string | undefined {
    const node = this.renderer.root.findAll((n) => n.props.accessibilityRole === 'alert')[0];
    return node ? textOf(node) : undefined;
  }
}

async function open(): Promise<Screen> {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  return new Screen(renderer);
}

function reply(status: number, body: unknown = {}) {
  return Promise.resolve({ ok: status < 400, status, json: async () => body });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockAuth0.user = null;
  mockAuth0.authorize.mockResolvedValue({ accessToken: 'access-token' });
  mockAuth0.getCredentials.mockResolvedValue({ accessToken: 'access-token' });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

describe('Mobile auth screens', () => {
  it('sends a person with no session to the Auth0 sign-in page (AC10)', async () => {
    const screen = await open();
    expect(screen.has('Sign in')).toBe(true);
    await screen.press('Sign in');
    expect(mockAuth0.authorize).toHaveBeenCalledTimes(1);
  });

  it('signs a patient in without asking for a second factor (AC4, AC9)', async () => {
    const screen = await open();
    await screen.press('Sign in');
    expect(screen.has('You are signed in')).toBe(true);
    expect(screen.has(/authenticator code/i)).toBe(false);
  });

  it('signs a clinician in once Auth0 returns credentials after the second factor (AC6)', async () => {
    mockAuth0.authorize.mockResolvedValue({ accessToken: 'staff-token' });
    const screen = await open();
    await screen.press('Sign in');
    expect(screen.has('You are signed in')).toBe(true);
  });

  it('creates a patient account on the hosted sign-up page (AC2)', async () => {
    const screen = await open();
    await screen.press('Create a patient account');
    expect(screen.has('For patients only. Clinic staff are invited by an admin.')).toBe(true);
    await screen.press('Create account');
    expect(mockAuth0.authorize).toHaveBeenCalledWith(
      expect.objectContaining({ additionalParameters: { screen_hint: 'signup' } }),
    );
    expect(screen.has('Your account is ready')).toBe(true);
  });

  it('does not sign in when the second factor was skipped (AC7)', async () => {
    mockAuth0.authorize.mockRejectedValue(
      Object.assign(new Error('access_denied'), { type: 'access_denied' }),
    );
    const screen = await open();
    await screen.press('Sign in');
    expect(screen.has('You are not signed in')).toBe(true);
    expect(screen.alert()).toContain('A second factor is required for clinician and admin accounts');
    expect(screen.has('You are signed in')).toBe(false);
  });

  it('turns two-step sign-in on from account settings (AC13, AC14)', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/me/mfa/enrolment')) {
        return reply(200, { otpauthUri: 'otpauth://totp/Clinic?secret=ABC', secret: 'ABC' });
      }
      if (url.endsWith('/me/mfa/confirm')) return reply(200, { enabled: true });
      return reply(200, { enabled: false });
    });
    const screen = await open();
    await screen.press('Sign in');
    await screen.press('Account settings');

    expect(screen.has('Off')).toBe(true);
    expect(screen.has('Authenticator app only.')).toBe(true);
    expect(screen.has(/sms|email|push/i)).toBe(false);
    await screen.type('123456');
    await screen.press('Turn on two-step sign-in');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/me/mfa/confirm'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ code: '123456' }),
        headers: expect.objectContaining({ authorization: 'Bearer access-token' }),
      }),
    );
    expect(screen.has('On')).toBe(true);
    expect(screen.has('Two-step sign-in is on.')).toBe(true);
  });

  it('keeps two-step sign-in off and explains a wrong code', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/me/mfa/enrolment')) return reply(200, { otpauthUri: 'otpauth://x', secret: 'S' });
      if (url.endsWith('/me/mfa/confirm')) return reply(400);
      return reply(200, { enabled: false });
    });
    const screen = await open();
    await screen.press('Sign in');
    await screen.press('Account settings');
    await screen.type('000000');
    await screen.press('Turn on two-step sign-in');
    expect(screen.alert()).toContain('That code is not correct');
    expect(screen.has('On')).toBe(false);
  });

  it('asks for a new sign-in when the API refuses the request (AC11)', async () => {
    fetchMock.mockImplementation(() => reply(401));
    const screen = await open();
    await screen.press('Sign in');
    await screen.press('Account settings');
    expect(screen.has('Session required')).toBe(true);
    expect(screen.has('Sign in')).toBe(true);
  });
});
