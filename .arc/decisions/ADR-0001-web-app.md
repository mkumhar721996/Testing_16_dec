---
id: ADR-0001
category: component
title: Web App
status: superseded
superseded_by: ADR-0009
component_id: comp_web_app
responsibility: Browser client of the common application, giving web users the shared
  functionality through the Common API.
kind: web_ui
split_reason: A browser client is a different runtime from the mobile client; the
  brief asks for one common application serving web and mobile.
talks_to:
- component_id: comp_common_api
  interaction: sync
  evidence: Common Web Application for all web and Mobile Applications
rule: The Web App reaches all data and business logic only through the Common API.
evidence:
- type: human
  ref: I want to build Common Web Application for all web and Mobile Applications
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: components|web app
---

## Context

Kept separate because A browser client is a different runtime from the mobile client; the brief asks for one common application serving web and mobile.

Grounded in the person's words ("I want to build Common Web Application for all web and Mobile Applications").

## Decision

**Rule.** The Web App reaches all data and business logic only through the Common API.

Browser client of the common application, giving web users the shared functionality through the Common API.

## Talks to

- **Common API** (sync) — Common Web Application for all web and Mobile Applications

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A browser client is a different runtime from the mobile client; the brief asks for one common application serving web and mobile).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-17: "I want to build Common Web Application for all web and Mobile Applications"
