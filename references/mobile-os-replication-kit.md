# Pure-Web Mobile OS MV Replication Kit

Production blueprint for replicating or creating After Effects / Alight Motion-grade Mobile OS kinetic music videos using **100% pure HTML/CSS/SVG + genuinely fetched public web assets** (zero reference-video crops), deterministic `renderAt(t)` frame evaluation, C² spline motion continuity, parallel GPU-accelerated `6x`/`8x` Gaussian-tent subframe RSMB rendering, and dense all-frame eye-comfort A/B parity QA.

Pairs with [`scripts/fetch_web_mv_assets.py`](../scripts/fetch_web_mv_assets.py), [`scripts/homography_css3d_solver.py`](../scripts/homography_css3d_solver.py), [`scripts/pixel_anaglyph_audit.py`](../scripts/pixel_anaglyph_audit.py), and [`ae-kinetic-mv-rig.md`](ae-kinetic-mv-rig.md).

---

## 1. 100% Pure-Web Asset Sourcing (Zero Reference-Frame Crops)

Never crop or export icons, map tiles, portraits, or UI screenshots from a reference `.mp4`. Every bitmap and font must come from a verified public HTTPS URL or procedural SVG and be indexed with SHA-256 checksums in `assets/web_assets/manifest.json`.

### Automated Asset Fetcher (`scripts/fetch_web_mv_assets.py`)
```bash
# Inspect supported official app icon slugs
python -B scripts/fetch_web_mv_assets.py --list-icons

# Fetch album art, Spotify portrait, stitched street map, official icons, and offline Google Fonts
python -B scripts/fetch_web_mv_assets.py \
  --out ./assets/web_assets \
  --artist "Artist Name" --track "Track Title" \
  --spotify-artist-id "<22-char-id>" \
  --map-lat 38.6270 --map-lon -90.1994 --map-zoom 17 --map-grid 4 \
  --icons default --fonts default --json

# Re-verify SHA-256, binary headers, PIL dimensions, and zero-ref-crop provenance
python -B scripts/fetch_web_mv_assets.py --out ./assets/web_assets --verify-only
```

### Sourcing & Validation Rules
1. **Artwork & Artist Portraits**:
   - Album cover: iTunes Search API (`artworkUrl100` upgraded to `1400x1400bb`).
   - Artist portrait: Spotify oEmbed upgraded to `640x640` (`ab6761610000e5eb<24-hex>`), plus a deterministic face-centered `512x512` PNG avatar crop derived strictly from that web portrait.
2. **Stitched Street Map Tiles + Color Grading**:
   - Fetch a `4x4` grid at `z=17, scale=2` (`512x512` per tile -> `2048x2048` `map_light.png`) so high zoom-ins and diagonal pans never pixelate.
   - Apply Google Maps warm-neutral light UI grading directly in CSS:
     ```css
     .map-tile-img { filter: saturate(0.42) brightness(1.05) contrast(0.92); }
     ```
3. **Official 512px App Icons & Binary Validation**:
   - Source from iTunes Lookup (`bundleId` -> `artworkUrl512`), Google Play (`og:image` normalized to `=s512`), or Wikimedia Commons (`iiurlwidth=960` padded onto a `512x512` RGBA squircle).
   - Reject HTML error pages (`<!doctype`/`<html`/`<title>`), enforce `width >= 128 && height >= 128`, and verify `RGB`/`RGBA` via Pillow before saving.
4. **Offline Deterministic Fonts**:
   - Download Latin `.woff2` binaries (`b"wOF2"` header check) into `assets/web_assets/fonts/` and generate `fonts.css` with `font-display: block`.
   - Before capturing frame 0 in Playwright, await `document.fonts.ready` AND run a DOM audit asserting `broken_imgs === 0` and `ref_assets_hits === 0`.
5. **Centralized `window.CREDITS` Parameterization (`src/config.js`)**:
   - Bind every diegetic string (track title, artist, reviewer handle, dates, clocks, location, keyboard banner) via `data-c="key"` attributes populated from a single `window.CREDITS` object so any track or creator can re-skin the entire MV in one file while preserving exact benchmark strings.

---

## 2. Pure HTML/CSS/SVG Mobile OS Component Patterns

