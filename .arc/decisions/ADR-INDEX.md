# ADR Index

One line per decision — the rule, not the reasoning. Read the full ADR (`.arc/decisions/ADR-NNNN-*.md`) for context and rationale.

## Accepted — binding rules

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0001 | component | accepted | The Web App reaches all data and business logic only through the Common API. |
| ADR-0002 | component | accepted | The Mobile App reaches all data and business logic only through the Common API. |
| ADR-0003 | component | accepted | Shared business logic lives only in the Common API; clients contain presentation logic only. |
| ADR-0004 | component | accepted | Only the Common API reads or writes the Relational Database. |
| ADR-0005 | component | accepted | Users authenticate only through the managed Identity Provider; the Common API never stores passwords. |
| ADR-0006 | deployment_target | accepted | All components run from containerless local or dev-only environments with no cloud-specific dependency in code. |
| ADR-0007 | integration_surface | accepted | The Common API validates Auth0-issued tokens on every request. |
| ADR-0008 | cross_cutting | accepted | Design for small scale with no availability target; add integrations only through the Common API. |
