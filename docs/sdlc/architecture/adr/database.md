<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL
- SQLite

## Decision Outcome

Chosen option: PostgreSQL 16, because Approved stack. Enforces per-person shelf-name uniqueness and cascade delete with constraints, and hosts the sessions table so no separate session store is needed.

## Consequences

Counting books per shelf on each add/move is a trivial query at this scale; no further tuning required.
<!-- sdlc:auto:end adr -->