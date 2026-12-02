# AE-Grade Kinetic Music Video (MV/PMV) & 3D Camera Rig

Portable blueprint for building beat-locked, After Effects / Alight Motion-grade kinetic music videos and UI-driven motion graphics in **any visual skin** (OS/App UI, Editorial Typography, Anime/Manga, Y2K/Glitch, 3D Showcase) using deterministic `renderAt(t)` HTML/CSS/SVG + Playwright + FFmpeg subframe motion blur (`4x`/`6x` RSMB).

Separate the **Universal Motion Engine** (`renderAt(t)`, `CAM_MOVES`, `EZ`, continuity transitions, subframe blur, QA) from the **Theme-Specific Visual Skin**.

---

## 1. Deterministic Architecture & Zero-Clip 3D Stage

Never rely on CSS `@keyframes`, `transition`, or `requestAnimationFrame` for final exports—subframe sampling requires arbitrary fractional timestamps.

1. **Single Clock + `INTRO_DUR` Isolation**:
   - Expose `window.renderAt(tRaw)` as a pure function of time.
   - Evaluate `t = tRaw - INTRO_DUR` so title-card intros run in `[-INTRO_DUR .. 0.00]` without shifting any lyric or beat cue timestamps at `t >= 0`.
2. **Stage & 3D Camera Hierarchy**:
   - `#stage` (target `W x H`, e.g. `1080x1080`, `1920x1080`, `1080x1920`, `overflow: hidden`, `perspective: 1400px`)
   - `#camera-rig` (`position: absolute; inset: 0; transform-style: preserve-3d; transform-origin: 50% 50%`)
   - `.scene` (`position: absolute; inset: 0; transform-style: preserve-3d; display: none` when inactive)
   - `.z-plane` (`translate3d(x, y, z) rotateX(...)` for multi-plane 3D parallax & tilted floor stages, e.g. `rotateX(74deg)`).
   - Z-depth parallax formula: `parX = ctx * (z / 760) + cRy * (z * 0.09)` (mirror on Y).
3. **Zero-Clip / Oversized Bleed Rules**:
   - Give every `.scene` a `.bleed-bg` (`position: absolute; inset: -900px; z-index: -1`, `2880px+`) so steep 3D camera rotations (`rotateX`/`rotateY`/`rotateZ`) never expose corner seams.
   - Oversize full-screen UI worlds (IDEs, Docs, Calendars) to `2200–2600px` with generous padding so headers/sidebars never clip during diagonal pans.
   - Use oversized `clip-path` polygons (`-160%` to `278%`) on `preserve-3d` scenes so tilted 3D children are never sliced at viewport bounds.
   - Keep focal lyrics, cursors, and UI cards inside the **center 85% safe zone**.

---

## 2. Additive Overlapping 3D Camera Chain (`evalCamChain`)

Never let the camera come to a dead stop between shots ("PowerPoint slide" feel). Every move starts while the previous move is in its deceleration tail (**`65%–84%` overlap**; acceptable audit band `60%–88%`), so velocities blend (`V_total = sum V_i`) into curved arcs.

### 6 Calibrated AE / Alight Motion `cubicBezier` Curves (`EZ`)
Use an analytical Newton-Raphson `cubicBezier(p1x, p1y, p2x, p2y)` solver:
- `amTail`: `(0.42, 0.0, 0.356, 1.0)` — crisp launch, long silky tail (hero pushes/zooms)
- `amMid`: `(0.42, 0.0, 0.439, 1.0)` — balanced tracking pans & pull-backs
- `amSym`: `(0.42, 0.0, 0.580, 1.0)` — symmetric ease for subtle floats & transitions
- `amSmooth`: `(0.42, 0.0, 0.498, 1.0)` — wide settling pullbacks & scenic exits
- `amOut`: `(0.42, 0.0, 0.0, 1.0)` — ultra-snappy arrival into soft hover
- `whip`: `(0.68..0.74, 0.0, 0.20..0.28, 1.0)` — fast beat-locked lateral snap

### Chain Math & 3-Beat Vocal Accent Pattern
- Start from `CAM_BASE = { x, y, z, rx, ry, rz }`. Each move `{ s, e, dx, dy, dz, drx, dry, drz, ez }` adds `ez(clamp((t - s) / (e - s), 0, 1)) * delta`.
- Transform order on `#camera-rig`:
  `translateZ(cz) rotateX(crx) rotateY(cry) rotateZ(crz + shRz) translate3d(-cx + shX, -cy + shY, 0)`
