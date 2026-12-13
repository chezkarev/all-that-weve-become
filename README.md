# All That We've Become

A public Friendsgiving keepsake for Chezka, Pau, Miguel, Champaine, Janna and Andrew: rotation-aware mobile video uploads, a moderated memory gallery, handwritten letters, a sealed time capsule, and an actual FFmpeg documentary renderer.

The visual system follows the supplied garden-party mood board: Old Lace `#F7F1E1`, Bone `#E3D8C1`, Earth Green `#3F402A`, goldenrod and terracotta, Cormorant Garamond, DM Sans, paper grain, gingham, botanical linework and Polaroid frames. The mood board guides the palette; its image is not served on the site.

## Production addresses

- Website: https://all-that-weve-become.unhurriedmesa16.chatgpt.site
- Chezka’s review: https://all-that-weve-become.unhurriedmesa16.chatgpt.site/review
- Source: https://github.com/chezkarev/all-that-weve-become (public; no event media or credentials)
- Printable invitation: `/invite.html`; QR asset: `/qr.svg`

An address here is configuration, not evidence of deployment. See `VERIFICATION.md` for observed deployment/test results and unresolved requirements.

## Architecture

```text
Phone / desktop browser
  └─ Sites Cloudflare Worker: pages + same-origin API with separate organizer and premiere authorization
       ├─ D1 / DB: settings, videos, multipart receipts, notes, render jobs, rate limits
       ├─ R2 / BUCKET: private originals, processed MP4s, thumbnails, music, film versions
       └─ Authenticated worker API + exclusive leased job queue
            └─ Python + FFmpeg on GitHub Actions, or a dedicated persistent worker
```

The web application is dependency-free browser JavaScript and a Worker ES module, rather than React/Vite. This keeps the mobile bundle small, avoids a framework runtime, and makes server authorization and storage explicit. Build and local tests require only Node 24+. The renderer requires Python 3.10+, FFmpeg compiled with H.264/AAC/HEVC/VP9 decoders, libx264, drawtext, xfade, acrossfade and sidechaincompress, and DejaVu fonts. GitHub's Linux workflow installs those prerequisites.

There is no localStorage database. Browser storage holds the contributor preference, selected lens, preferred camera filter and unfinished upload IDs. Original media is never committed to Git. R2 object keys cannot be used to retrieve media without the appropriate session or scoped worker lease.

## Local development

```sh
node scripts/build.mjs
node scripts/dev.mjs
```

Open `http://127.0.0.1:4173`. No dependency install is required. Development without provisioned credentials uses host `local-organizer-only`, premiere `local-premiere-only`, worker `local-worker-token`. These strings never become production fallbacks. Local D1-compatible SQLite and R2-compatible filesystem adapters persist in ignored `.local/`; they are development tools, not cloud storage.

`node scripts/provision-local.mjs` creates cryptographically random production credentials in ignored files. It also creates `organizer-access.txt`. Keep those files private and transfer credentials to a password manager. `LOCAL_TESTING=1` forces the known development credentials; use a separate `LOCAL_DATA_ROOT` if sharing a development machine.

## Trial documentary previews

During the current trial, the owner can enable previewMode in organizer Settings. Premiere then opens without a code and shows a Compile videos button, progress, the latest sample player and Download preview. The trial action is public while enabled, as requested; it compiles current prepared/included takes into a separate 720p draft with opening/title cards, category chapters, crossfades, original audio and credits. It does not moderate originals, include private notes or publish the final film. Repeated clicks reuse the same snapshot/job; new cuts retain the previous playable preview until completion. Closing trial mode disables both public preview compilation and direct draft-media playback.

The existing worker runs preview jobs as real FFmpeg renders. When an immediate GitHub dispatch credential is absent, queued work is picked up by the existing hourly worker. The first requested sample can also be rendered by the local authenticated worker. Final compilation/publication and individual source management retain their organizer checks.

## Configuration and authentication

`.env.example` documents names only. Set production values through Sites encrypted environment settings:

