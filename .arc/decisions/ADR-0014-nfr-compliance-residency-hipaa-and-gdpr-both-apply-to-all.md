---
id: ADR-0014
category: nfr
title: "NFR: compliance_residency \u2014 HIPAA and GDPR both apply to all health data\
  \ handling"
status: accepted
superseded_by: null
dimension: compliance_residency
metric: compliance_standard
threshold: HIPAA and GDPR both apply to all health data handling; data residency location
  not yet stated
component_id: null
needs_dedicated_tracking: true
rule: Every feature that stores, shows or shares health data complies with both HIPAA
  and GDPR.
evidence:
- type: work_item
  ref: TESTING-16-DEC-EPIC-002
- type: work_item
  ref: TESTING-16-DEC-STORY-023
basis: stated
scope:
- comp_common_api
- comp_relational_database
enforcement:
  mode: judge
  how: Reviewers check that health-data reads go through the Common API's access checks
    and that stored data lives only in the Relational Database.
draft_key: nfrs|compliance_residency|
---

## Context

Grounded in work item TESTING-16-DEC-EPIC-002, work item TESTING-16-DEC-STORY-023.

## Decision

**Rule.** Every feature that stores, shows or shares health data complies with both HIPAA and GDPR.

compliance_standard: HIPAA and GDPR both apply to all health data handling; data residency location not yet stated

## Enforcement

judge — Reviewers check that health-data reads go through the Common API's access checks and that stored data lives only in the Relational Database.

## Revisit when

The requirement or its threshold changes.

## Evidence

Basis: stated.
- Work item TESTING-16-DEC-EPIC-002
- Work item TESTING-16-DEC-STORY-023
