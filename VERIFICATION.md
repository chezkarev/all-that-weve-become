# Verification and remaining setup

Latest publication: Sites version 19, source 290e83ea419abb76b1398b5bcfc27c95972a786e, deployment appgdep_6b1eb3ca138481918e4ed63570894596 succeeded with environment revision 3. Premiere: https://all-that-weve-become.unhurriedmesa16.chatgpt.site/?camera=preview15#/premiere . Trial mode is enabled. [Hosted CI](https://github.com/chezkarev/all-that-weve-become/actions/runs/49125238372) passes 65 Node checks, build and four FFmpeg tests. A real 37.27-second sample was compiled from the two current uploaded clips and saved as a separate preview. Anonymous session/metadata and HEAD video checks pass (video/mp4, 3,837,028 bytes). Repeating Compile reuses the completed film; individual originals remain protected. The initial sample ran through the authenticated local worker; future new cuts queue for the existing hourly worker when immediate dispatch is unavailable. Automatic approval review blocked downloading the production film to the local workspace because it contains uploaded media; verification used public metadata/HEAD only, without downloading it. Browser QA was unavailable because no browser surface was enabled.

Previous publication: Sites version 15 was published from source fa4f9a5b24f605eccbfac1871ab465a2dd4d3cf3, environment revision 3, deployment appgdep_6b1d5de887ac8191a8a8c6f7a050fd0f (succeeded). Calibrated link: https://all-that-weve-become.unhurriedmesa16.chatgpt.site/?camera=picture11&pictureRotation=90 . [Hosted CI](https://github.com/chezkarev/all-that-weve-become/actions/runs/48987187257) passes 58 Node checks, build and three FFmpeg tests. Live HTTP checks return 200 for the new build, recorder, picture module, capture and session; the public browser funnel shows the picture11 build and Rotate picture button. Audience remains public. Earlier sections are historical and are superseded where they describe different rotation behavior.

## Unlocked documentary trial

Requested on 13 December 2026. Premiere has an explicitly enabled trial mode with no code, a public Compile videos action, render progress and the latest playable/downloadable preview. Drafts use isolated preview jobs and current prepared/included clips; private notes and final-film approval/publication remain separate. Snapshots are checked for staleness, repeated requests reuse work, only one preview queues at a time, and original deletion is blocked during an active render. Public draft media closes when the trial switch is disabled.

65 Node checks and build pass. Four real FFmpeg tests pass, including a documentary preview with category chapters, opening/closing/credits, original audio, real H.264/AAC output and full decoding. An isolated HTTP end-to-end test queued two synthetic sources, ran the authenticated Python worker, completed a 24.6-second 1280×720 film, and passed anonymous metadata/video byte-range playback. Browser QA could not run because no browser surface was enabled in this session; no alternate browser automation was installed. The production sample is rendered separately from this disposable local fixture.

## Stronger vintage option

Added Old Film alongside the existing filters: stronger sepia (0.78), reduced saturation (0.5), faded contrast (0.8) and gentle brightness (1.08). It uses the same preview/recording filter path, readable unfiltered labels and remembered selection as the other looks. Front/back orientation and mirroring are unchanged. The existing filter parity checks now cover six presets.

## Rear-camera correction and selectable filters

Requested on 12 December 2026. Rear-camera pixels now use 270 degrees instead of 90 degrees, an additional half-turn correcting the reported upside-down image. The front camera stays at 90 degrees and remains horizontally mirrored. Both retain fixed per-lens corrections without a rotation picker. Preview and encoding share the same geometry.

An in-frame selector offers Natural, Vintage, Golden, Soft and B&W. The preference persists locally, survives lens switches and reshoots, and is applied to both native preview and canvas camera pixels. Labels are drawn after restoring the camera transform/filter. The selector is disabled and hidden while recording. Existing uploaded files are unchanged.

