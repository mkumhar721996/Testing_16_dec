import { BadRequestException, Injectable } from '@nestjs/common';
import { Auth0ManagementClient, TotpEnrolment } from './auth0-management.client';

const CODE_PATTERN = /^\d{6}$/;

@Injectable()
export class MfaService {
  constructor(private readonly management: Auth0ManagementClient) {}

  async status(sub: string): Promise<{ enabled: boolean }> {
    const metadata = await this.management.getAppMetadata(sub);
    return { enabled: metadata.patient_mfa_enabled === true };
  }

  startEnrolment(sub: string): Promise<TotpEnrolment> {
    return this.management.createAuthenticationMethod(sub, { type: 'totp' });
  }

  async confirm(sub: string, code: string): Promise<void> {
    if (!CODE_PATTERN.test(code)) throw new BadRequestException('Enter the 6-digit code from your app');
    const confirmed = await this.management.confirmAuthenticationMethod(sub, code);
    if (!confirmed) throw new BadRequestException('That code is not correct. Check your app and try again');
    await this.management.setAppMetadata(sub, { patient_mfa_enabled: true });
  }
}
