# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

Overall architecture: a Vue 3 SPA calls a NestJS 11 REST API backed by PostgreSQL 16, deployed on AWS, covering signup/sign-in, shelves and books.

Version 1, approved. People sign up/sign in with email+password (bcrypt hash); because SPA and API are on different origins, sign-in uses a server-side session with an opaque bearer token returned in the login body, stored by the frontend and sent as Authorization: Bearer on every call, revoked on sign-out. Signed-in people create/rename/delete shelves (unique name per person, max 100 chars) and add/view(newest-first)/edit/move/toggle-read/delete books (title+author required, max 255 chars). A single app-wide MAX_BOOKS_PER_SHELF (default 50) caps each shelf. Ownership is enforced server-side so another person's shelf/book returns not-found.

### ARCH-002 · approved · source: architecture:components.spa

Vue 3 SPA is the browser UI for sign-in/up, shelves and books.

Built with Vue 3. Stores the session bearer token and sends it as a header on every API call. Routes signed-out visitors to the sign-in page only.

**Related:** US-001, US-002, US-003, US-004

### ARCH-003 · approved · source: architecture:components.api

NestJS 11 REST API handles auth, sessions, shelves, books, ownership isolation and the per-shelf capacity rule.

NestJS modules structure auth, shelves and books; guards perform session resolution and ownership isolation server-side.

**Related:** US-001, US-002, US-003, US-005, US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013, US-014, US-015, US-016, US-017

### ARCH-004 · approved · source: architecture:components.db

PostgreSQL 16 stores users, sessions, shelves and books.

Enforces per-person shelf-name uniqueness and cascade delete of books with their shelf via constraints. Hosts the sessions table so no separate session store is needed.

**Related:** US-001, US-002, US-003, US-005, US-006

### ARCH-005 · approved · source: architecture:critical_paths.sign_in

Sign-in establishes a server-side session with an opaque token.

Person submits email and password; API verifies the bcrypt hash, creates a session row with a random opaque token, returns it in the response body. A wrong email or password yields one generic failure message (no distinction between the two).

**Related:** US-002

### ARCH-006 · approved · source: architecture:critical_paths.add_book

Adding a book enforces ownership and the per-shelf capacity limit.

Authenticated person adds a book to their shelf; API checks ownership, validates title/author, counts existing books against MAX_BOOKS_PER_SHELF, then inserts or rejects the request as full.

**Related:** US-007, US-008, US-014, US-016, US-017

### ARCH-007 · approved · source: architecture:critical_paths.ownership_isolation

Every shelf/book operation is scoped to the authenticated user; other users' rows are treated as absent.

All shelf and book operations are scoped by the authenticated user id. A row belonging to someone else returns not-found rather than forbidden, so existence is not leaked.

**Related:** US-014, US-015

### ARCH-008 · approved · source: architecture:entities

Data model: users, sessions, shelves and books.

users(id, email, password_hash, created_at); sessions(id, token, user_id, expires_at, created_at); shelves(id, user_id, name, created_at); books(id, shelf_id, title, author, is_read, created_at).

**Related:** US-001, US-002, US-003, US-005, US-006, US-007, US-008, US-010, US-011, US-012, US-013, US-016, US-017

### ARCH-009 · approved · source: architecture:endpoints.auth

Auth/session endpoints for signup, login, logout and identity.

POST /auth/signup - create account, rejects duplicate email or invalid input. POST /auth/login - returns opaque session token in body, one generic failure message. POST /auth/logout - revokes current session server-side. GET /me - returns signed-in person, used by SPA to gate views.

**Related:** US-001, US-002, US-003, US-004

### ARCH-010 · approved · source: architecture:endpoints.shelves

Shelf endpoints for listing, creating, renaming and deleting shelves.

GET /shelves - list signed-in person's shelves. POST /shelves - create shelf, name max 100 chars, unique per person. PATCH /shelves/{shelfId} - rename, same name rules, not-found if not owned. DELETE /shelves/{shelfId} - delete and cascade-remove its books, not-found if not owned. (Rename/delete are architecture decisions; no distinct numbered requirement for them was found in the input beyond shelf creation and naming rules.)

**Related:** US-005, US-006, US-009

### ARCH-011 · approved · source: architecture:endpoints.books

Book endpoints for listing, adding, editing/moving/toggling and deleting books.

GET /shelves/{shelfId}/books - list newest-first with title, author, read status. POST /shelves/{shelfId}/books - add book, title/author required, max 255 chars, rejects when shelf full. PATCH /books/{bookId} - edit title/author, toggle read status, or move to another owned shelf; not-found if not owned, shelf-is-full if target full. DELETE /books/{bookId} - delete, not-found if not owned.

**Related:** US-007, US-008, US-010, US-011, US-012, US-013, US-014, US-015, US-016, US-017

### ARCH-012 · approved · source: architecture:deployment_nodes

Deployment topology on AWS: static SPA, containerized API, managed database.

Vue SPA static site on S3 + CloudFront (Vite static build). NestJS API on AWS App Runner (Node.js 20 container). PostgreSQL on Amazon RDS for PostgreSQL 16.

