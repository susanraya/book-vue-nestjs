# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Vue SPA static site | S3 + CloudFront | Static build (Vite) | CDN-served, single small app | dev |
| NestJS API | AWS App Runner | Node.js 20 container | 1 instance, scale as users grow | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single small instance (db.t4g.micro) | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://p0a255e0429e4.dshared.amplifyapp.local

**Backend URL:** https://0a255e0429e4.local.awsapprunner.local

**Database:** PostgreSQL · aisdlc_0a255e0429e4

**Version:** c06207a05c6a

**Commit:** `c06207a`

**Finished:** 2026-12-11
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_Vue_SPA_static_site["Vue SPA static site<br/>S3 + CloudFront"]
  n_NestJS_API["NestJS API<br/>AWS App Runner"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16"]
  n_Vue_SPA_static_site -->|"HTTPS"| n_NestJS_API
  n_NestJS_API -->|"TLS (PostgreSQL)"| n_PostgreSQL
```
<!-- sdlc:auto:end topology -->
