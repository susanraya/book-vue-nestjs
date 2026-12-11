# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Authentication and session foundation: sign-up, sign-in, sign-out, and sign-in-only access for signed-out visitors

Capacity: 20 points · Committed: 18

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Sign up with email and password | 8 | backend-agent | — |
| ↳ US-001-T1 | Task | Add users table migration and User entity | — | backend-agent | — |
| ↳ US-001-T2 | Task | Implement POST /auth/signup endpoint | — | backend-agent | — |
| ↳ US-001-T3 | Task | Build sign-up form UI | — | frontend-agent | — |
| ↳ US-001-T4 | Task | Add sign-up validation and duplicate-email test suite | — | qa-agent | — |
| US-002 | Story | Sign in to my account | 5 | backend-agent | US-001 |
| US-003 | Story | Sign out and end my session | 2 | backend-agent | US-002 |
| US-004 | Story | Signed-out visitors see only the sign-in page | 3 | frontend-agent | US-002, US-003 |

## Sprint 2: Sprint 2

Shelf management (create, list, rename, delete-with-cascade) and the first book-adding capability

Capacity: 20 points · Committed: 19

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-005 | Story | Create a shelf | 5 | backend-agent | US-002 |
| US-006 | Story | View my list of shelves | 3 | frontend-agent | US-005 |
| US-007 | Story | Rename a shelf | 3 | backend-agent | US-005 |
| US-008 | Story | Delete a shelf and its books | 3 | backend-agent | US-005 |
| US-009 | Story | Add a book to a shelf | 5 | backend-agent | US-005 |

## Sprint 3: Sprint 3

Full book management (view, read toggle, edit, move, delete) plus per-shelf capacity enforcement and app-wide configuration

Capacity: 20 points · Committed: 20

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-010 | Story | View a shelf's books newest-first | 3 | frontend-agent | US-009 |
| US-011 | Story | Mark a book read or unread | 2 | frontend-agent | US-009 |
| US-012 | Story | Edit a book's title and author | 3 | frontend-agent | US-009 |
| US-013 | Story | Move a book to another shelf | 5 | backend-agent | US-009, US-006 |
| US-014 | Story | Delete a book | 2 | frontend-agent | US-009 |
| US-015 | Story | Enforce the per-shelf book limit | 3 | backend-agent | US-009, US-013 |
| US-016 | Story | Configure the app-wide shelf capacity | 2 | devops-agent | US-015 |

## Sprint 4: Sprint 4

Data privacy hardening: enforce per-person ownership on every shelf and book endpoint

Capacity: 20 points · Committed: 8

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-017 | Story | Keep each person's data private | 8 | security-agent | US-005, US-009 |
| ↳ US-017-T1 | Task | Add ownership scoping to shelf endpoints | — | security-agent | — |
| ↳ US-017-T2 | Task | Add ownership scoping to book endpoints | — | security-agent | — |
| ↳ US-017-T3 | Task | Add cross-user access regression tests | — | qa-agent | — |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
