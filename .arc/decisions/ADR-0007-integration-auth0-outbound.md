---
id: ADR-0007
category: integration_surface
title: 'Integration: Auth0 (outbound)'
status: accepted
superseded_by: null
component_id: comp_common_api
rule: The Common API validates Auth0-issued tokens on every request.
evidence:
- type: human
  ref: 'Accepted: Auth0 (my recommendation; cloud-neutral while hosting is open)'
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: integration_surface|auth0|common api
---

## Context

Grounded in the person's words ("Accepted: Auth0 (my recommendation; cloud-neutral while hosting is open)").

## Decision

**Rule.** The Common API validates Auth0-issued tokens on every request.

Auth0 (outbound)

Applies to Common API.

## Revisit when

The external system or the way this system talks to it changes.

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-17: "Accepted: Auth0 (my recommendation; cloud-neutral while hosting is open)"
