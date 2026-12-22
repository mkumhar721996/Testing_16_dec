---
id: ADR-0010
category: component
title: Mobile App
status: accepted
superseded_by: null
component_id: comp_mobile_app
responsibility: Mobile client of the common application (React Native), giving mobile
  users the same shared functionality through the Common API.
kind: mobile
serves:
- TESTING-16-DEC-EPIC-002
- TESTING-16-DEC-EPIC-003
- TESTING-16-DEC-EPIC-004
- TESTING-16-DEC-EPIC-005
- TESTING-16-DEC-EPIC-006
- TESTING-16-DEC-EPIC-007
- TESTING-16-DEC-EPIC-008
- TESTING-16-DEC-STORY-021
split_reason: A mobile client is a different runtime from the web client; the brief
  names mobile applications as consumers.
talks_to:
- component_id: comp_common_api
  interaction: sync
  evidence: Common Web Application for all web and Mobile Applications
rule: The Mobile App reaches all data and business logic only through the Common API.
evidence:
- type: scan
  ref: apps/mobile/index.js
- type: scan
  ref: apps/mobile/package.json
basis: derived
supersedes:
- ADR-0002
draft_key: components|mobile app
---

## Context

Kept separate because A mobile client is a different runtime from the web client; the brief names mobile applications as consumers.

Grounded in the codebase scan (apps/mobile/index.js), the codebase scan (apps/mobile/package.json).

Serves: TESTING-16-DEC-EPIC-002, TESTING-16-DEC-EPIC-003, TESTING-16-DEC-EPIC-004, TESTING-16-DEC-EPIC-005, TESTING-16-DEC-EPIC-006, TESTING-16-DEC-EPIC-007, TESTING-16-DEC-EPIC-008, TESTING-16-DEC-STORY-021.

## Decision

**Rule.** The Mobile App reaches all data and business logic only through the Common API.

Mobile client of the common application (React Native), giving mobile users the same shared functionality through the Common API.

## Talks to

- **Common API** (sync) — Common Web Application for all web and Mobile Applications

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A mobile client is a different runtime from the web client; the brief names mobile applications as consumers).

## Evidence

Basis: derived.
- Code: [`apps/mobile/index.js`](../../apps/mobile/index.js)
- Code: [`apps/mobile/package.json`](../../apps/mobile/package.json)
