<!-- sdlc:auto:start adr -->
# ADR-0001: Use Vue 3 for Frontend

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- Vue 3
- React
- Svelte

## Decision Outcome

Chosen option: Vue 3, because Approved stack. A Vite-built Vue 3 SPA renders the sign-in/up, shelves and books views and stores the bearer token for API calls.

## Consequences

A SPA needs client-side routing and a guard that redirects signed-out visitors to sign-in; no SSR, which is fine for a private personal app.
<!-- sdlc:auto:end adr -->