60 Node checks and the build pass. Synthetic browser QA verifies the rear half-turn, all five preview filters, five distinct recorded pixel colors, actual monochrome pixels, front mirroring, timer, track cleanup and 1280×720 recording. Production capture controls were exercised with Golden and B&W, lens switching, record/preview/reshoot and filter retention. Bounding boxes at 844×390 fullscreen and 390×844 confirm separation from Full screen and Record. Independent FFmpeg inspection and full decoding of the rear Natural recording confirm H.264/AAC, 1280×720, zero rotation metadata and the corrected marker order (blue above red). An extracted frame was visually inspected for upright labels. Physical Android hardware remains untested. Earlier rotation/filter descriptions below are historical.

## One fixed angle and mirrored front camera

Requested on 12 December 2026. Both lenses now default to the same fixed 90-degree clockwise camera-pixel correction. The rotation button, per-lens angle preferences and calibration-query handling are removed from capture. Front-camera preview uses horizontal mirroring after rotation; recording uses the matching display-plane reflection before restoring the canvas and painting readable labels. Back-camera pixels remain unmirrored. Fullscreen orientation behavior is unchanged.

56 Node checks and the build pass. Synthetic browser checks verify the same angle for both lenses, front-only preview reflection, reflected encoded pixels, unmirrored back framing, upright HUD ordering, actual landscape recording and stream release. The production capture fixture confirms the rotation button is absent. Independent FFmpeg decoding and pixel samples verify an H.264/AAC 1280×720 front-camera recording with clockwise correction and horizontal mirroring. Native Android hardware remains untested. The earlier per-lens rotation behavior below is historical and superseded.

## Clockwise camera-picture correction

The user confirmed that only the camera image is sideways, with heads pointing left. A 90-degree clockwise correction now applies to the native video preview and the encoded camera pixels. The canvas restores its transform before drawing the labels, so the name, prompt, timer, clock and event title remain upright. The page and fullscreen UI are not rotated. Rotate picture permits correction in either direction and remembers it separately for each lens on this browser. The pictureRotation=90 link explicitly calibrates the selected lens; other lenses and devices retain their own defaults.

58 Node checks pass, including quarter-turn geometry, per-lens preferences, preview sizing, recording-state guards and canvas transform ordering. Visible synthetic-camera browser QA passes clockwise and counterclockwise pixel checks, real recording, 1280×720 preview, timer, portrait guard, permission denial and stream cleanup. Production capture controls were exercised with synthetic sources: seed 90 degrees, switch front to zero and back to the remembered 90 degrees, cycle Rotate picture, record and preview; all three camera streams ended after capture. Fullscreen controls remain upright and separated.

Independent FFmpeg inspection confirms a 1.39-second H.264/AAC 1280×720 file with zero rotation metadata. Full decoding passes. Pixel samples confirm the originally left/right red/blue markers became top/bottom in the encoded file (top RGB 192,99,91; bottom 108,136,192). An extracted frame was visually inspected and has upright labels. Hidden browser rendering initially produced an audio-only test file; rerunning the synthetic suite visibly produced the verified video. Physical Android hardware and its native fullscreen/permission dialogs are not claimed as tested. No real event videos or premiere settings changed.

## Permission gesture, switch icon and whole-screen fullscreen

Requested on 10 December 2026. A live check reproduced a pending camera request with its Allow button disabled. The request now invokes getUserMedia synchronously when Memories is tapped, before navigation/API awaits; public navigation preserves the current document/build query. Allow camera remains enabled while a native prompt is pending and explicitly retries it. Every resulting stream is stopped; late resolution/rejection cannot overwrite a newer request. A pending permission probe can no longer indefinitely block capture startup.

The text Front/Back controls are replaced by one accessible SVG camera-switch icon based on the supplied reference. Refresh has its own icon on the opposite side of Record. Fullscreen now requests document.documentElement rather than only the camera shell, then requests native landscape. A blocked native rotation is shown explicitly; genuine wide source/viewport checks remain. No CSS fake rotation or portrait compositing is added.