Treat the entire MV as **one continuous physical OS camera relay** rather than disconnected `<section>` slides:

| OS World / Component | Verified Structural Pattern & Key Tokens |
| :--- | :--- |
| **iOS iMessage + Apple Music Card** | Pure `#000000` ground; centered `124x124` header avatar + `Name ›`; `#383332` card (`border-radius: 42px`) with `18px`-rounded album square and crimson `#D93848` pause ring + `||` bars; outgoing `#0F7CF7` bubble growing leftward while typing; incoming `#262626` large bubble (`border-radius: 68px`). Start zoomed `~5.5x–6.1x` directly on the album square inside the card and physically zoom out—never opacity-crossfade a fake cover overlay. |
| **Google Maps Review & Live Map** | Stack the dark iMessage viewport as a rounded (`32–34px`) **embedded attachment card** inside a white `#FFFFFF` Local Guide review sheet (`Just / another / white` words popping down from `translateY(-18px)` `#9AA0A6` -> baseline `#202124`). Scroll continuously upward off the review onto `#EEF4F5` bottom tabs (`Explore / You / Contribute`), graded `map_light.png`, `#1A73E8` GPS dot + radial blue halo, white-outlined rotated blue road label (`#1A73E8`), category chips, and search-bar typing. |
| **Android Recent Apps Switcher** | Scale down the **actual live app viewports** into rounded cards (`border-radius: 42px`) on pure `#000000`—never draw fake miniaturized duplicates. Float `[32px icon] AppTitle` headers **ABOVE** each card on `#000000` (not inside the card), and pin the circular `#7A7A7E` `✕` button + `Close all` label centered near the bottom edge (`y ~85–95%`). Keep live typing active inside the incoming card while swiping. |
| **Google Calendar (Day -> Month -> Sheet)** | Start in Day View (`#10A5E0` cyan event block). Expand the `#EEF2F6` Month Drawer downward from beneath the top bar so Day View pushes smoothly off-screen; animate the `#9EBBF8` month pill text (`D -> Dec -> December`) and selected-day circle jump; zoom onto upper grid rows while raising a rounded `#F6F8FA` Event Sheet (`border-radius: 38px 38px 0 0`) with top-left `✕` **over** the visible month numbers, then shrink the live sheet directly into the Home Screen `Calendar` squircle icon. |
| **OriginOS Home, Lock Screen & Control Center** | Pan seamlessly from white Calendar widgets (horizontal `#138E43` event pill growth) up to `#000000` Lock Screen (`font-weight: 200` ultra-light clock + `#333333` date pill) and down into `Shortcut center`: top `4-app` row, `3x3` circular toggles (**Circle TOP, Label BELOW**, solid `#FFFFFF` active toggle), and 2 vertical capsule sliders (`rotate(-90deg)` bottom-to-top lyric text + white -> dim -> `#F6C430` golden amber color ramp). |
| **Embedded-UI-in-Bubble Continuity Twist** | When transitioning from full-screen Control Center into dark WhatsApp, **embed the live Control Center component INSIDE the outgoing `#1D7A46` green photo+caption bubble** (`border-radius: 30px`, inner panel `border-radius: 22px`). Pull the camera out to wrap the green bubble border, typing caption, and `✓✓` timestamp around the live UI—never leave Control Center as a stuck `position: fixed` overlay covering the chat. |
| **Dark WhatsApp + Android Gboard** | `#000000` chat + `#292D31` Gboard occupying the lower half (`y=480..1080` on `1080x1080`). Suggestion strip (`h=136px`): left 4-square grid icon, **3 EQUAL flex columns** separated by `1.5px` `#42474C` dividers, and clean right mic icon (no background circle). Keys (`#474B4F`, `radius: 12px`, `gap: 10px`): number row `108px`, alpha rows `114px`. On each struck key, display a taller floating `#5C6166` popup badge rising `~80px` above the key. |
| **Unified Home Zoom-Out -> 3D Icon Scatter** | Morph the shrinking app screen directly into its `172x172` (`border-radius: 25.5%`) squircle slot on a `4x2` `#000000` Home Screen and zoom out with `transform-origin` anchored on that slot (no staggered opacity pop-in). For the finale (`perspective: 1100px`), implode icons + detached clock/date characters into center with orbital swirl velocity and settle along curved 3D arcs with true `rotateX`/`rotateY`/`rotateZ` foreshortening. |

