import { AuthUser } from './auth.types';

export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

export interface TokenVerifier {
  /** Resolves the signed-in user, or rejects when the token is not valid. */
  verify(token: string): Promise<AuthUser>;
}
