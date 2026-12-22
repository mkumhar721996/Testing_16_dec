import { BadRequestException } from '@nestjs/common';
import { Auth0ManagementClient } from './auth0-management.client';
import { MfaService } from './mfa.service';

const SUB = 'auth0|patient1';

function fakeManagement(overrides: Partial<Auth0ManagementClient> = {}) {
  return {
    getAppMetadata: jest.fn().mockResolvedValue({}),
    createAuthenticationMethod: jest
      .fn()
      .mockResolvedValue({ otpauthUri: 'otpauth://totp/Clinic?secret=ABC', secret: 'ABC' }),
    confirmAuthenticationMethod: jest.fn().mockResolvedValue(true),
    setAppMetadata: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as jest.Mocked<Auth0ManagementClient>;
}

describe('MfaService', () => {
  it('reports two-step sign-in as off by default and on when the flag is set', async () => {
    const off = new MfaService(fakeManagement());
    await expect(off.status(SUB)).resolves.toEqual({ enabled: false });

    const on = new MfaService(
      fakeManagement({ getAppMetadata: jest.fn().mockResolvedValue({ patient_mfa_enabled: true }) }),
    );
    await expect(on.status(SUB)).resolves.toEqual({ enabled: true });
  });

  it('starts enrolment with an authenticator app (totp) only', async () => {
    const management = fakeManagement();
    const result = await new MfaService(management).startEnrolment(SUB);

    expect(result).toEqual({ otpauthUri: 'otpauth://totp/Clinic?secret=ABC', secret: 'ABC' });
    expect(management.createAuthenticationMethod).toHaveBeenCalledTimes(1);
    expect(management.createAuthenticationMethod).toHaveBeenCalledWith(SUB, { type: 'totp' });
  });

  it('turns MFA on once a valid code is confirmed', async () => {
    const management = fakeManagement();
    await new MfaService(management).confirm(SUB, '123456');

    expect(management.confirmAuthenticationMethod).toHaveBeenCalledWith(SUB, '123456');
    expect(management.setAppMetadata).toHaveBeenCalledWith(SUB, { patient_mfa_enabled: true });
  });

  it('leaves MFA off and returns 400 for a wrong code', async () => {
    const management = fakeManagement({
      confirmAuthenticationMethod: jest.fn().mockResolvedValue(false),
    });
    await expect(new MfaService(management).confirm(SUB, '000000')).rejects.toThrow(
      BadRequestException,
    );
    expect(management.setAppMetadata).not.toHaveBeenCalled();
  });

  it('rejects a code that is not six digits without calling Auth0', async () => {
    const management = fakeManagement();
    await expect(new MfaService(management).confirm(SUB, 'abc')).rejects.toThrow(
      BadRequestException,
    );
    expect(management.confirmAuthenticationMethod).not.toHaveBeenCalled();
  });
});