- **Gated Beat Shockwave (`shX, shY, shRz`)**: Restrict strictly to `0.35–0.42s` impact windows with exponential decay:
  `Math.exp(-gt * 9.5) * smoothstep(0, 0.03, gt) * (1 - smoothstep(dur - 0.1, dur, gt))`
- **3-Beat Vocal Accent Pattern**: Step 1 push (`amTail`) -> Step 2 curved pull-back/arc (`amMid`) -> Step 3 hero push (`amTail`) -> Step 4 clean exit (`amSmooth`).

---

## 3. Anti-Flicker, Anti-Jitter & Anti-AI-Slop Standards

1. **Zero Audio-Jitter Coupling**: Never bind raw per-frame audio RMS / `beatDecay` directly to UI card scale, opacity, or drop-shadow. Pre-analyze audio into `120fps` `assets/audio_meta.json` and smooth with a **5-tap symmetric kernel** (`sampleAudio(t)`) for EQ bars or subtle glow only.
2. **Zero Non-Determinism**: Never call `Math.random()` inside `renderAt(t)`—use deterministic `Math.sin` or `Math.floor(gt * freq)` hashes.
3. **No Hard-Threshold Blur Toggles**: Never switch CSS `blur()` on `speed > X`. Use `smoothstep` ramps or rely on `4x`/`6x` subframe `tmix` shutter blur.
4. **Smooth Ambient Background**: Interpolate `#ambient-bg` RGB channels via `smoothstep`; when fading out a title card, fade **both** `.bleed-bg` and the incoming `.scene` wrapper together so opaque dark layers never pop for 1 frame.
5. **Pro Editor Title Cards (No Generic SaaS Slop)**:
   - Avoid frosted rounded boxes, macOS traffic-light dots, neon radial blobs, or fake progress bars unless the scene is specifically an OS app window.
   - Use stark matte grounds (`#09090b`), corner safe-frame ticks, clean timecode/FPS metadata, **identical dimensions** when pairing two hero marks (e.g. `176x176px` `1px`-bordered art x `176x176px` monochrome mark), `1px` hairline dividers, and baseline-masked display type with settling `letter-spacing`.
6. **Cue-Locked UI & Orientation Continuity**:
   - Keep lyric cards, popovers, and overlays hidden (`opacity: 0`) until their exact vocal/beat cue.
   - Match real UI state changes (outlined chip -> filled pill + badge + subtle button scale bounce).
   - Keep directional icons (airplanes, arrows, cursors) aligned to their trajectory tangent during launch, arc flight, and landing.

---

## 4. Continuous Transition Vocabulary (Avoid Repetitive 180° Flips)

Mix transitions continuously; never stack generic full-screen flips back-to-back:

1. **Crossfade + Depth Rack Focus**: Outgoing recedes `-140px` in Z + soft `7px` blur while `.bleed-bg` and incoming scene cross-dissolve together.
2. **Shrink & Slide Relay**: Outgoing shrinks to `scale ~0.68` with `border-radius: 36px` and slides `-X` while incoming enters from `+X`.
3. **Iris Dive / Curtain Sweep**: `clip-path: circle(0% -> 85%)` or a fast `540px` gradient foreground blade wipe / vertical 3D crane drop.
4. **Optical Lens Flare Sweep**: Radial + anamorphic horizontal streak (`mix-blend-mode: screen`) sweeping across the wipe boundary while the incoming scene sits **unclipped** below (`z: -10px`)—zero `clip-path` + `preserve-3d` glitches.
5. **Single-Element Handoff (Zero-Shift Rule)**:
   - **NEVER** swap a separate `#stage` proxy icon into a `preserve-3d` tilted child at `t_land` (perspective projection causes a micro-jump).
   - Keep the hero icon **directly inside its final destination container**, hide parent/siblings during Phase 1–2 while flying it along a banked arc to `(0, 0, 0) scale(1)`, then spring-pop sibling tiles (`scale 0.62 -> 1.0`).
6. **Blade Cut / 3D Split Mask + Climax Glitch (1x Max)**:
   - Duplicate scene (`sHalfA`/`sHalfB`) with oversized diagonal polygons -> shear slip (`±28px`) -> 3D parting slabs (`±14deg rotateY`, `±490px` travel) revealing next scene (`z: -110px -> 0`).
   - Lock climax glitch+flash strictly to **`0.20s`** (`Math.exp(-gt * 14)`) with smooth low-freq `feTurbulence` (`baseFrequency="0.006 0.08" numOctaves="1"`, max displacement `10–12px`), feathered chromatic scanlines (`2–5px`, `blur(0.7px)`), and full cleanup outside the window.
   - **Fracture Handoff**: Hide the static center crack stroke at exact `t_split` while revealing duplicate seam strokes on the parting halves so no floating line stays in mid-air.