---

## 3. Deterministic 6x RSMB & Causal Camera Relay Engineering

### Multi-Worker Parallel Playwright + NVENC `6x` `tmix`
- Split total frames across `4–6` `ProcessPoolExecutor` headless Chrome workers (`--use-gl=angle --enable-gpu --force-color-profile=srgb --force-device-scale-factor=1`), capturing JPEG (`quality=94`) via CDP `Page.captureScreenshot` and piping directly into FFmpeg `image2pipe`.
- Sample `6` centered shutter offsets (`shutter = 0.80`) **clamped strictly within the frame's shot interval** `[CUTS[si], CUTS[si+1] - 0.002]` so shutter integration never bleeds across a hard shot boundary:
  ```python
  off = ((k + 0.5) / sub - 0.5) * shutter
  ff = max(lo, min(hi, idx + off))
  ```
- Weighted symmetric `tmix` filter graph (`pc -> tv`, `bt709`, `yuv420p`):
  ```text
  tmix=frames=6:weights='1 2 3 3 2 1',select='eq(mod(n\,6)\,5)',setpts=N/(24*TB),scale=in_range=pc:out_range=tv:flags=lanczos,format=yuv420p
  ```
- Probe encoders GPU-first (`h264_nvenc -preset p4 -rc vbr -cq 17 -b:v 0` -> `h264_qsv` -> `libx264 -crf 17`), concat chunks with `-c:v copy`, and mux `-14 LUFS` audio as `AAC LC 192k 48kHz stereo` with `-movflags +faststart`. Typical throughput: **~28s total for 424 frames (2,544 subframes)** across 6 workers on consumer RTX GPUs.

### Frame-0 Hold Lock (`ff <= 0.85`)
- **Problem**: Centered `6x` shutter sampling on Frame `0` samples forward fractional times (`ff > 0`). If an aggressive `expoOut` zoom-out or rotation starts immediately at `ff = 0`, Frame `0` accumulates smeared frames and ghosts underlying UI text onto the opening cover.
- **Hard Rule**: Lock opening camera scale, translation, rotation, and velocity-coupled blur completely flat for **`ff <= 0.85`** (first keyframe `[0, val]` repeated at `[0.85, val]`, blur enabled only for `ff > 0.85`) so all 6 subframes of Frame `0` stay 100% razor sharp.

### Velocity-Coupled SVG Directional Blur
For 24fps extreme whip-pans, fast Recent Apps swipes, and vertical keyboard snaps where shutter displacement exceeds natural `6x` subframes, pair `tmix` with a lightweight `<feGaussianBlur stdDeviation="dx dy">` filter reset cleanly to `filter: none` whenever `dx <= 0.25 && dy <= 0.25`:
- Opening zoom burst: `dx ~3.5, dy ~1.5` (strictly `ff > 0.85`).
- Horizontal whip-pan / Recent Apps swipe: peak `dx ~18–22, dy ~0.8–2.5`.
- Vertical keyboard snap-up / dismiss: peak `dx ~1, dy ~14`.
- Radial 3D swirl burst: short decaying `blur(10px -> 0px)` coupled with high angular spin across the 6 subframes.

---

## 4. Visual-First A/B Parity Loop & Verified Fixes

### Fast Iteration & Delivery Gate
1. **Fast `--ab` Loop (~5s)**: Render `36–37` critical keyframes covering all shots, typing beats, and blur peaks (`--ab --sub 1` for layout, `--sub 6` for motion-blur verification) into a side-by-side contact sheet (`L=ours | R=ref`). Always reserve a dedicated **`26px` dark label bar ABOVE** each pair so top OS headers are never occluded.
2. **Adversarial Visual Audit First**: Inspect every shot row in `ab_sheet.jpg` for structural/layer defects before tweaking easing curves; never blame fonts/assets while wrong z-order, missing chrome, or wrong transitions remain visible.
3. **Full Production QA Gate**:
   - Pure-web check: `0` `ref_assets` hits, `0` broken images, `0` JS `pageerror`s, `manifest.json` SHA-256 verified.
   - Technical check: `ffprobe` exact resolution/fps/frames/`H.264 Main yuv420p bt709`/`AAC LC 48kHz 192k`, `faststart` (`moov` before `mdat`), `loudnorm` near `-14 LUFS` (`true peak < -1 dBTP`).
   - Full-frame `Candidate-vs-Reference` SSIM/PSNR across all frames (never substitute self-SSIM).
   - If project folder names contain spaces, expose a space-free NTFS hardlink (`previews/<slug>.mp4`) for reliable HTTP 206 mobile preview playback.

