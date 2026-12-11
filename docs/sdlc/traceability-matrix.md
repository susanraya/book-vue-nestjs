# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign up with email and password | US-001, US-001-T1, US-001-T2, US-001-T3, US-001-T4 | 1 | POST /auth/signup, api, db, spa, users | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-002 | EPIC-001 | Sign in to my account | US-002 | 1 | GET /me, POST /auth/login, api, db, sessions, spa, users | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-003 | EPIC-001 | Sign out and end my session | US-003 | 1 | POST /auth/logout, api, sessions, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-004 | EPIC-001 | Signed-out visitors see only the sign-in page | US-004 | 1 | GET /me, api, sessions, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-005 | EPIC-002 | Create a shelf | US-005 | 2 | POST /shelves, api, db, shelves, spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-006 | EPIC-002 | View my list of shelves | US-006 | 2 | GET /shelves, api, shelves, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-002 | Rename a shelf | US-007 | 2 | PATCH /shelves/{shelfId}, api, shelves, spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-008 | EPIC-002 | Delete a shelf and its books | US-008 | 2 | DELETE /shelves/{shelfId}, api, books, shelves, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-009 | EPIC-003 | Add a book to a shelf | US-009 | 2 | POST /shelves/{shelfId}/books, api, books, db, shelves, spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-010 | EPIC-003 | View a shelf's books newest-first | US-010 | 3 | GET /shelves/{shelfId}/books, api, books, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-011 | EPIC-003 | Mark a book read or unread | US-011 | 3 | PATCH /books/{bookId}, api, books, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-012 | EPIC-003 | Edit a book's title and author | US-012 | 3 | PATCH /books/{bookId}, api, books, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-013 | EPIC-003 | Move a book to another shelf | US-013 | 3 | PATCH /books/{bookId}, api, books, shelves, spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-014 | EPIC-003 | Delete a book | US-014 | 3 | DELETE /books/{bookId}, api, books, spa | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-015 | EPIC-004 | Enforce the per-shelf book limit | US-015 | 3 | PATCH /books/{bookId}, POST /shelves/{shelfId}/books, api, books, shelves | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-016 | EPIC-004 | Configure the app-wide shelf capacity | US-016 | 3 | api | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-017 | EPIC-005 | Keep each person's data private | US-017, US-017-T1, US-017-T2, US-017-T3 | 4 | DELETE /books/{bookId}, DELETE /shelves/{shelfId}, GET /shelves, GET /shelves/{shelfId}/books, PATCH /books/{bookId}, PATCH /shelves/{shelfId}, api, books, db, shelves, users | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
<!-- sdlc:auto:end matrix -->
