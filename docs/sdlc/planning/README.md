# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email-and-password sign-up, sign-in and sign-out for the app; a signed-out visitor sees only the sign-in page, passwords are hashed, and sessions end on sign-out.

Assumptions surfaced: auth uses email+password with session-based login and hashed passwords (bcrypt/argon2); no external auth services required. The app is free with no payment, billing or subscription features.

**Related:** US-001, US-002, US-003, US-004

### EPIC-002 · approved · source: planning:EPIC-002

A signed-in person creates, lists, renames and deletes their own shelves. Shelf names are at most 100 characters and unique per person; duplicates are rejected as 'taken'.

Assumption surfaced: deleting a shelf removes all books on it (cascade delete).

**Related:** US-005, US-006, US-007, US-008

### EPIC-003 · approved · source: planning:EPIC-003

A signed-in person adds, views, edits, moves, marks and deletes books within their own shelves. A shelf's books are listed newest-first with title, author and read status.

Assumptions surfaced: title/author length cap ~255 characters; ordering is by date added (creation time); no read date is tracked.

**Related:** US-009, US-010, US-011, US-012, US-013, US-014

### EPIC-004 · approved · source: planning:EPIC-004

Each shelf holds at most MAX_BOOKS_PER_SHELF books, a single app-wide configurable setting defaulting to 50; the app reports 'shelf is full' when adding or moving a book into a full shelf.

Assumption surfaced: MAX_BOOKS_PER_SHELF is one app-wide value, not configurable per shelf.

**Related:** US-015, US-016

### EPIC-005 · approved · source: planning:EPIC-005

Each person's shelves and books are private; no one can see or change another person's data, and attempts to access another person's shelf or book return not-found.

Assumption surfaced: low-scale personal-use app with no concurrency, bulk-import or high-throughput needs, stored in PostgreSQL with no external services.

**Related:** US-017
<!-- sdlc:auto:end narrative -->
