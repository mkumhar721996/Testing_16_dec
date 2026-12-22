---
id: ADR-0004
category: component
title: Relational Database
status: superseded
superseded_by: ADR-0012
component_id: comp_relational_database
responsibility: Primary datastore owned by the Common API; runs on PostgreSQL.
kind: infrastructure
split_reason: A backing database the project runs rather than builds; the Common API
  centralizes all data access.
rule: Only the Common API reads or writes the Relational Database.
evidence:
- type: human
  ref: 'Accepted: PostgreSQL (my recommendation)'
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: components|relational database
---

## Context

Kept separate because A backing database the project runs rather than builds; the Common API centralizes all data access.

Grounded in the person's words ("Accepted: PostgreSQL (my recommendation)").

## Decision

**Rule.** Only the Common API reads or writes the Relational Database.

Primary datastore owned by the Common API; runs on PostgreSQL.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A backing database the project runs rather than builds; the Common API centralizes all data access).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-17: "Accepted: PostgreSQL (my recommendation)"
