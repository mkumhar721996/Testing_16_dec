---
id: ADR-0002
category: component
title: Mobile App
status: superseded
superseded_by: ADR-0010
component_id: comp_mobile_app
responsibility: Mobile client of the common application, giving mobile users the same
  shared functionality through the Common API.
kind: mobile
split_reason: A mobile client is a different runtime from the web client; the brief
  names mobile applications as consumers.
talks_to:
- component_id: comp_common_api
  interaction: sync
  evidence: Common Web Application for all web and Mobile Applications
rule: The Mobile App reaches all data and business logic only through the Common API.
evidence:
- type: human
  ref: I want to build Common Web Application for all web and Mobile Applications
  by: the project owner
  date: '2026-12-17'
basis: stated
draft_key: components|mobile app
---

## Context

Kept separate because A mobile client is a different runtime from the web client; the brief names mobile applications as consumers.

Grounded in the person's words ("I want to build Common Web Application for all web and Mobile Applications").

## Decision

**Rule.** The Mobile App reaches all data and business logic only through the Common API.

Mobile client of the common application, giving mobile users the same shared functionality through the Common API.

## Talks to

- **Common API** (sync) — Common Web Application for all web and Mobile Applications

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A mobile client is a different runtime from the web client; the brief names mobile applications as consumers).

## Evidence

Basis: stated.
- Stated by the project owner on 2026-12-17: "I want to build Common Web Application for all web and Mobile Applications"