52 Node checks pass, including synchronous native invocation, pending retry, stale-result ordering, document-root fullscreen targeting and lock ordering, plus earlier access/camera checks. Browser QA reproduces an ignored prompt, confirms Allow stays enabled, successfully retries to a zero-live-track state, opens a native fullscreen wide camera despite an old pending probe, and switches using the icon. With Refresh visible, bounding-box checks confirm no overlap among Refresh, Record, switch and fullscreen at 844×390 and 390×844. The icon was visually inspected. Native phone OS rotation and hardware permission dialogs still require device confirmation; the test browser cannot verify the user's Android settings.

## Front/back camera, early permission and native landscape

Requested on 10 December 2026. Memories automatically requests camera/microphone permission and immediately stops its check stream. Requests are shared while pending, remembered after success and only retried explicitly after denial. Front/Back controls select the lens, release old tracks before switching and stay disabled during recording/opening. Full screen opens the selected camera preview automatically once native orientation settling finishes. Recording requires both an actual wide viewport and a genuine wide video feed. Native resizeMode:none is requested; a stale portrait feed is reopened once, then kept blocked if it remains portrait. CSS rotation and portrait compositing from earlier releases are removed. Screen-orientation changes refresh capture. Preview and saved video use matching 16:9 framing of a wide source.

49 Node tests pass, including permission concurrency/cleanup/retry, front/back acquisition ordering, opposite-lens rejection, recording switch guards, real landscape gating and denied/late requests. Browser QA uses the actual permission and capture modules with synthetic camera streams: Memories prompts once and leaves zero live tracks; native fullscreen opens a 1280×720 preview; switching Back→Front→Back leaves only the current stream live; recording disables lens switching; preview reports 1280×720 and all tracks stop. A 390×844 viewport is not CSS-rotated and cannot record; switching to 844×390 automatically starts the wide preview. The recorder suite confirms a persistent portrait source cannot record or composite, plus timer, audio, rotation stop and permission-denial behavior. The resulting H.264/AAC recording passes FFmpeg normalization and full decoding. Live browser verification confirms camera9 assets, Front/Back controls and no CSS rotation rule. Direct HTTP checks confirm the Memories permission hook, permission-stream cleanup, native orientation guard and uncropped camera constraints. No personal videos or premiere settings changed. Physical Android camera hardware and its native permission dialog are not available in this test environment.

## Rotated fullscreen display

The user confirmed the actual recording is landscape and requested rotation of the portrait-looking display. Fullscreen now rotates the complete viewfinder 90 degrees when the browser remains in a portrait viewport, swapping its display dimensions so the camera, Record control, labels and bottom picker fit together. Native landscape locking remains preferred; if the viewport becomes wide, the CSS rotation is removed. The recorder uses the same existing 1280×720 media pixels and framing. Fullscreen's rotated layout is recordable even when the browser's orientation media query remains portrait.

41 Node checks pass, including swapped portrait display geometry, unchanged wide geometry, native lock sequencing and cleanup, plus existing recording and access checks. Browser QA confirms a 390×844 portrait viewport displays an internally 844×390 viewfinder rotated 90°, with Record fitting inside and no rotation warning. Changing to 844×390 removes the CSS rotation; exiting restores the normal page. Published browser verification confirms the rotate8 build and a 90° fullscreen transform in a portrait viewport. No personal clips or premiere settings changed. The media encoder has no changes in this update.

## Upright portrait image inside the landscape frame

The user isolated the failure: the fullscreen page was wide while the live picture remained upright and narrow. The previous contain fit preserved the tall buffer. Fullscreen changes and raw-dimension guards could not make it fill the frame. Capture now requests exact 16:9 with crop-and-scale, falling back to an ideal ratio if unsupported. Preview uses centered object-fit:cover; encoding uses the matching source crop to fill 1280×720. Top/bottom edges from a tall source are omitted. No stretching or rotation is applied. The viewport still must be landscape, while a valid portrait camera buffer is usable.

