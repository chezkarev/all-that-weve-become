# Verification and remaining setup

Checked on 8 December 2026. The application is deployed and the real upload-to-MP4 pipeline has been exercised. **Unattended hosted processing remains disabled pending billing verification. The Site is intentionally owner-private at the user's explicit request. It is not yet ready for friends to use independently.**

## Deployment and source

- Native Sites production deployments succeeded at https://all-that-weve-become.unhurriedmesa16.chatgpt.site.
- Source is committed and pushed to the private repository https://github.com/chezkarev/all-that-weve-become.
- D1 schema migrations applied; production reads and writes the actual database.
- R2 originals, processed clips, thumbnails, soundtrack and film were stored and retrieved through the real authenticated backend.
- Approved clips and the completed film survived application redeployment. A new guest login could still retrieve the approved gallery and film.
- Runtime secrets are encrypted in Sites. GitHub has encrypted `SITE_URL`, `WORKER_TOKEN`, and `OAI_SITES_SERVICE_TOKEN` secrets. No credential, media upload or generated film is tracked in Git.
- No paid subscription was created and no hosted Actions job was started. Repository Actions is disabled.

## Backend and scheduling checks

15 Node tests passed against real temporary SQLite and filesystem media storage: anonymous privacy; guest/admin separation; secure cookies; forged-session and cross-origin rejection; upload validation and ownership; durable multipart receipts; incomplete-upload rejection; machine authentication; exclusive leases and recovery; server cutoff; sealed capsule notes; immutable approved/included snapshots; active-render idempotency; access-code hash omission; partial order/trim edits; unpublished/future-premiere restrictions; and correct full/range download HTTP behavior.

A due compilation was created exactly once through authenticated backend polling without an organizer browser request. This verifies scheduler logic; it does not mean the disabled hosted worker is running. Build and JavaScript syntax checks passed.

## Browser and visual checks

The in-app browser verified mobile and 1440-pixel desktop layouts, actual mood-board image loading, the guest access gate, separate organizer authentication, persistent settings editing, and genuine empty-gallery counts. Multiple synthetic files were selected through the browser file picker. Actual portrait detection, crop selection, video previews, consent, concurrent progress reaching 100%, and saved confirmations passed.

The cloud film's opening frame was extracted and visually inspected. Real iPhone/Android hardware was unavailable; physical camera-picker behavior and every HEVC variant are not claimed as tested.

## FFmpeg checks

Both Python renderer tests passed using real FFmpeg/ffprobe: H.264/MP4, VP9/WebM, QuickTime rotation metadata, HEVC/MOV, mixed frame rates/dimensions, crop/letterboxing, silent and voiced sources, H.264/AAC, square pixels, 30fps, 720p film and a separate 1080p conversion. Captions, warmth, grain, titles, picture/audio crossfades, music looping/fades and sidechain ducking were rendered. The resulting MP4 was fully decoded. Malformed media was rejected.

## Production upload-to-film check

Four concurrent synthetic uploads passed through the **actual cloud database, multipart storage, job leases and local FFmpeg worker**. Checks covered portrait/rotated/HEVC/landscape sources, processing, moderation, restricted originals, byte-range playback, ordering, trimming, approved letters, sealed capsule notes, soundtrack upload, render idempotency, publishing and unpublishing.

The cloud film was **43.266667 seconds**, **1280×720 H.264**, with audible audio, and **2,241,631 bytes**. It was downloaded after application redeployment and fully decoded without errors. Decoded audio RMS was 663.3, confirming non-silent audio. This was synthetic test footage, not event footage or a placeholder premiere.

Synthetic source clips, playback copies, thumbnails, test film, jobs and messages were removed; event settings were restored. The gallery and premiere contain no test memories or published test film. Disabling music preserves its source object by design, so the small unused synthetic sine-wave soundtrack may remain unreferenced in storage. No personal footage was uploaded.

## QR check

An independent ZXing decoder read the generated QR matrix and confirmed the exact deployed origin. The SVG is printable; `/invite.html` provides an invitation layout. **The QR does not bypass owner-private platform access** and contains no credential.

## Remaining blockers and limitations

1. **Billing sign-in:** the CLI cannot read account billing controls and the browser was not signed into GitHub. The user did not know whether a blocking $0 Actions budget exists. Hosted jobs remain disabled to respect the no-charges instruction. Browser sign-in is needed before verifying that budget and enabling hosted processing.
2. **Hosted worker:** source and encrypted secrets are ready, but no GitHub-hosted run has been verified. The cloud test used a local worker. It is not an always-on service and will not process future uploads automatically after this session.
3. **Timing:** hourly GitHub polling can delay start by up to an hour plus provider queue delay. Exact-time operation requires a more frequent event-only schedule within the free quota or a permanent worker. Compilation start and premiere remain separate.
4. **Private audience:** automatic approval review rejected public-address publication. The user then explicitly chose to keep the entire Site owner-private. Friends cannot join using only the URL or event code; a future audience/invitation change needs separate authorization.
5. **Immediate dispatch:** the optional repository-only Actions-write credential is not configured. Generate Compilation queues real work and does not claim an inactive worker has started. The organizer desk shows the setup notice.
6. Event dates, cutoff, compilation and premiere times remain unset rather than invented. Enter them in the organizer desk using Asia/Manila time.
7. Physical mobile devices, mobile-network interruption recovery, event-scale load and a separate physical device remain unverified. A new authenticated guest session was tested.
8. No bulk ZIP endpoint, offline/background uploads, service-worker cache or automatic application deployment from GitHub push is implemented. Backup/export tools and a web manifest are present.
9. Platform storage/bandwidth allowances are not exposed as a guaranteed free allocation. Original upload reservations, derivatives and retained film versions consume storage. Confirm event capacity before use.

Setup, recovery, backup and organizer instructions are in `README.md`. Private access instructions are in ignored `organizer-access.txt`; transfer them to a password manager and do not commit or share that file.
