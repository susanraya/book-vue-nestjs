<!-- sdlc:auto:start adr -->
# ADR-0002: Use NestJS 11 for Backend

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- NestJS 11
- Express
- Fastify

## Decision Outcome

Chosen option: NestJS 11, because Approved stack. NestJS modules structure auth, shelves and books cleanly, with guards for session resolution and ownership isolation.

## Consequences

More structure than a tiny app strictly needs, but it keeps validation, auth and ownership rules consistent.
<!-- sdlc:auto:end adr -->