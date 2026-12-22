# Auth0 tenant setup

`post-login.action.ts` is the source of the Auth0 post-login Action. It is unit-tested here
and deployed to the tenant **by hand** (Actions > Library > Build custom > Login / Post Login;
paste the file without the TypeScript types and with `exports.onExecutePostLogin = ...`, then
add it to the Login flow).

What it does:

- Copies the user's roles into the access token claim `https://clinic-care.example/roles`
  (a user with no role gets `['patient']` in the claim only; the Action never assigns roles).
- Challenges for a second factor when the user is a `clinician` or `admin`, or has
  `app_metadata.patient_mfa_enabled === true`. Only `otp` (authenticator app) is ever used.
  A staff user with no authenticator yet is enrolled inside the Auth0 login.

Tenant objects a person must create (not creatable from this repository):

1. An API whose identifier is `AUTH0_AUDIENCE`.
2. A Regular Web Application (web) and a Native application (mobile), both allowed to use
   that API, with their callback and logout URLs.
3. A machine-to-machine application authorised for the Management API with
   `read:users`, `update:users`, `read:authentication_methods`, `create:authentication_methods`,
   `update:authentication_methods`; its id and secret go in `AUTH0_MGMT_CLIENT_ID` and
   `AUTH0_MGMT_CLIENT_SECRET` (environment only, never committed).
4. The roles `patient`, `clinician`, `admin`.
5. Security > Multi-factor Auth: only **One-time Password** enabled, policy **Never**
   (the Action decides when to challenge).
6. Re-publish this Action after every change to it.

API environment: `AUTH0_DOMAIN`, `AUTH0_AUDIENCE`, `AUTH0_ROLES_CLAIM` (optional),
`AUTH0_MGMT_CLIENT_ID`, `AUTH0_MGMT_CLIENT_SECRET`. With the domain or audience unset the
API refuses every non-public request.

## Unverified

`HttpAuth0ManagementClient` (`../mfa/auth0-management.client.ts`) creates a `totp`
authentication method and confirms it with the first code through the Management API. These
two calls could not be checked against Auth0's documentation or a live tenant when written;
verify them first. The fallback is the Guardian enrolment ticket
(`POST /api/v2/guardian/enrollments/ticket`). The service depends only on the abstract
`Auth0ManagementClient`, so its tests do not change.
