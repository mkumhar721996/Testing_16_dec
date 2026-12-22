---
id: ADR-0009
category: component
title: Web App
status: accepted
superseded_by: null
component_id: comp_web_app
responsibility: Browser client of the common application (React), giving web users
  the shared functionality through the Common API.
kind: web_ui
serves:
- TESTING-16-DEC-EPIC-002
- TESTING-16-DEC-EPIC-003
- TESTING-16-DEC-EPIC-004
- TESTING-16-DEC-EPIC-005
- TESTING-16-DEC-EPIC-006
- TESTING-16-DEC-EPIC-007
- TESTING-16-DEC-EPIC-008
- TESTING-16-DEC-STORY-021
split_reason: A browser client is a different runtime from the mobile client; the
  brief asks for one common application serving web and mobile.
talks_to:
- component_id: comp_common_api
  interaction: sync
  evidence: Common Web Application for all web and Mobile Applications
rule: The Web App reaches all data and business logic only through the Common API.
evidence:
- type: scan
  ref: apps/web/index.html
- type: scan
  ref: apps/web/package.json
basis: derived
supersedes:
- ADR-0001
draft_key: components|web app
---

## Context

Kept separate because A browser client is a different runtime from the mobile client; the brief asks for one common application serving web and mobile.

Grounded in the codebase scan (apps/web/index.html), the codebase scan (apps/web/package.json).

Serves: TESTING-16-DEC-EPIC-002, TESTING-16-DEC-EPIC-003, TESTING-16-DEC-EPIC-004, TESTING-16-DEC-EPIC-005, TESTING-16-DEC-EPIC-006, TESTING-16-DEC-EPIC-007, TESTING-16-DEC-EPIC-008, TESTING-16-DEC-STORY-021.

## Decision

**Rule.** The Web App reaches all data and business logic only through the Common API.

Browser client of the common application (React), giving web users the shared functionality through the Common API.

## Talks to

- **Common API** (sync) — Common Web Application for all web and Mobile Applications

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A browser client is a different runtime from the mobile client; the brief asks for one common application serving web and mobile).

## Evidence

Basis: derived.
- Code: [`apps/web/index.html`](../../apps/web/index.html)
- Code: [`apps/web/package.json`](../../apps/web/package.json)