41 Node tests pass, including crop geometry and equal scale for tall, square and wide sources, ratio fallback, denied permission, late release and temporarily missing pixels. Browser QA uses a persistent upright 360×640 stream, verifies the native cover style and a circular shape remaining circular, records video and audio, and confirms encoded 1280×720 metadata. That portrait-input recording passes FFmpeg normalization and full decoding as H.264/AAC; an extracted frame was visually inspected. Existing timer, wide input, idle compositing, rotation stop and denied-permission checks also pass. The published page initially showed an older cached build; reload loaded frame7 and computed live object-fit:cover. Direct HTTP checks confirm frame7 HTML, cover CSS and the landscapeCrop encoder. No personal videos or premiere state changed. Physical Android hardware remains unavailable here.

## Simplified automatic landscape camera update

Full screen now requests native landscape orientation and uses a rotated landscape layout when orientation locking is unsupported. The fullscreen wrapper leaves the inner recorder free to rotate. Resize/orientation listeners refit the frame; exiting releases an acquired orientation lock. An actual portrait video source remains blocked, including in the rotated layout. Physical camera negotiation and native phone locking still require device testing.

The name and prompt replace HD, frame-rate and format text at the top. The center message, crosshair and duplicate lower caption are removed. The gold Full screen action is highlighted, and Choose video occupies its own bottom bar. Preview hides that bar; Reshoot restores it. The timer, clock, event title and vintage finish remain in both the live view and encoded video.

35 Node checks and the build pass. Browser QA confirms the simplified copy, highlighted button, native fullscreen wrapper, portrait-to-landscape layout, refitting after rotation, hidden site chrome, bottom picker, preview and reshoot. The synthetic recorder suite passes portrait rejection, wide-source recording, elapsed time, audio and track cleanup. Its new 1280×720 H.264/AAC recording fully decodes after FFmpeg normalization; an extracted frame was inspected for the simplified baked-in labels. Live browser verification also confirms the new labels, removed technical text, highlighted button, bottom picker and landscape fullscreen with hidden site chrome. Public and protected HTTP smoke checks pass. No personal videos or premiere state were changed. In-app native fullscreen screenshots have scaling artifacts under viewport emulation, so physical-phone sizing is not claimed as tested.

## Full-screen landscape and selected editing update

The camera frame now includes Full screen / Exit full screen before camera permission or recording. Native container fullscreen is attempted; a CSS viewport fallback hides the site header/footer, removes scrolling and retains the recording controls. Fullscreen is owned by the camera view rather than by media-track cleanup, so preview and reshoot retain it. This version predates the automatic orientation request described above.

The earlier portrait-to-landscape crop is removed. Preview and encoding preserve the entire actual wide source with proportional fit. Both viewport orientation and video element source dimensions must be landscape before recording. Rotation or a portrait feed blocks/stops recording. Refresh camera is available for a stale portrait stream after rotation.

33 Node checks pass, including full-source fitting, portrait-feed rejection in a wide viewport, password-protected selected deletion, stale selection rejection and preservation of unchecked prompts. Browser QA passed the visible Full screen button, exit, viewport-sized fallback at 844×390, hidden site chrome, contained source preview and Record remaining inside the frame. The synthetic camera test verifies a portrait input is rejected in landscape, then records a real wide input with audio, watermark/timer, rotation stop and clean track release. The resulting 1280×720 H.264/AAC file passed FFmpeg normalization and full decoding.

Memories has an Edit memories link. Browser QA confirmed current-video checkboxes, two-item selection count, deletion confirmation and organizer password/code gating after logout. Destructive deletion semantics were checked with temporary database/media fixtures. The published Full screen control was also checked: it hides the site header, keeps Record accessible, and uses contained framing. The live Edit memories link opens the organizer-code form. Public/organizer/premiere HTTP checks passed. No personal footage or premiere was changed during verification. Physical phone camera negotiation and native phone fullscreen are not claimed as tested.

## Current-only private review update

Private review now lists only current takes. Older take media and metadata exports are excluded. View and Delete controls appear for saved originals while processing is pending. The /review route remains private even with a trailing #/ fragment; public navigation uses root links so it cannot accidentally replace review with the capture funnel.

