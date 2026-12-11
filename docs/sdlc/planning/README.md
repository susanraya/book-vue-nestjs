# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Covers email-and-password sign-up, sign-in and sign-out, with signed-out visitors restricted to the sign-in page. Passwords are stored hashed and sessions end cleanly on sign-out.

Assumptions surfaced: auth uses email+password with session-based login and hashed passwords (bcrypt/argon2), no external auth services required; the app is free with no payment, billing or subscription features.

**Related:** US-001, US-002, US-003, US-004

### EPIC-002 · approved · source: planning:EPIC-002

Covers creating, listing, renaming and deleting a signed-in person's own shelves. Shelf names are capped at 100 characters and must be unique per person, with duplicates rejected as 'taken'.

Assumption surfaced: deleting a shelf cascades to delete all books on it.

**Related:** US-005, US-006, US-007, US-008

### EPIC-003 · approved · source: planning:EPIC-003

Covers adding, viewing, editing, moving, read/unread toggling and deleting books within a person's own shelves. Shelf book lists show title, author and read status, ordered newest-first.

Assumptions surfaced: title/author length cap of ~255 characters; ordering is by date added (creation time); no read date is tracked for the read/unread toggle.

**Related:** US-009, US-010, US-011, US-012, US-013, US-014

### EPIC-004 · approved · source: planning:EPIC-004

Covers enforcing a per-shelf book limit (MAX_BOOKS_PER_SHELF, default 50) on both add and move operations, reporting 'shelf is full' when exceeded. The limit is a single app-wide configurable setting, not per-shelf.

Assumption surfaced: MAX_BOOKS_PER_SHELF is one app-wide value, not configurable per shelf.

**Related:** US-015, US-016

### EPIC-005 · approved · source: planning:EPIC-005

Covers ensuring each person's shelves and books are visible and editable only by that person, with attempts to access another person's data returning not-found.

Assumption surfaced: low-scale personal-use app with no concurrency, bulk-import or high-throughput needs; data stored in PostgreSQL with no external services.

**Related:** US-017

### PLAN-SPRINT-1 · approved · source: planning:Sprint 1

Sprint 1 targets the authentication and session foundation: sign-up, sign-in, sign-out, and restricting signed-out visitors to the sign-in page.

Goal: 'Authentication and session foundation: sign-up, sign-in, sign-out, and sign-in-only access for signed-out visitors'. Capacity: 30 points. Part of approved plan version 1. Specific item-to-sprint assignment beyond this goal statement is not given in the input.

**Related:** EPIC-001

### PLAN-SPRINT-2 · approved · source: planning:Sprint 2

Sprint 2 targets shelf management (create, list, rename, delete-with-cascade) plus the first book-adding capability.

Goal: 'Shelf management (create, list, rename, delete-with-cascade) and the first book-adding capability'. Capacity: 30 points. Part of approved plan version 1. Specific item-to-sprint assignment beyond this goal statement is not given in the input.

**Related:** EPIC-002, US-009
<!-- sdlc:auto:end narrative -->
