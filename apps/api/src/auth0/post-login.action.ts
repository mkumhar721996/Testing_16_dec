/**
 * Auth0 post-login Action. Deployed to the tenant by hand (see README.md): the tenant runs
 * the plain JavaScript of this file, so keep it free of imports.
 */
export const ROLES_CLAIM = 'https://clinic-care.example/roles';

const STAFF_ROLES = ['clinician', 'admin'];
const OTP = { type: 'otp' } as const;

export interface PostLoginEvent {
  user: { app_metadata?: { patient_mfa_enabled?: boolean }; multifactor?: string[] };
  authorization?: { roles?: string[] };
}

export interface PostLoginApi {
  accessToken: { setCustomClaim(name: string, value: unknown): void };
  authentication: {
    challengeWith(factor: { type: 'otp' }): void;
    challengeWithAny(factors: { type: 'otp' }[]): void;
  };
}

export async function onExecutePostLogin(event: PostLoginEvent, api: PostLoginApi): Promise<void> {
  const assigned = event.authorization?.roles ?? [];
  // A new self-signed-up account has no Auth0 role yet: it is a patient, in the claim only.
  api.accessToken.setCustomClaim(ROLES_CLAIM, assigned.length > 0 ? assigned : ['patient']);

  const isStaff = assigned.some((role) => STAFF_ROLES.includes(role));
  const patientOptedIn = event.user.app_metadata?.patient_mfa_enabled === true;
  if (!isStaff && !patientOptedIn) return;

  const enrolled = (event.user.multifactor ?? []).length > 0;
  if (enrolled) {
    api.authentication.challengeWith(OTP);
  } else {
    api.authentication.challengeWithAny([OTP]);
  }
}
