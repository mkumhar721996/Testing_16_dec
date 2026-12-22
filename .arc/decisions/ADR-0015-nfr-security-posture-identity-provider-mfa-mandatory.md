---
id: ADR-0015
category: nfr
title: "NFR: security_posture (Identity Provider) \u2014 MFA mandatory for clinicians\
  \ and admins, optional for patients"
status: accepted
superseded_by: null
dimension: security_posture
metric: mfa_policy
threshold: MFA mandatory for clinicians and admins, optional for patients; authenticator
  app is the only second factor; the Common API refuses requests without a valid Auth0
  sign-in
component_id: comp_identity_provider
needs_dedicated_tracking: true
rule: Clinician and admin sign-in requires an authenticator-app second factor, and
  the Common API refuses any request without a valid Auth0 sign-in.
evidence:
- type: work_item
  ref: TESTING-16-DEC-STORY-021
basis: stated
draft_key: nfrs|security_posture|identity provider
---

## Context

Grounded in work item TESTING-16-DEC-STORY-021.

## Decision

**Rule.** Clinician and admin sign-in requires an authenticator-app second factor, and the Common API refuses any request without a valid Auth0 sign-in.

mfa_policy: MFA mandatory for clinicians and admins, optional for patients; authenticator app is the only second factor; the Common API refuses requests without a valid Auth0 sign-in

Applies to Identity Provider.

## Revisit when

The requirement or its threshold changes.

## Evidence

Basis: stated.
- Work item TESTING-16-DEC-STORY-021