### All-Frame Eye-Comfort & Dense Motion QA Gate
Auditing only 36–37 sparse keyframes hides mid-shot freezes, stop-and-go braking, and inverted pans (benchmark baseline: `mean_jerk=5.39` vs ref `2.66`, `93` dead-static frames vs ref `29`, `max_jerk=90.23`, `51` inverted-flow frames). Enforce this 4-step gate on every replication and production master:
1. **Dense Pre-Edit Telemetry**: Extract **all-frame** optical flow, velocity, jerk, and `6` full-coverage contact strips across the entire clip before editing tracks so zero mid-shot stalls or wrong-way pans escape review.
2. **C² Spline Continuity (No Stop-Start `evalTrack`)**: Replace multi-waypoint `easeInOut` `evalTrack` curves (which brake velocity to `0 px/s` at every intermediate waypoint) with **C² monotone Hermite / Catmull-Rom splines** plus continuous subtle 3D camera inertia.
3. **`8x` Gaussian-Tent Subframe RSMB**: Replace harsh on/off SVG/CSS blur toggles and flat `6x` stepping with **`8x` weighted Gaussian-tent subframe `tmix`**:
   ```text
   tmix=frames=8:weights='1 2 4 6 6 4 2 1',select='eq(mod(n\,8)\,7)',setpts=N/(24*TB),scale=in_range=pc:out_range=tv:flags=lanczos,format=yuv420p
   ```
   Verified benchmark improvement: `mean_jerk=2.61` vs ref `2.66`, `max_jerk=40.31` vs `41.60`, `static=22` vs `29`, `frozen_vs_ref=0`, `SSIM +0.031`, `PSNR +0.61 dB`.
4. **Numeric Motion Gate + Dual LR/TB A/B Video Delivery**:
   - Require `cand_mean_jerk <= 1.25 * ref`, `cand_max_jerk <= 1.25 * ref`, `cand_static <= 1.4 * ref`, and `frozen_vs_ref == 0`.
   - Auto-render BOTH **`hstack` (`1440x720`, Left=REF | Right=OURS, `*_ab_lr.mp4`)** AND **`vstack` (`720x1440`, Top=REF | Bottom=OURS, mobile-friendly `*_ab_tb.mp4`)** comparison MP4s with subtle corner pills and synced audio.

### No-Guessing 3D Rule (Homography + CSS-3D Solver & Red-Cyan Anaglyph Audit)
Never hand-guess 3D camera or tumbling-object keyframes (`tx,ty,tz,rx,ry,rz,s`) or trust global thumbnail SSIM alone (a 30-70px layout shift can still score `SSIM ~0.63`).
1. **Solve 3D Transforms from Reference**: Run [`scripts/homography_css3d_solver.py`](../scripts/homography_css3d_solver.py) (`OpenCV SIFT + RANSAC homography` with anchor + adjacent chaining fallback, decomposed via `SciPy least_squares` in exact Chromium `perspective(P) translate3d(...) rotateX/Y/Z scale(s)` convention, PCHIP-interpolated across blur frames).
2. **Verify via Pixel-Diff & Red-Cyan Anaglyph**: Run [`scripts/pixel_anaglyph_audit.py`](../scripts/pixel_anaglyph_audit.py) (`R=REF, C=OURS`, white = pixel-locked) to measure `EdgeIoU` (dilated Canny IoU), `PixFlowCos` (pixel-wise Farneback directional cosine), `MagRatio`, and `SSIM180`/`SSIM270`, and inspect `anaglyph_3d_zoom.jpg` before any full `8x` render.