---

## 5. Pre-Split Kinetic Typography & Deterministic Vector VFX

- **`initKineticLyrics`**: Pre-split text into masked `word`, `char`, or `ae3d` (unclipped 3D Z-stagger + DoF focus blur) spans on load so per-frame updates only touch GPU `transform` and `opacity`. Use a faint (`~0.16` opacity) ghost placeholder when lyric words delay inside a visible modal.
- **Vector VFX**: Deterministic rain (`y = (phase + t * speed) % h`) + expanding ground ripples; articulated SVG limbs with eased joint angles + subtle breathing sine loop (`Math.sin(t * 2.8)`).

---

## 6. Subframe RSMB Render & Quantitative QA Gate

1. **Pre-Render Audits**:
   - `--audit-cam`: Verify every `CAM_MOVES` pair has `next_start_frac` in `0.60–0.88`, zero dead gaps, and intended cumulative camera pose.
   - `--preview`: Render a `12–16` frame (`4x4`) contact sheet of critical cue timestamps in `<10s` and inspect before full encode.
2. **Subframe Motion Blur (`4x` or `6x` RSMB)**:
   - Capture `total_frames * N` sequential JPEGs (`quality=93`) at `t = sf / (fps * N)` from headless Chromium and pipe via `image2pipe` into FFmpeg.
   - Blend subframes with `tmix` (`frames=4:weights=1 3 3 1` for 4x shutter, or `frames=6:weights=1 1 1 1 1 1` for 6x RSMB) followed by `setpts=PTS/N`, then encode H.264 (`crf 17`, `yuv420p`) + AAC `192k`.
3. **Post-Render Quantitative & Visual QA**:
   - **0 JS runtime errors** (`pageerror` empty).
   - **Center-50%×50% Motion Continuity** (`10fps` & `30fps`): Measure `near_static %` specifically on the **center 50%×50% crop** so ambient background motion cannot mask a frozen hero subject (`mean_diff > 1.0`, `near_static < 12%`, `mean_jerk < 1.0` at 30fps).
   - Extract `6fps` transition contact sheets from the final `.mp4` covering complex cuts/handoffs and inspect visually before delivery.

---

## 7. AE-to-Web Replication Guardrails (Verified A/B Audit Rules)

When replicating an existing After Effects / Premiere video 1:1 in pure web (`Canvas2D` / `WebGL` / `CSS 3D`):

1. **FFT Audio Cross-Correlation for Exact Lip-Sync (`±0.005s`)**:
   - Never guess embedded footage start offsets by eye. Dump both master audio and embedded clip audio to `8kHz` mono `s16le` PCM and run NumPy FFT cross-correlation (`irfft(rfft(ref) * conj(rfft(clip)))`) to compute exact `offset_s` (`t_vid = t - offset_s`).
   - Pre-extract deterministic JPEG frames from the embedded video at target FPS so `renderAt(t)` renders exact frames with zero `<video>` seek lag.
2. **Adaptive In-Canvas Shutter-Angle Accumulation (Zero Stepped Ghosting)**:
   - Never fake fast motion blur with discrete alpha-stamped sprite copies (creates stepped text ghosting).
   - Alongside FFmpeg `4x`/`6x` `tmix`, use an offscreen canvas buffer to accumulate `5` subframes (`±0.016s`) on whip-pans (`camSpeed > 180 px/s`) and `11` subframes (`±0.022s`) on rapid drops using exact running average (`globalAlpha = 1 / (s + 1)`).
3. **Pinned-Board Three.js 3D + Single `PerspectiveCamera` (Zero Swimming Objects & Zero Stop-Start)**:
   - Never fake 3D camera pans by shifting Canvas2D layers independently (makes pinned objects "swim" over the board) or using piecewise zero-velocity waypoints (creates stop-start PowerPoint feel).
   - Pin all assets rigidly in 3D world space (`Three.js` `PlaneGeometry` with pre-baked shadows at `z = 0..16`, `D0 = (H/2) / tan(FOV/2)` for pixel-1:1 framing at `zoom = 1.0`) and animate **ONLY 1 `THREE.PerspectiveCamera`** along a C1/C2 continuous curve (tracked from reference video via OpenCV `SIFT + estimateAffinePartial2D(RANSAC)` + zero-phase Gaussian smooth + Catmull-Rom interpolation, or `evalCamChain` with `65%–84%` overlap).
