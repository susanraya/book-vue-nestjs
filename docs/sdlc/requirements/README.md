# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-STACK · approved · source: requirements:technology stack

Product owner approved an exact technology stack: NestJS backend, Vue 3 frontend, PostgreSQL 16 database, hosted on AWS. No substitutions permitted.

- Backend: NestJS 11
- Frontend: Vue 3
- Database: PostgreSQL 16 -- chosen because the data model is a handful of simple related tables (people, shelves, books) with clear integrity rules (unique shelf name per person, max books per shelf) that PostgreSQL enforces reliably; already confirmed as the store.
- Cloud: AWS -- rationale given: a single small web app with one PostgreSQL database needs very little, and AWS can run that cheaply while leaving room to grow; it was the only cloud option offered and is sufficient for low, personal-use scale.

### REQ-SERVICES · approved · source: requirements:capabilities in scope

The approved capability list for the app: account sign-up/in/out, private per-person shelves and books, shelf CRUD with uniqueness rules, book CRUD with read/unread toggle, book moves between shelves, and an app-wide shelf capacity setting.

In-scope capabilities: email/password sign-up, sign-in, sign-out; sign-in page as the only view for signed-out visitors; private shelves/books per person (other people's data returns not-found); create a shelf with a per-person-unique name (max 100 chars); add a book with required title and author to a shelf; list a person's shelves; view a shelf's books newest-first with title, author, read status; mark a book read/unread; rename a shelf (same uniqueness/length rules); edit a book's title and author; move a book to another shelf; delete a book; delete a shelf (cascades to its books); per-shelf book limit with a 'shelf is full' message; session-cookie login with hashed passwords (bcrypt/argon2); free app, no billing; app-wide MAX_BOOKS_PER_SHELF setting (default 50); read status is a simple toggle with no read date; books ordered newest-first by date added; title/author length cap of ~255 characters.

**Related:** REQ-FEAT-AUTH, REQ-FEAT-SHELVES, REQ-FEAT-BOOKS, REQ-FEAT-CAPACITY

### REQ-SCOPE · approved · source: requirements:scope

Delivery scope is 'lightweight', requirements version 1, approved. Email/notifications, payments, and file uploads (e.g. book cover images) are explicitly excluded.

Delivery scope: lightweight. Requirements version: 1. Status: approved. Out of scope -- not to be designed or built: email/notifications, payments, file uploads (including book cover images).

### REQ-FEAT-AUTH · approved · source: requirements:Sign-in & accounts

Email/password account sign-up, sign-in, and sign-out, with signed-out visitors restricted to the sign-in/sign-up views.

- Sign up with email and password: a signed-out visitor creates an account with email + password; rejected if email already registered, or if email/password missing or email malformed (validation message shown).
- Sign in: a registered person signs in with email and password to reach their shelves/books; correct details establish a signed-in session.
- Sign out: ends the session and returns the person to the sign-in page.
- Only sign-in shown when signed out: a signed-out visitor is restricted to sign-in/sign-up views; any request for a shelf, book, or management view is replaced by the sign-in page.

**Related:** NFR-001, NFR-002, NFR-003

### REQ-FEAT-SHELVES · approved · source: requirements:Your shelves

Signed-in people can create, list, rename, and delete their own shelves, with name uniqueness and length rules enforced.

- Create a shelf: name up to 100 characters, unique among the person's own shelves; empty, too-long, or duplicate name rejected with a message.
- View list of shelves: shows only the person's own shelves by name; empty state invites shelf creation when none exist.
- Rename a shelf: same 100-character/uniqueness rules as creation; empty, too-long, or duplicate name rejected.
- Delete a shelf and its books: deletes the shelf and all books on it; neither appears in the account afterward.

**Related:** NFR-004

### REQ-FEAT-BOOKS · approved · source: requirements:Books on a shelf

Signed-in people can add, view, edit, move, mark read/unread, and delete books on their own shelves.

- Add a book: required title and author (each up to 255 characters) added to a shelf, appears at top of the shelf's list; missing or over-length values rejected with a validation message.
- View a shelf's books newest-first: ordered by date added, newest first, showing title, author, read status; empty shelf shows an empty state.
- Mark a book read or unread: simple toggle, no read date recorded.
- Edit a book's title and author: new non-empty values up to 255 characters each; clearing a field or exceeding the limit is rejected.
- Move a book to another shelf: rejected with 'shelf is full' message if target shelf is at capacity.
- Delete a book: removed and no longer appears on the shelf.

**Related:** NFR-004, REQ-FEAT-CAPACITY

### REQ-FEAT-CAPACITY · approved · source: requirements:Shelf capacity

Each shelf is capped by a single app-wide configurable setting, MAX_BOOKS_PER_SHELF (default 50), enforced on add and move.

- Enforce per-shelf book limit: adding or moving a book into an already-full shelf is rejected with a 'shelf is full' message.
- Set the app-wide shelf capacity: MAX_BOOKS_PER_SHELF is a single app-wide setting, default 50; when changed, every shelf across the app enforces the new value.

**Related:** NFR-006

### NFR-001 · approved · source: requirements:NFR-001

[security] Passwords must be stored only as bcrypt/argon2 hashes, never in plain text.

Each person's password is stored only in hashed form using bcrypt or argon2 and is never kept in plain text, so credentials cannot be read even by someone with database access.

**Related:** REQ-FEAT-AUTH

### NFR-002 · approved · source: requirements:NFR-002

[security] Sessions must end on sign-out and on expiry, blocking further access to shelves/books.

Signing out ends the session and returns the person to the sign-in page. Any action attempted without a valid session (including an expired one) is refused and sent back to the sign-in page.

**Related:** REQ-FEAT-AUTH

### NFR-003 · approved · source: requirements:NFR-003

[security] A failed sign-in must show one generic failure message, not revealing which field was wrong.

A failed sign-in shows a single generic failure message that does not reveal whether the email address or the password was the one that was wrong.

**Related:** REQ-FEAT-AUTH

### NFR-004 · approved · source: requirements:NFR-004

[privacy] Each person's shelves and books must be visible/editable only by that person; others' data returns not-found.

A person's shelves and books are visible and editable only by that person; any attempt to view or change another person's shelf or book returns not-found and reveals no detail of the other person's data.

**Related:** REQ-FEAT-SHELVES, REQ-FEAT-BOOKS

### NFR-005 · approved · source: requirements:NFR-005

[scalability] App is sized for low-volume personal use; no concurrency control, bulk import, or high-throughput handling required.

The app is sized for personal, low-volume use by a modest number of individual users each with their own private data, with no concurrency control, bulk import or high-throughput handling required.

### NFR-006 · approved · source: requirements:NFR-006

[maintainability] Shelf capacity is a single app-wide setting changeable without code changes.

The maximum number of books per shelf is a single app-wide setting (default 50) that applies to every shelf and can be changed for the whole app without any code changes. Target: default 50 books per shelf.

**Related:** REQ-FEAT-CAPACITY
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-11

**Capabilities in scope:** Email and password sign-up, sign-in and sign-out, Sign-in page as the only view for a signed-out visitor, Private shelves and books per person (another person's data returns not-found), Create a shelf with a name unique per person (max 100 characters), Add a book with required title and author to one of your shelves, List of a person's shelves, View a shelf's books newest-first with title, author and read status, Mark a book read or unread, Rename a shelf (same uniqueness and 100-character rules), Edit a book's title and author, Move a book to another shelf, Delete a book, Delete a shelf and cascade-remove its books, Per-shelf book limit with a 'shelf is full' message, Session-cookie login with hashed passwords (bcrypt/argon2), Free app with no billing or subscription, App-wide shelf capacity setting (MAX_BOOKS_PER_SHELF, default 50), Read status as a simple read/unread toggle with no read date, Books ordered newest-first by the date they were added, Title and author length cap of around 255 characters

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | NestJS | — |
| cloud | AWS | A single small web app with one PostgreSQL database needs very little, and AWS can run exactly that cheaply while leaving room to grow if more people start using it. It is the only cloud option offered and is more than sufficient for your low, personal-use scale. |
| database | PostgreSQL | Your data is a handful of simple, related tables — people, their shelves, and the books on them — with clear rules like 'shelf names are unique per person' and 'at most 50 books per shelf'. PostgreSQL enforces exactly these uniqueness and relationship rules reliably, and you already confirmed it as the store. |
| frontend | Vue | — |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Authentication and Session Security

Email-and-password sign-up, sign-in and sign-out for the personal bookshelf app. A signed-out visitor sees only the sign-in page. Passwords are stored hashed and sessions end on sign-out. Assumption: auth uses email+password with session-based login and hashed passwords (bcrypt/argon2); no external auth services are required. Assumption: the app is free with no payment, billing or subscription features.

### US-001: Sign up with email and password

**Priority:** critical

> As a new visitor, I want to create an account with my email address and a password, so that I can start managing my own private bookshelf.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am a signed-out visitor on the sign-up form | I submit a valid, not-yet-registered email address and a password such as <choose-a-password> | my account is created, my password is stored only in hashed form (never in plain text), and I am signed in or directed to the sign-in page |
| AC-002 | an account already exists for the email address I enter | I submit the sign-up form with that email | the account is not created and I am told the email address is already registered |
| AC-003 | I am on the sign-up form | I submit with the email or password missing or the email malformed | the account is not created and I am shown a validation message indicating what is required |

### US-002: Sign in to my account

**Priority:** critical

> As a registered person, I want to sign in with my email and password, so that I can access my shelves and books.

| ID | Given | When | Then |
|---|---|---|---|
| AC-004 | I have a registered account | I submit my correct email and password | I am signed in and a session is established that lets me reach my shelves and books |
| AC-005 | I am on the sign-in page | I submit an email that is not registered or an incorrect password | I am not signed in and I am shown a generic sign-in failure message that does not reveal which field was wrong |

### US-003: Sign out and end my session

**Priority:** high

> As a signed-in person, I want to sign out, so that my session ends and no one using my device afterwards can reach my shelves.

| ID | Given | When | Then |
|---|---|---|---|
| AC-006 | I am signed in | I sign out | my session ends and I am returned to the sign-in page |
| AC-007 | I have just signed out | I try to reach a shelf or book view without signing in again | I am not granted access and I am shown the sign-in page |

### US-004: Signed-out visitors see only the sign-in page

**Priority:** high

> As a signed-out visitor, I want to be restricted to the sign-in (and sign-up) view, so that no bookshelf data is exposed before I authenticate.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | I am not signed in | I request any shelf, book, or management view | I am not shown that view and I am presented with the sign-in page instead |
| AC-009 | my session has expired | I attempt an action that requires being signed in | the action is refused and I am returned to the sign-in page |

## EPIC-002: Shelf Management

A signed-in person creates, lists, renames and deletes their own shelves. Shelf names are at most 100 characters and unique per person; duplicates are rejected as 'taken'. Deleting a shelf cascades to delete its books. Assumption (surfaced): deleting a shelf removes all books on it.

### US-005: Create a shelf

**Priority:** critical

> As a signed-in person, I want to create a shelf with a name, so that I can organise my books into collections.

| ID | Given | When | Then |
|---|---|---|---|
| AC-010 | I am signed in and have no shelf named 'To Read' | I create a shelf named 'To Read' (100 characters or fewer) | the shelf is created and appears in my list of shelves |
| AC-011 | I already have a shelf named 'To Read' | I try to create another shelf named 'To Read' | the shelf is not created and I am told the name is taken |
| AC-012 | I am creating a shelf | I submit an empty name or a name longer than 100 characters | the shelf is not created and I am shown a validation message about the name requirement |

### US-006: View my list of shelves

**Priority:** high

> As a signed-in person, I want to see a list of my shelves, so that I can choose which shelf to open.

| ID | Given | When | Then |
|---|---|---|---|
| AC-013 | I am signed in and have one or more shelves | I open my shelves view | I see a list of only my own shelves by name |
| AC-014 | I am signed in and have no shelves yet | I open my shelves view | I see an empty state inviting me to create a shelf and no other person's shelves |

### US-007: Rename a shelf

**Priority:** medium

> As a signed-in person, I want to rename one of my shelves, so that I can correct or update its name.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | I own a shelf and have no other shelf named 'Favourites' | I rename the shelf to 'Favourites' (100 characters or fewer) | the shelf's name is updated and shown in my list |
| AC-016 | I already have another shelf named 'Favourites' | I rename a shelf to 'Favourites' | the rename is rejected and I am told the name is taken |
| AC-017 | I am renaming a shelf | I submit an empty name or a name longer than 100 characters | the rename is rejected and I am shown a validation message about the name requirement |

### US-008: Delete a shelf and its books

**Priority:** medium

> As a signed-in person, I want to delete one of my shelves, so that I can remove collections I no longer want.

| ID | Given | When | Then |
|---|---|---|---|
| AC-018 | I own a shelf that contains books | I delete the shelf | the shelf and all books on it are removed and no longer appear anywhere in my account |
| AC-019 | I have deleted a shelf | I view my list of shelves | the deleted shelf is no longer listed |

## EPIC-003: Book Management

A signed-in person adds, views, edits, moves, marks and deletes books within their own shelves. Books require a title and author (length cap around 255 characters). A shelf's books are listed newest-first showing title, author and read status. Read status is a simple read/unread toggle with no read date. Assumptions surfaced: title/author length cap ~255 characters; ordering is by date added (creation time); no read date is tracked.

### US-009: Add a book to a shelf

**Priority:** critical

> As a signed-in person, I want to add a book with a title and author to one of my shelves, so that I can record the books in my collection.

| ID | Given | When | Then |
|---|---|---|---|
| AC-020 | I own a shelf that is not full | I add a book with a title and an author (each 255 characters or fewer) | the book is added to that shelf and appears at the top of the shelf's book list |
| AC-021 | I am adding a book | I submit without a title or without an author | the book is not added and I am shown a validation message that both title and author are required |
| AC-022 | I am adding a book and submit a title or author longer than 255 characters | I save the book | the book is not added and I am shown a validation message about the length limit |

### US-010: View a shelf's books newest-first

**Priority:** high

> As a signed-in person, I want to view the books on one of my shelves newest-first, so that I can see what the shelf contains with the most recently added first.

| ID | Given | When | Then |
|---|---|---|---|
| AC-023 | I own a shelf with several books added at different times | I open the shelf | its books are listed ordered newest-first by the date they were added, each showing title, author and read status |
| AC-024 | I own a shelf with no books | I open the shelf | I see an empty state indicating the shelf has no books yet |

### US-011: Mark a book read or unread

**Priority:** medium

> As a signed-in person, I want to toggle a book between read and unread, so that I can track which books I have finished.

| ID | Given | When | Then |
|---|---|---|---|
| AC-025 | I own a book currently marked unread | I mark it read | its read status shows as read, with no read date recorded |
| AC-026 | I own a book currently marked read | I mark it unread | its read status shows as unread |

### US-012: Edit a book's title and author

**Priority:** medium

> As a signed-in person, I want to edit a book's title and author, so that I can correct or update its details.

| ID | Given | When | Then |
|---|---|---|---|
| AC-027 | I own a book | I change its title and/or author to valid values (each 255 characters or fewer and non-empty) | the book's details are updated and the new values are shown in the shelf's list |
| AC-028 | I am editing a book | I clear the title or author, or enter a value longer than 255 characters | the change is rejected and I am shown a validation message |

### US-013: Move a book to another shelf

**Priority:** medium

> As a signed-in person, I want to move a book from one of my shelves to another, so that I can reorganise my collection.

| ID | Given | When | Then |
|---|---|---|---|
| AC-029 | I own a book and own a target shelf that is not full | I move the book to the target shelf | the book no longer appears on the original shelf and appears on the target shelf |
| AC-030 | I own a book and own a target shelf that already holds MAX_BOOKS_PER_SHELF books | I try to move the book into that full shelf | the move is rejected and I am shown the 'shelf is full' message |

### US-014: Delete a book

**Priority:** medium

> As a signed-in person, I want to delete a book from a shelf, so that I can remove books I no longer want to track.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | I own a book on one of my shelves | I delete the book | the book is removed and no longer appears on the shelf |

## EPIC-004: Shelf Capacity Limit

Each shelf holds at most MAX_BOOKS_PER_SHELF books. This is a single app-wide configurable setting with a default of 50; there is no per-shelf capacity configuration. When a shelf is full the app reports 'shelf is full', both when adding and when moving a book in. Assumption surfaced: MAX_BOOKS_PER_SHELF is one app-wide value, not configurable per shelf.

### US-015: Enforce the per-shelf book limit

**Priority:** high

> As a signed-in person, I want to be prevented from exceeding the book limit on a shelf, so that shelves stay within the configured capacity.

| ID | Given | When | Then |
|---|---|---|---|
| AC-032 | a shelf of mine already holds MAX_BOOKS_PER_SHELF books | I try to add another book to it | the book is not added and I am shown the 'shelf is full' message |
| AC-033 | a shelf of mine already holds MAX_BOOKS_PER_SHELF books | I try to move a book into it | the move is rejected and I am shown the 'shelf is full' message |
| AC-034 | the MAX_BOOKS_PER_SHELF setting has not been changed | the app evaluates a shelf's capacity | the limit used is the default value of 50 as a single app-wide setting |

### US-016: Configure the app-wide shelf capacity

**Priority:** low

> As a app administrator, I want the MAX_BOOKS_PER_SHELF capacity to be an app-wide configurable setting, so that the maximum books per shelf can be changed for the whole app without code changes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-035 | the MAX_BOOKS_PER_SHELF setting is configured to a value other than the default | a person adds books to any shelf | every shelf enforces the configured value as its maximum, with the same limit applied across the whole app |

## EPIC-005: Data Privacy and Ownership Isolation

Each person's shelves and books are private. No one can see or change another person's data; attempts to access another person's shelf or book return not-found. Assumption surfaced: low-scale personal-use app with no concurrency, bulk-import or high-throughput needs, stored in PostgreSQL with no external services.

### US-017: Keep each person's data private

**Priority:** critical

> As a signed-in person, I want my shelves and books to be visible and editable only by me, so that no one else can see or change my collection.

| ID | Given | When | Then |
|---|---|---|---|
| AC-036 | I am signed in | I request a shelf or book that belongs to another person | the response is not-found and no detail of the other person's data is revealed |
| AC-037 | I am signed in | I attempt to rename, delete, add to, edit, move, or mark a shelf or book that belongs to another person | the action is refused with a not-found response and the other person's data is unchanged |
| AC-038 | I am signed in and view my shelves and books | the list is rendered | only data I own is shown and no other person's shelves or books appear |
<!-- sdlc:auto:end epics -->