### Dead-Ends, Pitfalls & Verified Fixes
| Pitfall | Root Cause | Verified Fix |
| :--- | :--- | :--- |
| **Mid-shot freezes, jerk spikes & inverted pans missed in QA** | Audited only ~37 sparse keyframes (`mean_jerk=5.39` vs `2.66`, `93` static vs `29`, `51` inverted-flow frames) | Run dense **all-frame** optical flow/velocity/jerk + `6` full-coverage strips; enforce `cand_mean_jerk <= 1.25 * ref`, `cand_max_jerk <= 1.25 * ref`, `cand_static <= 1.4 * ref`, `frozen_vs_ref == 0`, and auto-render `ab_lr` + `ab_tb` MP4s |
| **Stop-and-go robotic braking inside shots** | Multi-waypoint `easeInOut` `evalTrack` drops velocity to `0 px/s` at every waypoint | Replace with **C² monotone Hermite / Catmull-Rom splines** + continuous subtle 3D camera inertia |
| **Harsh blur popping / 24fps stepping strobing** | Binary on/off SVG/CSS blur triggers + flat `6x` shutter sampling | Use **`8x` weighted Gaussian-tent `tmix=frames=8:weights='1 2 4 6 6 4 2 1'`** and continuous velocity-scaled blur |
| **Ghosting / text bleed on Frame 0** | `6x` `tmix` samples `ff > 0` where fast `expoOut` zoom-out already started moving | Lock Frame 0 transform + blur keys flat for **`ff <= 0.85`** |
| **Control Center covers WhatsApp chat (`S07–S09`)** | Rendered `#ccpanel` as a fixed top overlay (`z-index: 20`) instead of bubble media | Embed Control Center DOM **inside** the outgoing `#1D7A46` green WhatsApp bubble |
| **Inverted Control Center toggle layout** | Placed `.lab` above `.cir` and tinted active toggles green | Render **Circle TOP, Label BELOW**, with solid `#FFFFFF` active circle |
| **Gboard suggestion strip shifted 25% left** | Built 4 flex columns (1 hidden) instead of 3 equal columns | Use **exact 3 equal flex columns** between grid icon and clean mic icon (no circle bg) |
| **Catastrophic SSIM drop on keyboard entry (`~0.16`)** | Keyboard slid up over `16` frames (`4x` too slow) with bubble hidden (`display: none`) | Snap keyboard up in **`4` frames** with vertical motion blur while scrolling prior bubble visibly off top |
| **Muddy gray screen during app-to-icon shrink** | Applied `.dim09` overlay + `brightness(0.65)` + low opacity while shrinking | Keep `100%` brightness/opacity, animate clean `border-radius: 0 -> 44px`, and morph directly into the crisp app icon |
| **Unwanted white flash between Home & Lock Screen** | Added an artificial white transition cover (`opacity: 1`) at shot boundary | Remove cover; pan continuously upward from white calendar widgets onto `#000000` Lock Screen |
| **Recent Apps headers/buttons misplaced** | Placed `Maps`/`Calendar` headers and `Close all` inside rounded cards | Float `[icon] Title` headers **above** rounded cards on `#000000`; pin `✕ Close all` centered at viewport bottom |
| **Washed-out or clashing map tiles** | Raw tile saturation mismatched native mobile Google Maps look | Grade stitched `2048x2048` tiles via `filter: saturate(0.42) brightness(1.05) contrast(0.92)` |
| **Robotic velocity ramps & typing ghosting** | Multi-waypoint PCHIP flattened AE curves, `shutter=0.80` over-smeared, and `Math.floor(ff)` blended adjacent typing states across subframes | Use overlapping AE easings (`outExpo`/`amTail`/`outBack`/`inOutCubic`), `180°` `shutter=0.50`, `Math.round(ff)` for discrete key/suggestion text, and `inOutCubic` on mid-timeline handoffs |
| **Snap rings, detached 3D scatter labels, & A/B counter drift** | Instant class toggles lacked travel, separate label offsets broke 3D flips, and raw `hstack`/`vstack` drifted timestamps | Slide an independent ring element across cells, nest labels inside rotating 3D icon nodes (`backface-visibility: visible`), keep map labels anchored inside the rotating layer, and normalize `[0:v]`/`[1:v]` via `setpts=N/(FPS*TB)` + one shared counter |
