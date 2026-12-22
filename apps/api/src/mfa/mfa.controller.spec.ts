import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { MfaController } from './mfa.controller';
import { MfaService } from './mfa.service';

const patient: AuthUser = { sub: 'auth0|patient1', roles: ['patient'], mfa: false };
const clinician: AuthUser = { sub: 'auth0|staff1', roles: ['clinician'], mfa: true };

function setup() {
  const service = {
    status: jest.fn().mockResolvedValue({ enabled: false }),
    startEnrolment: jest.fn().mockResolvedValue({ otpauthUri: 'otpauth://x', secret: 'S' }),
    confirm: jest.fn().mockResolvedValue(undefined),
  };
  return { service, controller: new MfaController(service as unknown as MfaService) };
}

describe('MfaController', () => {
  it('returns the signed-in patient MFA status', async () => {
    const { controller, service } = setup();
    await expect(controller.status({ user: patient })).resolves.toEqual({ enabled: false });
    expect(service.status).toHaveBeenCalledWith(patient.sub);
  });

  it('starts enrolment for a patient', async () => {
    const { controller } = setup();
    await expect(controller.startEnrolment({ user: patient })).resolves.toEqual({
      otpauthUri: 'otpauth://x',
      secret: 'S',
    });
  });

  it('confirms the code for a patient and reports MFA as on', async () => {
    const { controller, service } = setup();
    await expect(controller.confirm({ user: patient }, { code: '123456' })).resolves.toEqual({
      enabled: true,
    });
    expect(service.confirm).toHaveBeenCalledWith(patient.sub, '123456');
  });

  it('refuses staff: their MFA is mandatory, not self-managed', async () => {
    const { controller, service } = setup();
    await expect(controller.startEnrolment({ user: clinician })).rejects.toThrow(ForbiddenException);
    await expect(controller.confirm({ user: clinician }, { code: '123456' })).rejects.toThrow(
      ForbiddenException,
    );
    expect(service.startEnrolment).not.toHaveBeenCalled();
    expect(service.confirm).not.toHaveBeenCalled();
  });
});