| Variable | Purpose |
| --- | --- |
| `SESSION_SECRET` | Random HMAC signing key, at least 32 random bytes |
| `ADMIN_PASSWORD` | Separate strong organizer password |
| `PREMIERE_CODE` | Shared code for the premiere only |
| `WORKER_TOKEN` | Separate machine credential, at least 32 random bytes |
| `GITHUB_REPOSITORY` | `chezkarev/all-that-weve-become` |
| `GITHUB_DISPATCH_TOKEN` | Optional fine-grained GitHub token restricted to this repository and Actions write permission |

The public landing page starts with “Who’s saving this moment?” and six fixed names, then “What’s the vibe?” and the retained moment prompts, then an in-frame recorder. No consent checkbox is shown. No gathering code or account is required. A code-free join creates a signed, HttpOnly, Secure, SameSite=Strict ownership cookie for uploads and notes. A check appears only after the original has been completely uploaded; pending/processing clips count, incomplete/failed/rejected clips do not. There is one current take per name and prompt. Replacement initialization must name that prompt’s current take ID; stale replacement requests return 409. Completing a replacement changes the current slot without deleting earlier originals. Failed reshoots fall back to the previous valid take. Only current takes appear in the protected review page and its media/export APIs. Older originals remain stored internally, while only current approved takes enter a new film timeline. Deleting a current take archives earlier versions of that prompt, clears its checklist slot, and cancels unfinished preparation jobs so a late worker cannot restore a deleted take. Category checkmarks show the selected contributor’s saved categories. Names are attribution, not verified identity.

Public Memories shows current saved takes as locked still cards, including clips still preparing. Individual video playback and original downloads are organizer-only, even for someone who has unlocked the premiere. Current-take thumbnails and approved unsealed notes are publicly readable. All browser writes check Origin and relevant endpoints are rate limited. Choosing Chezka does not grant organizer authority: `/#/admin` requires the separate strong organizer password. All admin routes enforce that role on the server.

Only the premiere uses `PREMIERE_CODE`. Unlocking creates a separate 12-hour signed premiere cookie. Both premiere metadata and direct film playback/download enforce it, plus publication and premiere-time checks. A signed-in organizer may preview their film. The organizer can replace the premiere code; only a one-way hash is stored. Rotate `SESSION_SECRET` and redeploy to revoke all existing sessions. Keep credentials out of the public source. The ignored local `organizer-access.txt` contains Chezka’s separate organizer access code and the private review link. The shared premiere code cannot open the management page.

The owner explicitly authorized the public website and public GitHub source. Friends can open the URL or QR without a ChatGPT account. Media remains in private R2 storage and is served only through the appropriate public-approval or protected-premiere checks.

## Database and storage setup

`.openai/hosting.json` binds D1 as `DB` and private R2 as `BUCKET`. Sites provisions both on server deployment. `drizzle/0000_memory_capsule.sql` and `drizzle/meta/_journal.json` are the schema migration. Migration statements are schema-only. The app writes configuration as ordinary data; it never creates tables in request handlers. Append migrations rather than editing applied SQL or journal entries.

Tables store video ownership, original/processed/thumbnail keys, actual display dimensions and codec probe, byte size, duration, moderation status, inclusion, ordering, trim points, captions; event settings; written messages; leased worker jobs; and multipart receipts. Job snapshots preserve the approved timeline and film settings at the time a render is requested.

Media is private by default and accessed only through server-authorized routes. Filenames become UUID keys and are never overwritten. Each completed film has its own job key. Deleting a source removes its original and playback assets, not previously rendered films. Rendering jobs protect their referenced source clips against deletion while queued/running. Set a provider lifecycle rule for abandoned multipart uploads if supported; incomplete uploads otherwise require organizer cleanup. Storage consumption shown in the desk counts original reservations, not every derivative or film version.

## Upload workflow

