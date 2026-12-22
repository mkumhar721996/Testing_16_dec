---
id: ADR-0011
category: component
title: Common API
status: accepted
superseded_by: null
component_id: comp_common_api
responsibility: Single shared NestJS backend holding the common business logic and
  data access used by both the web and mobile clients; today it serves only a health
  route. Proxy access for a patient's record (TESTING-16-DEC-STORY-026) is deferred
  to a later release and would be enforced here.
kind: api_service
serves:
- TESTING-16-DEC-EPIC-002
- TESTING-16-DEC-EPIC-003
- TESTING-16-DEC-EPIC-004
- TESTING-16-DEC-EPIC-005
- TESTING-16-DEC-EPIC-006
- TESTING-16-DEC-EPIC-007
- TESTING-16-DEC-EPIC-008
- TESTING-16-DEC-STORY-021
- TESTING-16-DEC-STORY-022
- TESTING-16-DEC-STORY-023
- TESTING-16-DEC-STORY-024
- TESTING-16-DEC-STORY-025
- TESTING-16-DEC-STORY-026
split_reason: One shared API is what makes the application 'common' to web and mobile
  clients, so logic is not duplicated per client.
talks_to:
- component_id: comp_relational_database
  interaction: sync
  evidence: 'Accepted: PostgreSQL (my recommendation)'
- component_id: comp_identity_provider
  interaction: sync
  evidence: 'Accepted: Managed identity provider (e.g. Auth0 or Cognito)'
rule: Shared business logic lives only in the Common API; clients contain presentation
  logic only.
evidence:
- type: scan
  ref: apps/api/src/main.ts
- type: work_item
  ref: TESTING-16-DEC-STORY-026
basis: stated
supersedes:
- ADR-0003
draft_key: components|common api
---

## Context

Kept separate because One shared API is what makes the application 'common' to web and mobile clients, so logic is not duplicated per client.

Grounded in the codebase scan (apps/api/src/main.ts), work item TESTING-16-DEC-STORY-026.

Serves: TESTING-16-DEC-EPIC-002, TESTING-16-DEC-EPIC-003, TESTING-16-DEC-EPIC-004, TESTING-16-DEC-EPIC-005, TESTING-16-DEC-EPIC-006, TESTING-16-DEC-EPIC-007, TESTING-16-DEC-EPIC-008, TESTING-16-DEC-STORY-021, TESTING-16-DEC-STORY-022, TESTING-16-DEC-STORY-023, TESTING-16-DEC-STORY-024, TESTING-16-DEC-STORY-025, TESTING-16-DEC-STORY-026.

## Decision

**Rule.** Shared business logic lives only in the Common API; clients contain presentation logic only.

Single shared NestJS backend holding the common business logic and data access used by both the web and mobile clients; today it serves only a health route. Proxy access for a patient's record (TESTING-16-DEC-STORY-026) is deferred to a later release and would be enforced here.

## Talks to

- **Relational Database** (sync) — Accepted: PostgreSQL (my recommendation)
- **Identity Provider** (sync) — Accepted: Managed identity provider (e.g. Auth0 or Cognito)

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (One shared API is what makes the application 'common' to web and mobile clients, so logic is not duplicated per client).

## Evidence

Basis: stated.
- Code: [`apps/api/src/main.ts`](../../apps/api/src/main.ts)
- Work item TESTING-16-DEC-STORY-026
