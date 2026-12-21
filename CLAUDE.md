<!-- arc:generated facts=f8a434884095ff1f template=4 -->

<!-- arc:generated:start section=commands hash=ad580ab194b2 -->
# Commands
- Setup (runs on every sync): `(cd apps/api && pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile) && (cd apps/mobile && pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile) && (cd apps/web && pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile)`
- Test: `(cd apps/api && pnpm run test) && (cd apps/mobile && pnpm run test) && (cd apps/web && pnpm run test)`
- Quick check while working: `(cd apps/api && pnpm run typecheck && pnpm run test) && (cd apps/mobile && pnpm run typecheck && pnpm run test) && (cd apps/web && pnpm run typecheck && pnpm run test)`
- Build: `(cd apps/api && pnpm run build) && (cd apps/mobile && pnpm run build) && (cd apps/web && pnpm run build)`
<!-- arc:generated:end -->

<!-- arc:generated:start section=definition-of-done hash=13140f2f7331 -->
# Definition of done
- `(cd apps/api && pnpm run typecheck && pnpm run test) && (cd apps/mobile && pnpm run typecheck && pnpm run test) && (cd apps/web && pnpm run typecheck && pnpm run test)` and `(cd apps/api && pnpm run test) && (cd apps/mobile && pnpm run test) && (cd apps/web && pnpm run test)` pass.
- The change follows the binding rules in `.arc/decisions/ADR-INDEX.md`.
<!-- arc:generated:end -->

# Conventions
<!-- Only rules that differ from the default, each a sentence a reviewer can check. -->
- Web App code in `apps/web` reaches data and business logic only through the Common API, never directly.
- Mobile App code in `apps/mobile` reaches data and business logic only through the Common API.
- Shared business logic lives in `apps/api`; `apps/web` and `apps/mobile` hold presentation logic only.
- Only `apps/api` reads or writes the Relational Database; no other component opens a database connection.
- `apps/api` never stores passwords; user authentication goes through the managed Identity Provider (Auth0).
- `apps/api` validates Auth0-issued tokens on every request, including new routes.
- UI work follows design-system/UI-GUIDELINES.md.
- No cloud-specific dependency in code in `apps/api`, `apps/web` or `apps/mobile`; each must run locally without one.

# Gotchas
<!-- Misleading code, generated files, env vars, steps that must run in order. -->

<!-- arc:generated:start section=architecture hash=ad2aad2e5bb2 -->
# Architecture
- comp_common_api (api_service) -> `apps/api` -> Shared business logic lives only in the Common API; clients contain presentation logic only. -> ADR-0003; calls Auth0, Identity Provider, Relational Database, auth0, comp_identity_provider, comp_relational_database
- comp_identity_provider (managed_service) -> Users authenticate only through the managed Identity Provider; the Common API never stores passwords. -> ADR-0005
- comp_mobile_app (mobile) -> `apps/mobile` -> The Mobile App reaches all data and business logic only through the Common API. -> ADR-0002; calls Common API, comp_common_api
- comp_relational_database (infrastructure) -> Only the Common API reads or writes the Relational Database. -> ADR-0004
- comp_web_app (web_ui) -> `apps/web` -> The Web App reaches all data and business logic only through the Common API. -> ADR-0001; calls Common API, comp_common_api
<!-- arc:generated:end -->

<!-- arc:generated:start section=cross-repo-contract hash=bd4ebc4e97be -->
# Cross-repo contract
- No call between this repository and another repository of the project is recorded in the system model.
<!-- arc:generated:end -->

<!-- arc:generated:start section=test-layout hash=372f0bbfa3cb -->
# Test layout
- `apps/api/test`: 2 test files
- `apps/web`: 2 test files
- `apps/api`: 1 test file
- `apps/mobile/__tests__`: 1 test file
- `apps/web/src/test`: 1 test file
<!-- arc:generated:end -->

<!-- arc:generated:start section=pointers hash=a234bfb717c1 -->
# Pointers
- Decisions (the binding rules): `.arc/decisions/ADR-INDEX.md`
- Commands and components: `.arc/config/setup.yaml`
- UI guidelines: `design-system/UI-GUIDELINES.md`
<!-- arc:generated:end -->
