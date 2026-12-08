# Verification and remaining setup

Updated on 9 December 2026. **The website and GitHub source are public, as explicitly authorized by the owner.** Event memories still require the gathering code and organizer operations require a separate password. GitHub-hosted processing is enabled on free standard Linux runners.

## Deployment and source

- Native Sites production deployments succeeded at https://all-that-weve-become.unhurriedmesa16.chatgpt.site.
- Source is committed and pushed to the public repository https://github.com/chezkarev/all-that-weve-become. Before publication, all 56 committed source blobs were checked for known production credentials, prior gathering codes, token patterns and private-key markers; no findings. No private local configuration or uploaded media was tracked.
- D1 schema migrations applied; production reads and writes the actual database.
- R2 originals, processed clips, thumbnails, soundtrack and film were stored and retrieved through the real authenticated backend.
- Approved clips and the completed film survived application redeployment. A new guest login could still retrieve the approved gallery and film.
- Runtime secrets are encrypted in Sites. GitHub has encrypted `SITE_URL`, `WORKER_TOKEN`, and `OAI_SITES_SERVICE_TOKEN` secrets. No credential, media upload or generated film is tracked in Git.
- No paid subscription was created. Repository Actions is enabled using standard `ubuntu-latest` runners, which [GitHub documents as free for public repositories](https://docs.github.com/en/actions/concepts/billing-and-usage). These workflows configure no paid larger runners, artifact uploads or caches.
- Public HTTP checks without platform credentials passed: home and QR 200, anonymous gallery/admin 401, valid gathering login 200, guest gallery 200, guest admin 403, organizer login/desk 200 and cross-origin write 403. Friends no longer need a ChatGPT sign-in.
- [GitHub Linux CI](https://github.com/chezkarev/all-that-weve-become/actions/runs/48098848433) passed all 15 backend tests, build and both real FFmpeg tests. [The hosted worker](https://github.com/chezkarev/all-that-weve-become/actions/runs/48099477313) processed four actual synthetic cloud uploads successfully.

## Backend and scheduling checks

15 Node tests passed against real temporary SQLite and filesystem media storage: anonymous privacy; guest/admin separation; secure cookies; forged-session and cross-origin rejection; upload validation and ownership; durable multipart receipts; incomplete-upload rejection; machine authentication; exclusive leases and recovery; server cutoff; sealed capsule notes; immutable approved/included snapshots; active-render idempotency; access-code hash omission; partial order/trim edits; unpublished/future-premiere restrictions; and correct full/range download HTTP behavior.

A due compilation was created exactly once through authenticated backend polling without an organizer browser request. The configured GitHub workflow is now enabled and runs independently of the organizer's browser. Build and JavaScript syntax checks passed.

## Browser and visual checks

The in-app browser verified mobile and 1440-pixel desktop layouts, actual mood-board image loading, the guest access gate, separate organizer authentication, persistent settings editing, and genuine empty-gallery counts. Multiple synthetic files were selected through the browser file picker. Actual portrait detection, crop selection, video previews, consent, concurrent progress reaching 100%, and saved confirmations passed.

The cloud film's opening frame was extracted and visually inspected. Real iPhone/Android hardware was unavailable; physical camera-picker behavior and every HEVC variant are not claimed as tested.

## FFmpeg checks

Both Python renderer tests passed using real FFmpeg/ffprobe: H.264/MP4, VP9/WebM, QuickTime rotation metadata, HEVC/MOV, mixed frame rates/dimensions, crop/letterboxing, silent and voiced sources, H.264/AAC, square pixels, 30fps, 720p film and a separate 1080p conversion. Captions, warmth, grain, titles, picture/audio crossfades, music looping/fades and sidechain ducking were rendered. The resulting MP4 was fully decoded. Malformed media was rejected.

## Production upload-to-film check

Four concurrent synthetic uploads passed through the **actual cloud database, multipart storage, job leases and local FFmpeg worker**. Checks covered portrait/rotated/HEVC/landscape sources, processing, moderation, restricted originals, byte-range playback, ordering, trimming, approved letters, sealed capsule notes, soundtrack upload, render idempotency, publishing and unpublishing.

The cloud film was **43.266667 seconds**, **1280×720 H.264**, with audible audio, and **2,241,631 bytes**. It was downloaded after application redeployment and fully decoded without errors. Decoded audio RMS was 663.3, confirming non-silent audio. This was synthetic test footage, not event footage or a placeholder premiere.

A second end-to-end run used the [GitHub-hosted Linux renderer](https://github.com/chezkarev/all-that-weve-become/actions/runs/48100011020), with no local rendering worker. It processed the approved cloud timeline, rendered and stored a **43.402-second**, **1280×720 H.264/AAC** film of **1,808,140 bytes**, then passed actual download, full decoding, publication/unpublication and fresh-session persistence checks. The hosted worker and CI both completed successfully. Future queued uploads and due films can be processed by the enabled hourly workflow without this computer or browser remaining open.

Synthetic source clips, playback copies, thumbnails, test film, jobs and messages were removed; event settings were restored. The gallery and premiere contain no test memories or published test film. Disabling music preserves its source object by design, so the small unused synthetic sine-wave soundtrack may remain unreferenced in storage. No personal footage was uploaded.

## QR check

An independent ZXing decoder read the generated QR matrix and confirmed the exact deployed origin. The SVG is printable; `/invite.html` provides an invitation layout. The QR opens the public website and contains no credential; guests still enter the host-provided gathering code to access memories.

## Remaining blockers and limitations

1. **Timing:** hourly GitHub polling can delay preparation/render start by up to an hour plus provider queue delay. Exact-time operation requires a more frequent event-only schedule or a permanent worker. Compilation start and premiere remain separate. Scheduled workflows in inactive public repositories may also be disabled by GitHub after 60 days; check the workflow before the event.
2. **Immediate dispatch:** the optional repository-only Actions-write credential is not configured. Generate Compilation queues real work for the next scheduled run; organizers can also start the workflow from GitHub. This is not an immediate-dispatch guarantee.
3. Event dates, cutoff, compilation and premiere times remain unset rather than invented. Enter them in the organizer desk using Asia/Manila time.
4. Physical mobile devices, mobile-network interruption recovery, event-scale load and a separate physical device remain unverified. A new authenticated guest session was tested.
5. No bulk ZIP endpoint, offline/background uploads, service-worker cache or automatic application deployment from GitHub push is implemented. Backup/export tools and a web manifest are present.
6. Platform storage/bandwidth allowances are not exposed as a guaranteed free allocation. Original upload reservations, derivatives and retained film versions consume storage. Confirm event capacity before use. If the repository becomes private again, verify a blocking $0 Actions budget before allowing hosted jobs.

Setup, recovery, backup and organizer instructions are in `README.md`. Private access instructions are in ignored `organizer-access.txt`; transfer them to a password manager and do not commit or share that file.
