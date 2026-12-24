/** Dev-only settings until the Identity item delivers Auth0 sign-in on mobile. */
export const config = {
  apiBaseUrl: 'http://localhost:3000',
  /** An Auth0 access token for the Common API; null shows the error state. */
  accessToken: null as string | null,
  /** Name of the token claim that holds the role (same as AUTH0_ROLES_CLAIM in apps/api). */
  rolesClaim: null as string | null,
};
