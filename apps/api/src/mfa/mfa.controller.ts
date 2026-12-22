import { Body, Controller, ForbiddenException, Get, HttpCode, Post, Req } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { TotpEnrolment } from './auth0-management.client';
import { MfaService } from './mfa.service';

type AuthedRequest = { user: AuthUser };

/** Two-step sign-in for patients; staff MFA is mandatory and decided by Auth0, not self-managed. */
@Controller('me/mfa')
export class MfaController {
  constructor(private readonly mfa: MfaService) {}

  @Get()
  status(@Req() req: AuthedRequest): Promise<{ enabled: boolean }> {
    // Staff are always challenged for a second factor, so their status is always on.
    if (!this.isPatient(req.user)) return Promise.resolve({ enabled: true });
    return this.mfa.status(req.user.sub);
  }

  @Post('enrolment')
  @HttpCode(200)
  async startEnrolment(@Req() req: AuthedRequest): Promise<TotpEnrolment> {
    this.requirePatient(req.user);
    return this.mfa.startEnrolment(req.user.sub);
  }

  @Post('confirm')
  @HttpCode(200)
  async confirm(@Req() req: AuthedRequest, @Body() body: { code: string }): Promise<{ enabled: boolean }> {
    this.requirePatient(req.user);
    await this.mfa.confirm(req.user.sub, String(body?.code ?? ''));
    return { enabled: true };
  }

  private requirePatient(user: AuthUser): void {
    if (!this.isPatient(user)) throw new ForbiddenException();
  }

  private isPatient(user: AuthUser): boolean {
    return user.roles.includes('patient') && user.roles.every((role) => role === 'patient');
  }
}