1. Choose a name, then a vibe. Saved vibe cards show a check and offer a reshoot. The camera frame contains the Record/Stop button and optional existing-video chooser.
2. Tapping Memories starts getUserMedia synchronously in the navigation gesture, before gallery loading. Allow camera remains clickable while a native prompt is pending; retries cannot be overwritten by stale results. The camera-switch icon releases the previous lens before opening the selected lens. Full screen requests native landscape on the document root before capture opens. Native capture requests uncropped pixels (resizeMode:none). Camera pixels use fixed per-lens corrections: front 90 degrees, back 270 degrees (180 degrees from its previous upside-down result). The front camera is horizontally mirrored in the final landscape display plane in both preview and encoded video; the back camera is unmirrored. The HUD and controls remain upright and readable. Rotation choices, per-lens angle preferences and calibration links are removed. Recording requires a landscape viewport and a usable wide or quarter-turned camera image. Idle preview stays native; canvas compositing runs only during recording. Choose Natural, Vintage, Old Film, Golden, Soft or B&W inside the viewfinder before recording. The selected filter is shared by native preview and encoded pixels, remembered on this browser, and retained when switching lenses or reshooting. Filter changes are disabled during recording; labels are drawn afterward without the filter. Existing video files are not re-filtered. Preview/reshoot and 1280×720 recording retain the name/prompt/timer/clock/event labels. Physical Android hardware still needs device confirmation.

3. Preview the complete local take before choosing Upload or Replace saved take. Reshoot discards the local preview and returns to the same prompt. Existing portrait files preview in their original proportions and use a proportional center crop for the prepared landscape copy. In-page recording requires landscape.
4. Upload into private R2 multipart storage in 8 MiB chunks, one take at a time. Receipts are durable in D1. Pause/retry keeps completed chunks. After a reload, choose the same original on the same device and guest session to resume. Browsers cannot silently reopen phone files after a reload.
5. Complete the multipart object, queue a real worker job, and retain the original. FFprobe verifies the actual container/codec/duration, handles rotation metadata and audio presence, and rejects unsupported/malformed media.
6. FFmpeg writes a 720p H.264/AAC gallery copy and JPEG thumbnail. The organizer approves the memory. Public cards poll every 20 seconds while visible and update only when their data changes. Capture polling pauses during camera/preview. The organizer review uses lazy posters and a single on-demand player.

Default upload limit: 100 MiB and 120 seconds. Organizer settings permit up to 250 MiB and 600 seconds. Recommend 5–15 seconds. Original upload reservation defaults to 8 GiB; derivatives and versioned films need additional space. If the browser cannot preview a clip, final validity is determined after server processing. MIME and filename checks alone are never treated as proof of a valid video.

## FFmpeg film workflow

`renderer/worker.py` obtains one exclusive leased job at a time. Heartbeats extend the lease, report genuine stage progress, and persist private processing logs. A lost lease retries up to three attempts. Failed jobs remain visible and support explicit retry. A partial output cannot become a published film.

The renderer uses the original source clips, not their compressed gallery copies. It respects order, inclusion, trim points and crop choices. It normalizes 1920×1080 (or 1280×720), 30fps, square pixels, H.264/yuv420p, AAC stereo/48kHz. It preserves original audio, creates silence for silent inputs, pads very short clips safely, and adds picture/audio crossfades. Joins are bounded to four inputs at a time to limit decoder memory. Optional warmth, subtle grain, contributor captions, selected letters, opening/closing sequences, dates and paginated credits are rendered into the real downloadable MP4.

Organizer music is privately stored and optional. Music loops, fades in/out, follows the adjustable level, and ducks against original audio through FFmpeg sidechain compression. Only upload music you have rights to use. Rendering and output uploads run outside the Worker; large final files use multipart uploads rather than one oversized HTTP request.

## Scheduling, immediate processing and GitHub setup

`worker.yml` is a persistent GitHub-hosted scheduled workflow; it does not depend on an open browser. Its default cron is minute 17 each hour, UTC. D1 stores all event timestamps as UTC ISO strings; the organizer inputs and displays use Asia/Manila (UTC+8), including overnight events. A due compilation uses a deterministic schedule job ID and a unique active-render index to prevent duplicates. `compileAt` is the earliest start; `premiereAt` is a separate visibility gate.

