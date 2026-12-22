---
id: ADR-0003
category: component
title: Common API
status: superseded
superseded_by: ADR-0011
component_id: comp_common_api
responsibility: Single shared backend holding the common business logic and data access
  used by both the web and mobile clients.
kind: api_service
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
- type: human
  ref: I want to build Common Web Application for all web and Mobile Applications
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: components|common api
---

## Context

Kept separate because One shared API is what makes the application 'common' to web and mobile clients, so logic is not duplicated per client.

Grounded in the person's words ("I want to build Common Web Application for all web and Mobile Applications").

## Decision

**Rule.** Shared business logic lives only in the Common API; clients contain presentation logic only.

Single shared backend holding the common business logic and data access used by both the web and mobile clients.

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
- Stated by the project owner on 2026-12-17: "I want to build Common Web Application for all web and Mobile Applications"