The form calls its existing separate credential “Organizer access code.” It remains distinct from the premiere code. The private ignored organizer-access.txt file supplies the code and review link; no credential was changed or added to the public source.

30 Node checks pass. New checks cover current-only private/media/export access, deletion before processing, no older-take revival, cancelled queued/running jobs, blocked late completion and harmless cancelled-job failure reports. Browser QA confirmed one current card, immediate original playback, Delete visibility and its confirmation dialog. Deleting a disposable local original through the authenticated backend left the review empty, without resurfacing its older take.

Live checks confirmed organizer-code login, public playback restrictions, and a current-only private list. Two disposable originals were uploaded into a free prompt slot. The earlier take was excluded from private playback/listing; the latest remained viewable through the original. Deleting that latest take before processing cleared the prompt, cancelled both preparation jobs and did not revive the older take. Both synthetic originals and jobs were removed. The live /review#/ URL displays the organizer-code form correctly. No personal clip or premiere was changed.

## Camcorder and reshoot update

The published update replaces the upload form with name → vibe → in-frame camera → preview → upload. The consent checkbox is removed. Existing saved vibes display checkmarks and can be reshot. A saved replacement changes one current person/prompt slot while preserving earlier originals; unfinished/failed replacements cannot erase the previous valid take. A stale replacement ID is rejected. New compilation snapshots include only current approved takes and require fresh Chezka approval after a changed take.

Public Memories displays current locked cards, including preparing clips. Public individual playback and originals return 403 even after premiere unlock. The protected /review page shows every retained take, permits original preview before processing, and has a Premiere switch for the newest completed film. Opening the switch does not compile a film or remove its code. Closing it unpublishes all films. The switch was tested in both directions using a disposable local test film.

27 Node tests pass, covering replacement scope/staleness, one-current-take behavior, fallback after failure, retained originals, timeline invalidation, unplayable public memories, protected original fallback and organizer-only premiere control, plus prior access/recording checks. Browser QA passed name/vibe flow, preview, upload without consent, selecting the same file again, reshoot replacement, saved checks, locked cards with no video elements/play controls, separate review login, private original playback, review navigation and premiere on/off controls. Phone 390px and desktop 1440px layouts were inspected; the Record button stays within the camera frame. The live published funnel was also checked in the browser.

A visible synthetic-camera browser test passes idle-preview compositing avoidance, portrait guard, live timer/frame delivery, rotation stop, nonempty landscape output, duration, track cleanup and denied-permission handling. It uses the production recorder class without hardware camera/microphone. The H.264/AAC 1280×720 recording passed FFmpeg normalization and full decoding. An extracted encoded frame visibly contains the vintage treatment, contributor, prompt, timer, actual UTC+8 clock and event title.

Native video handles idle preview; compositing runs only while recording at a target 24fps, with cached context/HUD and a lower bitrate. Polling skips unchanged data and pauses on the camera step. These changes address observed sources of extra work; physical phone performance remains unmeasured.

## Current production checks

Unauthenticated home, review shell, session, locked gallery, checklist, notes and QR returned 200 without platform credentials. Anonymous organizer access returned 401; a code-free guest session still returned 403 for organizer actions. Premiere metadata and film bytes required the separate code. The configured code unlocked successfully; individual videos remained locked. Organizer login worked, compilation without explicit approval returned 409, and cross-origin writes returned 403.