**Timing limitation:** hourly polling can start up to an hour after the configured time, plus GitHub scheduler/queue delay. GitHub cron is not an exact-time service. For exact event-time responsiveness, deploy this same Python worker on an always-on host with a 15–30 second poll loop, or change the GitHub cron to a five-minute event-only window after confirming its budget. A long film can exceed the 55-minute runner window; use a persistent worker for larger events. No recurring chat automation is required for backend scheduling.

Chezka signs into the desk and explicitly checks “I’m Chezka. I have reviewed and approve this edit.” before queuing a render or authorizing the schedule. The server binds that approval to the exact current clips, order, trims, selected notes and film settings. Changes invalidate approval. Scheduled polling skips an unapproved edit. Legacy jobs without approval cannot be claimed. A retry requires explicit confirmation of its saved approved edit. Approve & compile queues a render immediately. Without `GITHUB_DISPATCH_TOKEN`, run **Private media worker → Run workflow** in GitHub, or wait for cron. An optional **fine-grained, repository-only** Actions-write credential enables immediate dispatch from uploads and the organizer button; a broad personal token is deliberately not configured. A queue acknowledgment is not a claim that rendering has started.

Set encrypted GitHub repository secrets `SITE_URL`, `WORKER_TOKEN`, and optionally `OAI_SITES_SERVICE_TOKEN` if the platform audience is private. `node scripts/configure-github-secrets.mjs` securely passes the first two through stdin to authenticated `gh`. The workflow prints no credentials or private captions. Job failure details live in the protected organizer desk. Source and workflow logs are public; uploaded media and encrypted secrets remain private.