4. **Fast 4-Worker Parallel GPU JPEG Pipeline (`9x` Speedup)**:
   - Never capture lossless `page.screenshot(type="png")` serially in 1 tab (~1.4 fps).
   - Shard frames across `4` parallel `ProcessPoolExecutor` headless Chromium workers launched with GPU flags (`--use-gl=angle --use-angle=d3d11 --enable-webgl --ignore-gpu-blocklist`), capture `jpeg (quality=94)` piped into FFmpeg `tmix=frames=3:weights='1 2 1',select='not(mod(n\,3))'` for real optical shutter motion blur, then lossless `-f concat -c copy` + audio mux (**~90s** for `39s @ 30fps × 3 subframes` = `3,510` 1080×1920 frames).
5. **Feathered Radial Masks, Real Organic Overlays & AE Blur-In Text**:
   - Never use hard `ctx.clip()` circles for AE feathered iris reveals—composite a radial black gradient mask (`~68px` feather).
   - Prefer real organic overlay footage (e.g., film burns aligned by peak-brightness frame via `screen` blend + tint) over synthetic gradients, and reveal text with `opacity + blur(4.5px -> 0) + micro-slide`.
6. **Clean Editorial Side-by-Side & Mandatory Post-Render Final-MP4 Audit**:
   - Never slap neon/boxy pill overlays on top of comparison videos. Stack a **separate `48px` pure `#000000` header bar** above the `hstack` (`AE Original` | `Web Replica` in minimalist white type + `1px` subtle center divider) so zero pixels of the video are obscured.
   - **Mandatory Post-Render Audit (Before Delivery)**: Never stop at pre-render still frames. Always (a) extract & visually inspect actual frames from the **final encoded Side-by-Side MP4** to verify labels, framing, and alignment, AND (b) run Center-50% `mean_diff` / `near_static_pct` / `mean_jerk` comparison against the original AE MP4 (`web mean_jerk <= ae mean_jerk`, `near_static < 12%`) alongside `media_prep.py probe --loudness`.
7. **Binary `.aep` Dissection First, ExtendScript Read-Only Teardown & Radical Honesty Rule**:
   - **Option A — Local AE Installed (100% Exact Blueprint)**: On Windows with After Effects installed, run `& "C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\AfterFX.com" -r teardown.jsx` (use `AfterFX.com`, NOT `AfterFX.exe -noui`; ES3 syntax only; `app.beginSuppressDialogs()`, `CloseOptions.DO_NOT_SAVE_CHANGES`, `app.quit()`). Export every comp, layer, mask polygon, effect param, text document (`font`, `fontSize`, `fillColor`, `Text Animators`), and sample `valueAtTime(t, false)` across the entire `Camera 1` + parented Null chain at 30fps.
   - **AE-to-Three.js Exact 3D Camera Gotchas (Verified)**:
     - In ExtendScript, `ADBE Anchor Point` on a Camera layer IS its **Point of Interest** in parent space (`w_poi = M_par @ cam.anchor`, NOT subtracted!).
     - AE is **left-handed** (`+X` right, `+Y` down, `+Z` into screen): convert points via `(x - W/2, H/2 - y, -z)`, and negate `rot_x(-deg)` when multiplying parent Null matrices.
     - Set `depthTest: false` + explicit `mesh.renderOrder` matching AE layer stacking on coplanar `z=0` Three.js planes so tilted 3D camera views never occlude text behind papers via center-distance transparent sorting.
   - **Option B — Headless Static `.aep` / MCP Ecosystem (No AE Running)**: Use **`forticheprod/py-aep`** (MIT, pure Python ExtendScript-like `.aep` parser) or RIFX chunk parsing (`ldta` `parent_id` at byte offset `132` in 164-byte AE CC 2024+, `btdk /CoolTypeFont` UTF-16BE font names). For live AE/Premiere MCP bridges, see `kumoproductions/mcp-aftereffects`, `solomondivyananth/aftereffects-mcp`, and `hetpatel-11/Adobe_Premiere_Pro_MCP`.
   - **Radical Honesty Rule (No Overclaiming)**: Never claim "0 guesswork" or "1:1" when any part is approximated—explicitly separate what was decoded from `.aep` vs approximated. Always force `scale=in_range=pc:out_range=tv -color_range tv` on MJPEG pipes so `ffprobe` outputs clean `bt709 (tv)`.