Two actual camcorder test recordings were uploaded into a free name/prompt slot, avoiding personal footage. The second upload became its only current take, while the earlier original stayed available to the organizer. Stale replacement was rejected with 409; private original playback and byte ranges passed before processing. Public moving-video/original requests returned 403. The [hosted worker](https://github.com/chezkarev/all-that-weve-become/actions/runs/48239857356) prepared both recordings and their thumbnails; status checks confirmed only the replacement was current. The test originals, derivatives and jobs were removed afterward. No event film was compiled or published during these checks.

## Deployment and source

- Native Sites production deployments succeeded at https://all-that-weve-become.unhurriedmesa16.chatgpt.site.
- Source is committed and pushed to the public repository https://github.com/chezkarev/all-that-weve-become. Before publication, all 97 committed source blobs were checked for known production credentials, prior gathering codes, token patterns and private-key markers; no findings. No private local configuration or uploaded media was tracked.
- D1 schema migrations applied; production reads and writes the actual database.
- R2 originals, processed clips, thumbnails, soundtrack and film were stored and retrieved through the real authenticated backend.
- Approved clips and the completed film survived application redeployment. A new guest login could still retrieve the approved gallery and film.
- Runtime secrets are encrypted in Sites. GitHub has encrypted `SITE_URL`, `WORKER_TOKEN`, and `OAI_SITES_SERVICE_TOKEN` secrets. No credential, media upload or generated film is tracked in Git.
- No paid subscription was created. Repository Actions is enabled using standard `ubuntu-latest` runners, which [GitHub documents as free for public repositories](https://docs.github.com/en/actions/concepts/billing-and-usage). These workflows configure no paid larger runners, artifact uploads or caches.
- Public HTTP checks without platform credentials passed: home and QR 200, anonymous gallery 200, admin 401, code-free upload session 200, guest gallery 200, guest admin 403, organizer login/desk 200 and cross-origin write 403. Friends need no ChatGPT sign-in. Premiere metadata and direct film bytes returned 401 before unlock; the configured premiere code unlocked successfully. Choosing Chezka did not grant admin access. Organizer authentication passed, an unconfirmed compilation returned 409, and cross-origin writes returned 403. No platform bypass token was used.
- [GitHub Linux CI](https://github.com/chezkarev/all-that-weve-become/actions/runs/48098848433) passed all 15 backend tests, build and both real FFmpeg tests. [The hosted worker](https://github.com/chezkarev/all-that-weve-become/actions/runs/48099477313) processed four actual synthetic cloud uploads successfully.

## Backend and scheduling checks

20 Node tests pass against real temporary SQLite and filesystem storage: code-free public access, six-name validation, actual completed-upload/category checklists, resumable ownership, cross-origin rejection, separate admin authentication, explicit approval of the current timeline, scheduled approval, invalidation after edits, rejection of legacy queued and expired unapproved renders, premiere-only code, direct film protection, publication/time gates, range playback, cutoff and sealed notes. Build and JavaScript syntax checks pass.

Scheduled rendering now requires Chezka’s explicit approval bound to the current clips, trims, ordering, selected notes and film settings. A changed edit requires approval again. Scheduled polling cannot approve an edit on her behalf.

## Browser and visual checks

The updated site was checked at 390-pixel mobile and 1440-pixel desktop widths. Upload controls are on the landing page with six fixed names; the former photo is removed. A synthetic video was selected through the real browser file picker and uploaded with no code. Its contributor and moment category became checked, and the public counts persisted after reloading. The premiere gate and separate organizer login were checked.

A visible browser test recorded an animated synthetic camera source and synthesized audio through the same MemoryRecorder class used by the site. Landscape-start enforcement, elapsed timer, rotation auto-stop, nonempty output and track cleanup passed. FFprobe found actual H.264 video at 1280×720 plus AAC audio in the saved 1.4177-second recording. This actual browser file also passed FFmpeg normalization and full decoding. An earlier hidden-tab test exposed an audio-only recording; the recorder now rejects hidden starts, stops when backgrounded and verifies actual video dimensions before accepting a recording.

No physical camera or microphone was used in these automated checks. Real iPhone/Android hardware, device orientation locks and browser-specific MediaRecorder support remain unverified.

## FFmpeg checks

All three Python renderer tests pass with real FFmpeg/ffprobe: malformed-media rejection; live WebM with no container duration (packet-based duration recovery and normalization); and mixed MP4/WebM/rotated MOV/HEVC sources, silent/voiced audio, crop/letterbox, H.264/AAC, 30fps, 720p film and 1080p conversion, captions, warmth, grain, titles, crossfades and music ducking. The resulting film is fully decoded.

## Production upload-to-film check

Four concurrent synthetic uploads passed through the **actual cloud database, multipart storage, job leases and local FFmpeg worker**. Checks covered portrait/rotated/HEVC/landscape sources, processing, moderation, restricted originals, byte-range playback, ordering, trimming, approved letters, sealed capsule notes, soundtrack upload, render idempotency, publishing and unpublishing.

The cloud film was **43.266667 seconds**, **1280×720 H.264**, with audible audio, and **2,241,631 bytes**. It was downloaded after application redeployment and fully decoded without errors. Decoded audio RMS was 663.3, confirming non-silent audio. This was synthetic test footage, not event footage or a placeholder premiere.

A second end-to-end run used the [GitHub-hosted Linux renderer](https://github.com/chezkarev/all-that-weve-become/actions/runs/48100011020), with no local rendering worker. It processed the approved cloud timeline, rendered and stored a **43.402-second**, **1280×720 H.264/AAC** film of **1,808,140 bytes**, then passed actual download, full decoding, publication/unpublication and fresh-session persistence checks. The hosted worker and CI both completed successfully. Future queued uploads and due films can be processed by the enabled hourly workflow without this computer or browser remaining open.

Synthetic source clips, playback copies, thumbnails, test film, jobs and messages were removed; event settings were restored. The gallery and premiere contain no test memories or published test film. Disabling music preserves its source object by design, so the small unused synthetic sine-wave soundtrack may remain unreferenced in storage. No personal footage was uploaded.

## Updated recorder check in production

A saved 1.4177-second browser recording with real H.264 video and AAC audio was uploaded to production without a code. Its public contributor and category checklists updated from the completed original; pending video playback remained hidden. The [hosted worker](https://github.com/chezkarev/all-that-weve-become/actions/runs/48234815670) successfully processed it, produced a 1280×720 playback copy and thumbnail, and left it awaiting Chezka’s moderation. Compilation without explicit approval was rejected. The disposable original, playback copy, thumbnail and job were removed, restoring the public counts. No event film was compiled during this check.

The deployed HTML, main script, recorder and stylesheet return 200. The removed mood-board photo returns 404.

## QR check

An independent ZXing decoder read the generated QR matrix and confirmed the exact deployed origin. The SVG is printable; `/invite.html` provides an invitation layout. The QR contains no credential and opens the public upload page directly. Only the premiere asks for its separate code.

## Remaining blockers and limitations

1. **Timing:** hourly GitHub polling can delay preparation/render start by up to an hour plus provider queue delay. Exact-time operation requires a more frequent event-only schedule or a permanent worker. Compilation start and premiere remain separate. Scheduled workflows in inactive public repositories may also be disabled by GitHub after 60 days; check the workflow before the event.
2. **Immediate dispatch:** the optional repository-only Actions-write credential is not configured. Generate Compilation queues real work for the next scheduled run; organizers can also start the workflow from GitHub. This is not an immediate-dispatch guarantee.
3. Event dates, cutoff, compilation and premiere times remain unset rather than invented. Enter them in the organizer desk using Asia/Manila time.
4. Physical mobile devices, mobile-network interruption recovery, event-scale load and a separate physical device remain unverified. A fresh code-free guest session was tested.
5. No bulk ZIP endpoint, offline/background uploads, service-worker cache or automatic application deployment from GitHub push is implemented. Backup/export tools and a web manifest are present.
6. Platform storage/bandwidth allowances are not exposed as a guaranteed free allocation. Original upload reservations, derivatives and retained film versions consume storage. Confirm event capacity before use. If the repository becomes private again, verify a blocking $0 Actions budget before allowing hosted jobs.

Setup, recovery, backup and organizer instructions are in `README.md`. Private access instructions are in ignored `organizer-access.txt`; transfer them to a password manager and do not commit or share that file.
