---
id: ADR-0012
category: component
title: Relational Database
status: accepted
superseded_by: null
component_id: comp_relational_database
responsibility: Primary datastore owned by the Common API; runs on PostgreSQL. No
  code connects to it yet.
kind: infrastructure
serves:
- TESTING-16-DEC-STORY-024
- TESTING-16-DEC-STORY-025
split_reason: A backing database the project runs rather than builds; the Common API
  centralizes all data access.
rule: Only the Common API reads or writes the Relational Database.
evidence:
- type: human
  ref: 'Accepted: PostgreSQL (my recommendation)'
  by: the project owner
  date: '2026-12-22'
basis: stated
supersedes:
- ADR-0004
draft_key: components|relational database
---

## Context

Kept separate because A backing database the project runs rather than builds; the Common API centralizes all data access.

Grounded in the person's words ("Accepted: PostgreSQL (my recommendation)").

Serves: TESTING-16-DEC-STORY-024, TESTING-16-DEC-STORY-025.

## Decision

**Rule.** Only the Common API reads or writes the Relational Database.

Primary datastore owned by the Common API; runs on PostgreSQL. No code connects to it yet.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A backing database the project runs rather than builds; the Common API centralizes all data access).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-22: "Accepted: PostgreSQL (my recommendation)"
