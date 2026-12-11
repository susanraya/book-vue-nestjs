<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Azure
- GCP

## Decision Outcome

Chosen option: AWS, because Approved stack. S3+CloudFront for the SPA, App Runner for the API and RDS for PostgreSQL cover this app cheaply with room to grow.

## Consequences

Two origins (CloudFront and App Runner) require CORS and bearer-token auth instead of cookies, which this design adopts.
<!-- sdlc:auto:end adr -->