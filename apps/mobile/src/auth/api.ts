import { useAuth0 } from 'react-native-auth0';
import { useCallback } from 'react';
import { config } from '../config';

/** The Common API refused the request: there is no valid Auth0 sign-in. */
export class UnauthorizedError extends Error {}

/** The Common API answered with an error status other than 401. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with status ${status}`);
  }
}

/** Calls the Common API with the signed-in user's access token; `onUnauthorized` runs on a 401. */
export function useApiFetch(onUnauthorized: () => void) {
  const { getCredentials } = useAuth0();

  return useCallback(
    async <T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> => {
      let accessToken: string | undefined;
      try {
        accessToken = (await getCredentials())?.accessToken;
      } catch {
        onUnauthorized();
        throw new UnauthorizedError();
      }
      // A network failure here propagates as itself; it is not a lost session.
      const response = await fetch(`${config.apiUrl}${path}`, {
        method: init.method ?? 'GET',
        headers: {
          authorization: `Bearer ${accessToken}`,
          'content-type': 'application/json',
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
      });
      if (response.status === 401) {
        onUnauthorized();
        throw new UnauthorizedError();
      }
      if (!response.ok) throw new ApiError(response.status);
      return (await response.json()) as T;
    },
    [getCredentials, onUnauthorized],
  );
}
