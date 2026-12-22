# ADR Index

One line per decision — the rule, not the reasoning. Read the full ADR (`.arc/decisions/ADR-NNNN-*.md`) for context and rationale.

## Accepted — binding rules

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0006 | deployment_target | accepted | All components run from containerless local or dev-only environments with no cloud-specific dependency in code. |
| ADR-0007 | integration_surface | accepted | The Common API validates Auth0-issued tokens on every request. |
| ADR-0008 | cross_cutting | accepted | Design for small scale with no availability target; add integrations only through the Common API. |
| ADR-0009 | component | accepted | The Web App reaches all data and business logic only through the Common API. |
| ADR-0010 | component | accepted | The Mobile App reaches all data and business logic only through the Common API. |
| ADR-0011 | component | accepted | Shared business logic lives only in the Common API; clients contain presentation logic only. |
| ADR-0012 | component | accepted | Only the Common API reads or writes the Relational Database. |
| ADR-0013 | component | accepted | Users authenticate only through the managed Identity Provider; the Common API never stores passwords. |
| ADR-0014 | nfr | accepted | Every feature that stores, shows or shares health data complies with both HIPAA and GDPR. |
| ADR-0015 | nfr | accepted | Clinician and admin sign-in requires an authenticator-app second factor, and the Common API refuses any request without a valid Auth0 sign-in. |

## Superseded and retired — not binding

| ADR | Category | Status | Title |
|---|---|---|---|
| ADR-0001 | component | superseded by ADR-0009 | Web App |
| ADR-0002 | component | superseded by ADR-0010 | Mobile App |
| ADR-0003 | component | superseded by ADR-0011 | Common API |
| ADR-0004 | component | superseded by ADR-0012 | Relational Database |
| ADR-0005 | component | superseded by ADR-0013 | Identity Provider |
