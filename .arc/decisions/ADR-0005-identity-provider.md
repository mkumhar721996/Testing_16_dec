---
id: ADR-0005
category: component
title: Identity Provider
status: superseded
superseded_by: ADR-0013
component_id: comp_identity_provider
responsibility: Managed identity provider that signs users in and issues tokens the
  Common API validates; runs on Auth0.
kind: managed_service
split_reason: A provider hosts sign-in; the project neither builds nor runs it.
rule: Users authenticate only through the managed Identity Provider; the Common API
  never stores passwords.
evidence:
- type: human
  ref: 'Accepted: Auth0 (my recommendation; cloud-neutral while hosting is open)'
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: components|identity provider
---

## Context

Kept separate because A provider hosts sign-in; the project neither builds nor runs it.

Grounded in the person's words ("Accepted: Auth0 (my recommendation; cloud-neutral while hosting is open)").

## Decision

**Rule.** Users authenticate only through the managed Identity Provider; the Common API never stores passwords.

Managed identity provider that signs users in and issues tokens the Common API validates; runs on Auth0.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts sign-in; the project neither builds nor runs it).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-17: "Accepted: Auth0 (my recommendation; cloud-neutral while hosting is open)"