### ARCH-013 · approved · source: architecture:tech_decisions.frontend

Frontend approved as Vue 3 over React and Svelte.

A Vite-built Vue 3 SPA renders sign-in/up, shelves and books views and stores the bearer token for API calls.

**Related:** US-001, US-002, US-003, US-004

### ARCH-014 · approved · source: architecture:tech_decisions.backend

Backend approved as NestJS 11 over Express and Fastify.

NestJS modules structure auth, shelves and books cleanly, with guards for session resolution and ownership isolation.

**Related:** US-001, US-002, US-003, US-005, US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013, US-014, US-015, US-016, US-017

### ARCH-015 · approved · source: architecture:tech_decisions.database

Database approved as PostgreSQL 16 over MySQL and SQLite.

Enforces per-person shelf-name uniqueness and cascade delete with constraints, and hosts the sessions table so no separate session store is needed.

**Related:** US-001, US-002, US-003, US-005, US-006

### ARCH-016 · approved · source: architecture:tech_decisions.cloud

Cloud approved as AWS over Azure and GCP.

S3+CloudFront for the SPA, App Runner for the API and RDS for PostgreSQL cover this app cheaply with room to grow.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| spa | Vue SPA | Vue 3 | Browser UI for sign-in/up, shelves and books; stores the session token and sends it as a bearer header; routes signed-out visitors to the sign-in page only. | api |
| api | NestJS API | NestJS 11 | REST API handling auth, sessions, shelves, books, ownership isolation and the per-shelf capacity rule. | db |
| db | PostgreSQL | PostgreSQL 16 | Stores users, sessions, shelves and books, enforcing per-person shelf-name uniqueness and cascade delete of books with their shelf. | — |

```mermaid
graph TD
  c_spa["Vue SPA"]
  c_api["NestJS API"]
  c_db["PostgreSQL"]
  c_spa --> c_api
  c_api --> c_db
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Sign in and establish a session

The person submits email and password; the API verifies the bcrypt hash, creates a session row with a random opaque token and returns it in the body. A wrong email or password yields one generic failure.

- **Components:** spa, api, db
- **Modules:** AuthModule, AuthController, AuthService, SessionService
- **Key functions:** signIn(email, password), verifyPassword(plain, hash), createSession(userId)

```mermaid
sequenceDiagram
  participant U as SPA
  participant A as API
  participant D as DB
  U->>A: POST /auth/login email, password
  A->>D: select user by email
  D-->>A: user with password_hash
  A->>A: bcrypt compare
  A->>D: insert session with opaque token
  D-->>A: session
  A-->>U: 200 token in body
  U->>U: store token, send Bearer on calls
```

### Add a book with capacity check

An authenticated person adds a book to their shelf; the API checks ownership, validates title/author, counts existing books against MAX_BOOKS_PER_SHELF and inserts, or rejects as full.

- **Components:** spa, api, db
- **Modules:** BooksModule, BooksController, BooksService, ShelvesService
- **Key functions:** addBook(userId, shelfId, title, author), assertOwnedShelf(userId, shelfId), countBooks(shelfId)

```mermaid
sequenceDiagram
  participant U as SPA
  participant A as API
  participant D as DB
  U->>A: POST /shelves/{id}/books Bearer token
  A->>D: select shelf where id and user_id
  D-->>A: shelf or none
  A->>D: count books for shelf
  D-->>A: count
  A->>A: compare count with MAX_BOOKS_PER_SHELF
  A->>D: insert book
  D-->>A: book
  A-->>U: 201 book or 409 shelf is full
```

### Ownership isolation on access

Every shelf or book operation is scoped by the authenticated user id; a row that belongs to someone else is treated as absent and returns not-found.

- **Components:** spa, api, db
- **Modules:** AuthGuard, ShelvesService, BooksService
- **Key functions:** resolveSession(token), getOwnedShelfOrNotFound(userId, shelfId), getOwnedBookOrNotFound(userId, bookId)

```mermaid
sequenceDiagram
  participant U as SPA
  participant A as API
  participant D as DB
  U->>A: GET /shelves/{id}/books Bearer token
  A->>D: select session by token
  D-->>A: user_id or none
  A->>D: select shelf where id and user_id
  D-->>A: none
  A-->>U: 404 not found
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Vue SPA static site | S3 + CloudFront | Static build (Vite) | CDN-served, single small app | dev |
| NestJS API | AWS App Runner | Node.js 20 container | 1 instance, scale as users grow | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single small instance (db.t4g.micro) | dev |

| Source | Target | Protocol |
|---|---|---|
| Vue SPA static site | NestJS API | HTTPS |
| NestJS API | PostgreSQL | TLS (PostgreSQL) |

```mermaid
graph LR
  n_Vue_SPA_static_site["Vue SPA static site<br/>S3 + CloudFront"]
  n_NestJS_API["NestJS API<br/>AWS App Runner"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16"]
  n_Vue_SPA_static_site -->|"HTTPS"| n_NestJS_API
  n_NestJS_API -->|"TLS (PostgreSQL)"| n_PostgreSQL
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | Vue 3 | [ADR-0001](adr/frontend.md) |
| Backend | NestJS 11 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
