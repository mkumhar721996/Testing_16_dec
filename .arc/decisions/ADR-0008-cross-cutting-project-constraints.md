---
id: ADR-0008
category: cross_cutting
title: 'Cross-cutting: Project constraints'
status: accepted
superseded_by: null
component_id: null
rule: Design for small scale with no availability target; add integrations only through
  the Common API.
decision: 'No third-party integrations beyond the managed identity provider.

  Small scale expected.

  No uptime or availability target.'
evidence:
- type: human
  ref: 'Accepted: None for now; small scale, no uptime target'
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: cross_cutting_concerns|project constraints
---

## Context

Grounded in the person's words ("Accepted: None for now; small scale, no uptime target").

## Decision

**Rule.** Design for small scale with no availability target; add integrations only through the Common API.

No third-party integrations beyond the managed identity provider.
Small scale expected.
No uptime or availability target.

## Revisit when

What this decision rests on, named under Evidence, changes.

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-17: "Accepted: None for now; small scale, no uptime target"
