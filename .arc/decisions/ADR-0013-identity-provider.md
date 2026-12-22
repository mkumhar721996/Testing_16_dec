---
id: ADR-0013
category: component
title: Identity Provider
status: accepted
superseded_by: null
component_id: comp_identity_provider
responsibility: Managed identity provider (Auth0) that handles sign-up, sign-in and
  MFA (authenticator app only) and issues tokens the Common API validates.
kind: managed_service
serves:
- TESTING-16-DEC-EPIC-002
- TESTING-16-DEC-STORY-021
- TESTING-16-DEC-STORY-022
split_reason: A provider hosts sign-in; the project neither builds nor runs it.
rule: Users authenticate only through the managed Identity Provider; the Common API
  never stores passwords.
evidence:
- type: work_item
  ref: TESTING-16-DEC-STORY-021
basis: stated
supersedes:
- ADR-0005
draft_key: components|identity provider
---

## Context

Kept separate because A provider hosts sign-in; the project neither builds nor runs it.

Grounded in work item TESTING-16-DEC-STORY-021.

Serves: TESTING-16-DEC-EPIC-002, TESTING-16-DEC-STORY-021, TESTING-16-DEC-STORY-022.

## Decision

**Rule.** Users authenticate only through the managed Identity Provider; the Common API never stores passwords.

Managed identity provider (Auth0) that handles sign-up, sign-in and MFA (authenticator app only) and issues tokens the Common API validates.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts sign-in; the project neither builds nor runs it).

## Evidence

Basis: stated.
- Work item TESTING-16-DEC-STORY-021
