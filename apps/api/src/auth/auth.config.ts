import { createRemoteJWKSet, JWTVerifyGetKey } from 'jose';

export interface AuthSettings {
  domain?: string;
  audience?: string;
  rolesClaim: string;
}

export type AuthSettingsReader = () => AuthSettings;

export const AUTH_SETTINGS = 'AUTH_SETTINGS';
export const AUTH_KEY_RESOLVER = 'AUTH_KEY_RESOLVER';

export const DEFAULT_ROLES_CLAIM = 'https://clinic-care.example/roles';

/** Read lazily so building the app never needs Auth0 settings; unset means every request is refused. */
export const readAuthSettings: AuthSettingsReader = () => ({
  domain: process.env.AUTH0_DOMAIN,
  audience: process.env.AUTH0_AUDIENCE,
  rolesClaim: process.env.AUTH0_ROLES_CLAIM ?? DEFAULT_ROLES_CLAIM,
});

/** Resolves signing keys from the tenant JWKS; the remote set is created on first use. */
export function remoteKeyResolver(read: AuthSettingsReader): JWTVerifyGetKey {
  let jwks: JWTVerifyGetKey | undefined;
  return (header, token) => {
    const { domain } = read();
    jwks ??= createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));
    return jwks(header, token);
  };
}
