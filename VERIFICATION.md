# Verification record

This document records observed checks. Implementation alone is not verification.

## Backend checks

Ten Node/SQLite integration tests passed locally: anonymous privacy, guest/admin separation, secure session cookies, forged sessions, cross-origin rejection, upload validation, resumable owner-scoped uploads, exclusive worker leases, server-side cutoff, sealed notes, render idempotency, and secret omission from public configuration. Build and JavaScript syntax checks passed.

## Visual checks

The local home page and guest access gate rendered successfully in the in-app browser at a narrow mobile viewport. Detailed organizer interactions, real mobile devices and desktop layout remain to be checked.

## Deployment checks

Private GitHub repository created: `chezkarev/all-that-weve-become`. Repository Actions is disabled pending confirmation that a blocking $0 usage budget is in place. Encrypted `SITE_URL` and `WORKER_TOKEN` GitHub secrets are configured. Sites production secrets are encrypted. Deployment verification will be recorded after publication.

## Renderer checks

The FFmpeg implementation and synthetic mixed-format test suite are present. Local FFmpeg installation and execution are in progress. No hosted Actions jobs have been started. No personal footage is used for testing.

## Material limitations

- Hosted processing and unattended scheduled compilation are inactive while Actions is disabled. A local worker is available but requires this machine to remain online. A permanent unattended worker is not yet operational.
- Hourly GitHub cron has up to an hour of polling delay plus provider queue delays. An exact-time backend scheduler is not provided by this deployment.
- Immediate upload/render dispatch needs an optional repository-only Actions-write token; no broad GitHub credential is placed in the backend.
- Real iOS Safari, Android Chrome, independent-device playback, event-load testing, interruption recovery on actual mobile networks and production end-to-end rendering require verification.
- No bulk ZIP endpoint, offline uploads, service-worker offline cache or automatic application redeployment from GitHub is implemented.
- R2/D1 resource provisioning and media persistence across application redeployments must be checked after publication.
