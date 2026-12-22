import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

export interface PatientAppMetadata {
  patient_mfa_enabled?: boolean;
}

export interface TotpEnrolment {
  otpauthUri: string;
  secret: string;
}

/** The Auth0 Management API calls the MFA service needs; an abstract class so Nest can inject it. */
export abstract class Auth0ManagementClient {
  abstract getAppMetadata(sub: string): Promise<PatientAppMetadata>;
  /** Only an authenticator app (`totp`) is ever requested. */
  abstract createAuthenticationMethod(sub: string, method: { type: 'totp' }): Promise<TotpEnrolment>;
  /** Confirms the pending authenticator with its first code; false when the code is wrong. */
  abstract confirmAuthenticationMethod(sub: string, code: string): Promise<boolean>;
  abstract setAppMetadata(sub: string, metadata: PatientAppMetadata): Promise<void>;
}

interface PendingMethod {
  id: string;
  type: string;
  confirmed?: boolean;
}

/**
 * Management API client using a machine-to-machine application. Its credentials come only
 * from the environment. The TOTP create/confirm endpoints are not yet verified against a
 * live tenant (see src/auth0/README.md).
 */
@Injectable()
export class HttpAuth0ManagementClient extends Auth0ManagementClient {
  private readonly logger = new Logger(HttpAuth0ManagementClient.name);
  private cachedToken?: { value: string; expiresAt: number };

  async getAppMetadata(sub: string): Promise<PatientAppMetadata> {
    const user = await this.call<{ app_metadata?: PatientAppMetadata }>('GET', this.userPath(sub));
    return user.app_metadata ?? {};
  }

  async createAuthenticationMethod(sub: string, method: { type: 'totp' }): Promise<TotpEnrolment> {
    // Drop stale unconfirmed authenticators so confirm can only match the one just created.
    const existing = await this.call<PendingMethod[]>('GET', `${this.userPath(sub)}/authentication-methods`);
    for (const stale of existing.filter((m) => m.type === 'totp' && m.confirmed === false)) {
      await this.call('DELETE', `${this.userPath(sub)}/authentication-methods/${encodeURIComponent(stale.id)}`);
    }
    const created = await this.call<{ barcode_uri: string; totp_secret: string }>(
      'POST',
      `${this.userPath(sub)}/authentication-methods`,
      method,
    );
    return { otpauthUri: created.barcode_uri, secret: created.totp_secret };
  }

  async confirmAuthenticationMethod(sub: string, code: string): Promise<boolean> {
    const methods = await this.call<PendingMethod[]>('GET', `${this.userPath(sub)}/authentication-methods`);
    const pending = methods.find((m) => m.type === 'totp' && m.confirmed === false);
    if (!pending) return false;
    try {
      await this.call(
        'PATCH',
        `${this.userPath(sub)}/authentication-methods/${encodeURIComponent(pending.id)}`,
        { otp_code: code },
      );
      return true;
    } catch (error) {
      if (error instanceof ManagementRejection) return false;
      throw error;
    }
  }

  async setAppMetadata(sub: string, metadata: PatientAppMetadata): Promise<void> {
    await this.call('PATCH', this.userPath(sub), { app_metadata: metadata });
  }

  private userPath(sub: string): string {
    return `/api/v2/users/${encodeURIComponent(sub)}`;
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const domain = process.env.AUTH0_DOMAIN;
    const response = await fetch(`https://${domain}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${await this.token()}`,
        'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // 400 is how Auth0 rejects a wrong one-time code; any other failure is ours, not the patient's.
    if (response.status === 400) throw new ManagementRejection();
    if (!response.ok) {
      this.logger.error(`Auth0 Management API ${method} ${path.replace(/users\/[^/]+/, 'users/:sub')} -> ${response.status}`);
      throw new ServiceUnavailableException();
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  private async token(): Promise<string> {
    const { AUTH0_DOMAIN, AUTH0_MGMT_CLIENT_ID, AUTH0_MGMT_CLIENT_SECRET } = process.env;
    if (!AUTH0_DOMAIN || !AUTH0_MGMT_CLIENT_ID || !AUTH0_MGMT_CLIENT_SECRET) {
      throw new ServiceUnavailableException();
    }
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) return this.cachedToken.value;

    const response = await fetch(`https://${AUTH0_DOMAIN}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: AUTH0_MGMT_CLIENT_ID,
        client_secret: AUTH0_MGMT_CLIENT_SECRET,
        audience: `https://${AUTH0_DOMAIN}/api/v2/`,
      }),
    });
    if (!response.ok) throw new ServiceUnavailableException();
    const { access_token, expires_in } = (await response.json()) as {
      access_token: string;
      expires_in: number;
    };
    this.cachedToken = { value: access_token, expiresAt: Date.now() + (expires_in - 60) * 1000 };
    return access_token;
  }
}

/** A 4xx from the Management API, e.g. a wrong one-time code. */
class ManagementRejection extends Error {}