**Hosted processing:** Actions is enabled using standard `ubuntu-latest` runners in the now-public repository. [GitHub documents standard hosted runner usage as free for public repositories](https://docs.github.com/en/actions/concepts/billing-and-usage). These workflows do not upload Actions artifacts or configure paid caches or larger runners. If the source is made private again, disable hosted workflows until a blocking $0 usage budget and included quota are verified. A local worker remains available:

```sh
# Inject SITE_URL and WORKER_TOKEN from a secret manager, not shell history.
python3 renderer/worker.py work
```

The `work` command drains up to 100 jobs or 45 minutes and exits. GitHub invokes it through the configured hourly schedule independently of the organizer's browser. A separate always-on host is an alternative if more frequent processing is needed.

Sites `PROCESSING_ENABLED=true` reflects the enabled and verified hosted workflow. If that workflow is disabled, set this flag to false and redeploy so the organizer desk accurately shows the setup notice. Queued requests are never presented as active rendering.

## Source deployment

The project includes both GitHub Actions checks and a Sites hosting manifest. The hosting skill synchronizes source, builds the immutable Worker artifact, applies D1 migrations, saves a version, and deploys it. `scripts/build.mjs` embeds static assets in the Worker so no files are missing at runtime. Do not edit `dist/` manually. GitHub Pages cannot host the API or video worker and is not used.

After code changes, run the tests and build. For Sites, use the official source-workflow helper with fresh scoped source credentials supplied through stdin. `scripts/host-workflow.mjs` is a workstation convenience wrapper around that installed helper; it adds only a process-local safe-directory exception. Update its helper location on another workstation or invoke the installed skill directly. The hosting helper commits and pushes the exact source; mirror that same commit to the GitHub `origin`. CI checks source and FFmpeg on pushes when Actions is enabled. Automatic application redeployment on GitHub push is not configured; source updates must be published through Sites.

## Organizer guide

- **Current videos:** preview, approve/reject, edit names/captions, set order numbers, include/exclude, trim, download original, delete.
- **Settings:** title, dates, cutoff, open/close, premiere code, limits, sealed-capsule visibility, QR and exports.
- **Compile:** resolution, treatment, titles, music upload/preview/levels, generate, stage progress, errors/retry, preview, publish/unpublish, download. Publication is manual; premiere time also gates guest visibility.
- **Notes:** approve scrapbook visibility and select film overlays. Selecting a sealed capsule note for a film can reveal its contents in that film; this control says so explicitly.
- **Keepsakes:** real-URL QR, printable invite, metadata export, written-message export. Use `renderer/backup.py` for all approved originals. A bulk ZIP server job is not implemented.

Memories includes an Edit memories link to the password-protected `/review?mode=edit` page. The existing private organizer credential is required; the shared premiere code cannot grant editing access. Checkboxes, Select all and Delete selected operate on current videos only. Stale selected IDs are rejected rather than acting on an unseen replacement. Successful deletions are reported if a later request in the selection fails.

The protected `/review` link displays only the current take per contributor and prompt. View and Delete controls are available before the playback copy is prepared; playback uses the saved original in that case. Its Premiere switch opens the newest completed film immediately (clearing any future premiere timestamp), or closes all published films. The switch cannot compile a film, is disabled without a completed film, and never removes the premiere-code requirement.

## Testing

```sh
node --test tests/*.test.mjs
node scripts/build.mjs
python3 -m unittest discover -s tests -p 'test_*.py' -v
```

Security tests use a real temporary SQLite database and filesystem storage adapter. Renderer tests generate only synthetic MP4/MOV/WebM/HEVC footage, with mixed dimensions, frame rates, portrait orientation, rotation metadata, silent and voiced clips; then render titles, caption overlays, warmth, grain, crossfades, background-music ducking and a final MP4 that is actually decoded. `VERIFICATION.md` distinguishes passed tests from device-specific or production checks not yet performed.

## Costs and limits

No paid plan is provisioned by this project. Sites hosting/storage are provided by the connected Sites service; account/platform limits apply and are not exposed here as a guaranteed free allocation. Standard GitHub-hosted runner usage is free in this public repository; hourly polling is roughly 744 starts in a 31-day month, plus manual runs. Larger runners and optional storage products have separate billing and are not configured. If the repository becomes private, verify its included quota and a blocking $0 budget before running workflows. The app does not configure a payment method or guarantee external storage/bandwidth allowances.

Illustrative event sizing: 20 people × 10 clips × 15 MB = 3 GB originals. Allow 1–3 GB for processed clips, thumbnail overhead, and multiple films, depending on footage/bitrate. A few hundred clips, 4K sources, HEVC decoding and full-HD crossfades can take substantial CPU time. 720p is the lower-resource option. The original-upload budget is not a complete hard cloud-billing cap. Confirm provider storage/bandwidth limits before inviting many guests.

## Backup, recovery and troubleshooting

- Export the metadata index and written notes, download final films and approved originals. Store private backups independently of Sites/GitHub and verify file sizes; `renderer/backup.py` does this for original clips.
- Never force-push over unrelated history or delete an original without a backup. Finished films survive source deletion and regeneration; source restoration requires your independent backup.
- Upload stalls: keep/reopen the same device session, reselect the same file, and retry. Smaller clips help unstable connections. An expired/replaced guest session needs a new upload.
- “Processing” stays visible: confirm repository Actions is enabled on the public source, the standard Linux workflow is running, and its encrypted secrets match Sites. Without immediate dispatch, hourly polling is expected.
- A failed clip: see protected worker notes, then retry or replace the original. Unsupported codecs are reported by FFmpeg. Test a real iPhone/Android clip before the event.
- Render failed: check trims, free runner disk/memory, valid soundtrack, and worker execution limits; retry the failed job. Reduce resolution if needed. Immutable snapshots mean changed decisions need a new render.
- No gallery footage: processing and host approval both need to finish. Guests never see pending/rejected clips.
- A film is complete but hidden: publish it, then check `premiereAt` in Manila time. Owner preview remains available before premiere.
- A 401/403: unlock the premiere or sign into Chezka’s desk, as appropriate. Public uploads need no access code.
- Browser-specific testing remains necessary: synthetic HEVC proves server conversion, not every device’s in-page recorder or browser preview.
- No offline cache of private media is installed. The web manifest supports installation where the browser allows it, but offline upload/background camera recording is not implemented.

## Third-party notices

`vendor/qrcode.cjs`: qrcode-generator 1.4.4, Copyright Kazuhiko Arase, MIT license (header retained in source). FFmpeg is an external GPL/LGPL tool installed separately, not committed to this repository. Fonts are served from Google Fonts; font licenses apply. The organizer’s mood board was used as a visual reference; its raster image was removed from the served site.
