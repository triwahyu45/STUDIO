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
3. **No Hard-Threshold Blur Toggles**: Never switch CSS `blur()` on `speed > X`. Use `smoothstep` ramps or real multi-tap shutter accumulation (in-WebGL `FloatType` accumulation or properly indexed subframe blending).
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
2. **Subframe Motion Blur (`FloatType` Shutter Accumulation or Corrected `tmix`)**:
   - **Preferred (WebGL/Three.js — Zero Lag, Adaptive Taps)**: Accumulate subframes in-WebGL inside a 32-bit float (`THREE.FloatType`) ping-pong render target (`window.renderShutterFrame(base_t)`) across AE's shutter window, piping exact 1:1 target-FPS JPEGs directly into FFmpeg (`-framerate <fps> -r <fps>`). Immune to filter lag, supports adaptive tap counts, and clamps cleanly at hard cuts (see §7.3).
   - **Pure-DOM Fallback (`tmix` Indexing Warning)**: If capturing `total_frames * N` sequential JPEGs (`quality=93`) into FFmpeg `tmix=frames=N`, **NEVER** use `select='not(mod(n\,N))'` — because `tmix` averages trailing `[n-N+1..n]`, `mod(n,N)==0` mixes `N-1` subframes of frame `f-1` with `1` subframe of `f` (~0.8-frame global lag, ghosted text, flash bleed across cuts). Always select the **last** subframe of each group (`select='eq(mod(n\,N)\,N-1)',setpts=N/(<fps>*TB)` — NEVER `setpts=PTS/N` when `-framerate` is already `fps*N`, which drops `(N-1)/N` frames!) and force `scale=in_range=pc:out_range=tv -color_range tv` before H.264 (`yuv420p`) + AAC `48kHz` `192k`.
   - **GPU-First Local Encoding + Auto CPU/RAM Fallback**: Always prioritize local hardware GPU encoders (`h264_nvenc -preset p4 -rc vbr -cq 18 -b:v 0` on NVIDIA, or `h264_qsv` / `h264_amf`) and cap parallel GPU workers to fit VRAM + NVENC session limits (e.g., `4` workers on 4 GB VRAM GPUs). Only fall back to CPU `libx264` when VRAM/NVENC sessions are full or unavailable. Never pipe `stderr=subprocess.PIPE` unread (Windows pipe buffer deadlocks); redirect FFmpeg `stderr` to a log file.
3. **Post-Render Quantitative & Visual QA**:
   - **0 JS runtime errors** (`pageerror` empty).
   - **Center-50%×50% Motion Continuity** (`10fps` & `30fps`): Measure `near_static %` specifically on the **center 50%×50% crop** so ambient background motion cannot mask a frozen hero subject (`mean_diff > 1.0`, `near_static < 12%`, `mean_jerk < 1.0` at 30fps).
   - Extract `6fps` transition contact sheets from the final `.mp4` covering complex cuts/handoffs and inspect visually before delivery.

---

## 7. AE-to-Web 1:1 Replication Craft & Verified A/B Audit Rules

When replicating an existing After Effects / Premiere Pro project 1:1 in pure web (`Three.js` WebGL + `Canvas2D` + headless Chromium):

### 7.1 Complete `AfterFX.com -r` ES3 ExtendScript Deep-Teardown & `.prproj` Cross-Check

Never eyeball curves, fonts, masks, or effects when the source `.aep` / `.prproj` is available:

1. **Local AE Read-Only Dump (Windows)**:
   - Run `& "C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\AfterFX.com" -r teardown.jsx` (always use `AfterFX.com`, NOT `AfterFX.exe -noui`; strict **ES3** syntax only; wrap with `app.beginSuppressDialogs()`, `proj.close(CloseOptions.DO_NOT_SAVE_CHANGES)`, and `app.quit()`).
   - **Mandatory Deep-Teardown Checklist (Zero Guesswork)**:
     - **Footage Disk Paths**: Dump `item.file.fsName` for every `FootageItem` so real frames, textures, and overlays are baked/copied directly instead of faked with procedural `fillRect` placeholders.
     - **Comp Settings**: Dump `shutterAngle`, `shutterPhase`, `motionBlur`, `bgColor`, `frameRate`, `width`, `height`, `duration`.
     - **Per-Layer Switches & Geometry**: Dump `motionBlur`, `collapseTransformation`, `threeDLayer`, `blendingMode`, `trackMatteType`, `inPoint`, `outPoint`, `parent`, `sourceRectAtTime(t, false)`, and **exact Mask shapes** (`vertices`, `inTangents`, `outTangents`, `closed`, `feather`, `opacity`, `expansion`, `mode`).
     - **Effects & Adjustment Layers (`effect.enabled` Gate!)**: Dump every effect parameter AND **`effect.enabled`**. **Critical Pitfall**: Disabled AE effects (e.g., `HDR Compander` with `enabled: false`) still retain modified parameter values in ExtendScript — **always gate effect replication on `effect.enabled === true`**! Capture `Drop Shadow` (`Direction`, `Distance`, `Softness`, `Opacity`, `Color`), `Glow` (`ADBE Glo2`: `Threshold`, `Radius`, `Intensity`, `Composite Original`), `Tint`, `Brightness & Contrast` (`Use Legacy` flag), `Adjustment Layer` stacking position (above vs below 3D hero layers), and parse binary `aRbp` curve LUT points directly from the `.aep` RIFX chunks when ExtendScript exposes opaque `Curves` data.
     - **Text Layers & Animators**: Dump `textDoc` (`text`, `font`, `fontSize`, `leading`, `autoLeading`, `tracking`, `fillColor`, `strokeColor`, `justification`, `baselineLocs`, `boxText`), `sourceRectAtTime(t, false)` at full-visible time, every non-default **Text Animator** property (`Opacity`, `Position`, `Scale`, `Blur`, `Tracking`, `Rotation`), AND exact **Range Selector** settings (`Start`, `End`, `Offset`, `Shape` [`1`=Square, `2`=Ramp Up, `3`=Ramp Down, `4`=Triangle, `5`=Round, `6`=Smooth], `Smoothness`, `Ease High`, `Ease Low`, `Based On`, `Mode`, `Units`), plus `valueAtTime(t, false)` sampled at comp FPS during the reveal window.
     - **Full `valueAtTime(t, false)` Curve Baking (All Animated Layers)**: Sample at comp FPS (`30fps`/`60fps`) for Camera + full parent Null chain (`pos`, `poi`, `up`, `zoom`, `fov`, `dof`), Track Matte shape reveals (e.g., expanding circular irises), Adjustment Layer dims/grades, 3D hero inserts, procedural vector Light Leak comps (`timeRemap`, vector paths, blurs, blend modes), and high-velocity drop curves (symmetric extreme S-curves like `outEase=[0,100], inEase=[0,100]` cannot be approximated by `easeInCubic`).
2. **Premiere Pro `.prproj` Cross-Check**:
   - Decompress `.prproj` (gzipped XML via Python `gzip` + `xml.etree.ElementTree`) to verify whether transitions (iris wipes, dissolves), LUTs, color grades, or cuts live in Premiere or inside the AE Linked Comp — never assume a transition came from Premiere without checking.
3. **Headless Static `.aep` / MCP Fallback (No AE Installed)**:
   - Use **`forticheprod/py-aep`** (MIT, pure Python `.aep` parser) or RIFX chunk parsing (`ldta` `parent_id` at byte offset `132` in 164-byte AE CC 2024+, `btdk /CoolTypeFont` UTF-16BE font names). For live AE/Premiere MCP bridges, see `kumoproductions/mcp-aftereffects`, `solomondivyananth/aftereffects-mcp`, and `hetpatel-11/Adobe_Premiere_Pro_MCP`.

### 7.2 Zero-Jump (`loncat-loncat`) Typography & Exact AE Text Animator Math

1. **Exact Alphabetic Baseline & `sourceRectAtTime` Anchor**:
   - In AE, `aePos.y` is the **exact alphabetic baseline** (`ctx.textBaseline = 'alphabetic'`), verifiable via `sourceRectAtTime(t, false)` and `baselineLocs`. Never use `textBaseline = 'middle'` with guessed vertical offsets.
   - For multi-line text, step baselines strictly by exact `leading` (`y = 0, +leading, +2*leading`) rather than Canvas font-height heuristics.
2. **Fixed Pre-Measured Glyph X Layout (Eliminates Horizontal Jumping)**:
   - Load the exact source font and render text textures at `2x` HiDPI.
   - Pre-measure every character advance **once** at init, adding AE `tracking` (`+(tracking / 1000) * fontSize` per glyph, e.g., `tracking=50 -> +0.05em`), and store a fixed `x[i]` array aligned for `LEFT`/`CENTER`/`RIGHT` justification inside a pivot group at exact `(aePos, rotZ)`.
   - **Never** measure partial substrings (`text.slice(0, k)`) per frame — kerning pairs and center-alignment shift as characters appear, causing visible horizontal jitter (`loncat-loncat`).
3. **Exact AE Text Animator Formulas (Zero Invented Blur)**:
   - Only add character blur if the AE Text Animator actually has a non-zero `Blur` property!
   - **Typewriter Square** (`Shape=1`, `Smoothness=0`, `Opacity=0`, linear `Start 0->100`): crisp binary visibility per char threshold, zero Y shift.
   - **Ramp Up Slide** (`Shape=2`, `Position=[0, +dy, 0]` in layer space scaled by `compScale`, `Opacity=0`, `Offset`, `EaseHigh`, `EaseLow`): for character `i` of `N` drawn at fixed `x[i]`:
     - `p = (i + 0.5) / N`
     - `u = clamp(p - offset / 100, 0, 1)`
     - `w = cubicBezierY(u, easeLow / 100, 0.0, 1.0 - easeHigh / 100, 1.0)` (e.g., `EaseHigh=25, EaseLow=100` -> `cubicBezierY(u, 1.0, 0.0, 0.75, 1.0)`)
     - `dy = effectivePositionAnimY * w`, `alpha = 1 - w`.
   - Verified `< 0.5px` mean A/B shift (`0.00px` theoretical) across full lyric reveals.

### 7.3 Drop Shadows, Dual-Layer Glow, 3D Parallax, `FloatType` Shutter MB & Light Leaks

1. **AE-to-Three.js 3D Camera & Un-Tiled Parallax Stage**:
   - Pin all assets rigidly in 3D world space (`Three.js` `PlaneGeometry` at exact AE `z`, `D0 = (H/2) / tan(FOV/2)`) and animate **ONLY 1 `THREE.PerspectiveCamera`** driven by baked `ae_exact_camera.json` (or `evalCamChain` / OpenCV `SIFT + estimateAffinePartial2D(RANSAC)` + zero-phase Gaussian smooth when no `.aep` exists).
   - **Verified AE Coordinate Gotchas**:
     - `ADBE Anchor Point` on an AE Camera layer IS its **Point of Interest** in parent space (`w_poi = M_par @ cam.anchor`, NOT subtracted).
     - AE is **left-handed** (`+X` right, `+Y` down, `+Z` into screen): convert points via `(x - W/2, H/2 - y, -z)`, negate `rot_x(-deg)` when composing parent Null matrices, and convert AE `+rotZ` to Three.js `-rotZ`.
     - Set `depthTest: false` + explicit `mesh.renderOrder` matching AE layer stacking on coplanar `z=0` planes so tilted 3D views never mis-sort transparent layers by center distance.
   - Never tile a single background plane (`repeat(X, Y)`) unless AE actually uses `Motion Tile`/`Repetile` — match exact single-plane world width/height and rotation.
   - Scope `Adjustment Layer` dim/grade shaders to the exact AE render order (`boardRT -> adj1DimShader -> compRT -> 3D foreground hero layers -> finalShader` with global `adj2Grade` + track matte iris).
2. **Drop Shadows (`Collapse Transformations` Aware) & `ADBE Glo2` Glow**:
   - Check `collapseTransformation` (`CT`) before converting AE Drop Shadow parameters: `CT=true` precomps evaluate Drop Shadow in **comp pixels**, while `CT=false` layers scale distance & softness into **world space** (`worldDistance`, `worldSoftness`). Always pad offscreen shadow canvases by `>= 2.5 * worldSoftness + worldDistance` so wide soft shadows (`>100px`) never clip at plane borders.
   - For `ADBE Glo2`, honor `Glow Threshold` (`Threshold=255` in 8bpc emits zero glow!). For backlit device rims / dual-layer glows, pre-bake or composite an upscaled glow pass (`Screen`/`Add` blend) behind the sharp foreground frame instead of a flat CSS `box-shadow`.
3. **In-WebGL 32-Bit Float (`THREE.FloatType`) Shutter Accumulation + `CT=True` Inner `MB=False` Rule**:
   - **NEVER use FFmpeg `tmix=frames=N,select='not(mod(n\,N))'`** for AE shutter motion blur: `tmix` averages trailing `[n-N+1..n]`, so `mod(n,N)==0` mixes `N-1` subframes of frame `f-1` with `1` subframe of `f` (~0.8-frame lag, doubled moving text, and flash bleed across cuts).
   - **Verified Fast-Path**: Accumulate shutter subframes **inside WebGL** using a `THREE.FloatType` ping-pong render target (`window.renderShutterFrame(base_t)`) spanning `[base_t + shutterStart .. base_t + shutterStart + shutterDur]` (matching `comp.shutterAngle` & `shutterPhase`), and pipe exact 1:1 target-FPS JPEGs across `4` parallel GPU Chromium workers (`--use-gl=angle --use-angle=d3d11 --enable-webgl --ignore-gpu-blocklist`) directly into FFmpeg (`-framerate <fps> -r <fps>`, `scale=in_range=pc:out_range=tv -color_range tv`, `~28–41s` for `39s @ 1080x1920`).
   - **Adaptive Tap Counts (Zero Ghosting & Zero Iris Banding)**: Use `1` tap on static spans, `8` taps on gentle pans, `16` taps on fast whip-pans & rapid drops (with non-overlapping micro-taps — never double-span the shutter window), and **`16 × 4 = 64` analytical GLSL micro-taps** for fast sharp-edged Track Matte irises (`feather=0`) to completely eliminate concentric ring banding at near-zero GPU cost.
   - **Hard-Cut Clamping**: Clamp subframe timestamps strictly within each shot's `[inPoint, outPoint]` cut boundary so bright flashes never bleed across hard cuts.
   - **AE `CT=True` Inner `MB=False` Split-Scene Rule**: When a precomp has `CT=True`, AE ignores the precomp's `MB` switch and obeys each *inner* layer's `MB` switch. Split 3D rendering into `underScene` (`MB=True` -> `camSub`), `sharpScene` (`CT=True` inner `MB=False` -> `camBase` at `base_t`), `overScene` (`MB=True` -> `camSub`), and post-shutter `MB=False` overlays (e.g., `MB=False` Light Leaks rendered once at `base_t`) so razor-sharp precomps never blur during whip-pans.
4. **Procedural AE Vector Light Leaks & Per-Cut Lip-Sync**:
   - Instead of substituting unrelated stock film burns, render the AE light-leak comp's exact `timeRemap` + animated vector bezier paths onto padded 2D canvases with exact AE tints, directional/box blurs, `NORMAL` full-screen peak flash, and `ADD` colored flare tails.
   - For embedded video clips (e.g., phone screens), compute base offset via `8kHz` mono PCM **NumPy FFT cross-correlation** (`irfft(rfft(ref) * conj(rfft(clip)))`), pre-extract deterministic JPEGs at target FPS (zero `<video>` seek lag), AND verify **every individual cut boundary** (`df in [-1, 0, +1]`) — multi-cut sequences can shift by 1 frame across internal splices even when Cut 1 is locked.

### 7.4 Mandatory Post-Encode SSIM + Lag + Center-50% Jerk + 18-Frame A/B Gate & Radical Honesty

Never stop at pre-encode screenshots — pipeline bugs (`tmix` lag, SBS frame trimming, color-range shifts) only appear on the **final encoded H.264 MP4s**:

1. **Clean Editorial Side-by-Side & Exact Frame-Count Lock**:
   - Stack a **separate `48px` pure `#000000` header bar** above `hstack` (`AE Original` | `Web Replica` in minimalist white type + `1px` center divider) so zero video pixels are obscured.
   - Avoid combining redundant `fps=<N>` filters with `-shortest` on already constant-FPS inputs (can silently trim trailing frames); enforce `-r <fps> -frames:v <exact_frame_count>` so Side-by-Side matches source `nb_frames` 1:1.
2. **Quantitative Parity Audit (Directly on Final Encoded MP4s)**:
   - **Probe Gate**: `media_prep.py probe --loudness` — verify resolution, `SAR 1:1`, exact FPS & `nb_frames`, `h264 High`, `bt709 (tv)`, `fast_start_ok: true`, loudness target, and `48px` `#000000` SBS header bar.
   - **Full-Duration SSIM & MAE**: Sample every `0.5s` across the entire duration; report overall mean/median AND explicitly list the **Worst 5 Seconds** (target `>= 0.90` overall SSIM for full `.aep`-backed 1:1 replicas).
   - **Post-Encode Lag (`df in [-1, 0, +1]`) Cross-Correlation**: Test moving shots AND every embedded-video cut boundary directly on the encoded MP4; require `best_df == 0` everywhere (immediately catches `tmix` lag or single-frame cut drift).
   - **Center-50% Motion Continuity & Jerk**: Verify `mean_diff`, `near_static %`, `mean_jerk`, and exact `max_jerk` peak timestamp match AE across both continuous pans (`near_static < 12%`) and drop transitions.
   - **Text Stability Audit (`0.1s` Spacing)**: Sample every lyric reveal at `0.1s` intervals; verify mean A/B ROI pixel shift `< 1.0px` and high ROI SSIM (`>= 0.89`) to prove zero `loncat-loncat`.
3. **18-Timestamp Dense Visual A/B Audit**:
   - Extract an 18-frame side-by-side contact sheet from the **actual final `SideBySide.mp4`** covering intros/irises, lyric reveals, whip-pans, shadows, 3D inserts/lip-sync, light leaks, and outros, and inspect via `read_file` before delivery.
4. **Radical Honesty Rule (No Overclaiming)**:
   - Never claim "0% guesswork" or "1:1 parity" if any curve, asset, or effect is approximated — explicitly separate `.aep`-decoded truth from approximations, and never hide worst-case timestamps or failed lag checks.

---

## 8. Viral TikTok Mobile OS/UI Density & Seamless Audio Loop

Distilled from viral AE/Alight Motion mobile UI edits (`1080x1080` / `720x720`, `24–30fps`):

1. **Diegetic Mobile OS Density ("Ramai") & No Glued Static OS Chrome**:
   - Never float bare text over blank backgrounds; embed 100% of lyrics inside complete native OS chrome (status bars, Dynamic Island, timestamps, unread badges, weather pills, bottom nav/composer bars, avatars, engagement counters) with tight **macro 3D bleed**.
   - **No Glued Static OS Chrome**: Never glue a fixed iOS status bar / Dynamic Island / home bar on top of `#stage`—always embed phone chrome **inside each individual screen inside `#camera-rig`** so macro zooms, vertical scrolls, and Recent Apps / Home Screen pull-outs feel physically real.
   - Alternate high-contrast **Dark OLED (`#000`/`#1C1C1E`) ↔ Light OS (`#F5F5F7`/`#FFF`)** worlds: **Spotify Full-Bleed Lyrics Card** (saturated panel + active/muted hierarchy + transport), **Live QWERTY Predictive Keyboard** (predictive bar swaps + key-press popup), **IG Profile/Notes/Feed** (Notes bubble, stats, engagement bar + caption scale-pop), **iOS Alarm Cards** (lyrics as alarm labels), **Discord Multi-User `#channel`** (AMOLED `#000`, avatars, colored role names, live typing), Calendar month grids w/ colored dots, curved Maps road labels, frosted Control Center, and contrast gags (e.g., `#0078D7` BSOD).
2. **Zero Mid-Video Opacity Fades (Causal Physical OS Gestures Only)**:
   - Never opacity-crossfade between scenes in the middle of a mobile OS/UI MV. Every mid-video cut **MUST** be a causal physical OS gesture: **Notification Tap-Zoom**, **Continuous Vertical Scroll** (e.g. DM → Maps), **Recent Apps Swipe-Right** (`Close all` deck), **Home Screen Icon Portal**, **Top-Down Control Center Pull-Down**, or **Blade Cut 3D Split** (plus **3D Icon Scatter** finale). Soft fade is **ONLY** allowed on the final loop-return seam.
3. **Zero Duplicate / Overlapping Lyrics**:
   - Derive all scene lyric cues from a single non-overlapping timestamp table tied dynamically to `loop_meta.json` (`tRaw = START_SEC + t`) so every lyric phrase is owned by exactly one scene with zero repeats or bleed.
4. **Wide S-Curve Seamless Loop Audio (Normalized BEFORE Fades)**:
   - Normalize the vocal body to **`-14 LUFS` BEFORE** applying wide S-curve (`sin²`/`cos²`) fade-in (`2.5–3.0s`) and fade-out (`3.0–3.5s`) over generous instrumental lead-in/tail so the loop never slams loud ("jedag") at `t=0.00s` (verify via 2x-concat seam RMS check; when splicing stems, cut on bar/beat boundaries with equal-power `acrossfade=d=0.12:c1=qsin:c2=qsin`).
5. **Phrase-Clean Loop Windows (v3 lesson — 1000X case)**: A loop cut is only "smooth" if BOTH cut points sit in instrumental gaps between vocal phrases AND on the beat grid (integer beat count, e.g. 44 beats @ 69.9 BPM = 58.80s..96.60s). Cutting mid-word (e.g. 56.70s inside "kepada ku", 99.90s inside "Lalu aku memandangmu") sounds chopped even under a fade. Procedure: read word-level whisper timestamps, pick gap `[prev_line_end .. next_line_start]`, snap to nearest beat (`beatPhase + n * 60/BPM`), keep `end - start` an integer number of beats, set `intro_dur = first_vocal - start`, keep `fade_in <= intro_dur`, then RESCALE the cam chain (`RAW_CAM_BODY` move durations) so `end_pose=(0,0,0,0,0,0)` audit passes within `duration - intro_dur`.
6. **iOS Recent-Apps Switcher Geometry (v3 lesson)**: deck cards must shrink into fixed side-by-side slots that fit fully on-screen: for 1080-wide stage with 2 cards, `slot_scale = 0.50`, slot centers `x = 270 / 810` (card half-width = `1080*0.50/2 = 270`), with app-name label pills above each slot and a `Close all` pill below. Cards positioned via `translate3d(cx-540, 0, 0) scale(s) rotateY(r)` from transform-origin center — never leave a card at `scale(0.60)` centered at x=268 (half-width 324 > 268 clips the left edge). Hide clutter text (street `<textPath>` lyric) inside miniaturized map cards.

---

## 9. Verified Subframe, Rigid Hierarchy & 3D Anaglyph QA Rules *(Consolidated from `ae-kinetic-studio` & `ae-mv-editor-universal`)*

1. **True AE Easing Over Flat Splines**: Prefer overlapping additive `evalCamChain` (`outExpo`, `amTail`, `outBack`, `inOutCubic`) with `perspective(1200px)` over flat multi-waypoint `easeInOut` tracks (which brake to `0 px/s` at every waypoint). On brand-new mid-timeline visibility handoffs, start transitions 2–3 frames earlier with `inOutCubic` (avoid `outExpo`/`outQuart` snap-ins) to prevent jerk spikes.
2. **`180°` Shutter, `8×` Gaussian-Tent `tmix` & Subframe Typing Lock**:
   - Default centered shutter span to `0.50` frame; for `24fps` anti-strobing use **`8×` Gaussian-tent** (`tmix=frames=8:weights='1 2 4 6 6 4 2 1'`) or `4×` (`60fps`), and encode web-ready H.264 with `-pix_fmt yuv420p -movflags +faststart`.
   - Index discrete typing/predictive-bar text via `Math.round(ff)` so centered subframes never double-ghost previous characters.
3. **Rigid Parent-Child Transforms**: Keep text labels inside their moving/rotating container (curved map street labels inside the rotating road layer; scatter app labels inside each 3D `.icon-node` with `backface-visibility: visible`) and animate an explicit indicator element for sliding day/tab rings instead of toggling CSS classes.
4. **No-Guessing 3D Rule (Solve + Anaglyph + All-Frame Eye-Comfort Gate)**:
   - Never hand-guess 3D camera/object transforms or rely on thumbnail SSIM alone. Solve planar & 3D poses from reference via `studio/scripts/homography_css3d_solver.py` (SIFT RANSAC Homography + SciPy CSS-3D forward-projection `least_squares`), then verify layout & motion direction via `studio/scripts/pixel_anaglyph_audit.py` (Red-Cyan Anaglyph `R=REF, C=OURS` + `EdgeIoU` + `PixFlowCos`).
   - Enforce all-frame eye-comfort thresholds (`mean_jerk <= 1.25× ref`, `max_jerk <= 1.25× ref`, `static <= 1.4× ref`, `frozen_vs_ref == 0`, monitoring the center `50%×50%` ROI) and render dual synced A/B comparison MP4s (`ab_lr` `1440×720` Left=REF/Right=OURS + `ab_tb` `720×1440` Top=REF/Bottom=OURS) before final release.


### Portrait legibility during fast cuts
When a filmstrip pan blurs faces through consecutive lyric cues, stack the photos in one aperture. Keep a slow drift and dissolve the incoming photo over the opaque previous one across about seven frames at 30 fps. Finish title fades before a moving wipe edge crosses the letters. Inspect encoded frames on both sides of each cue and at the edge crossing, then compare full-frame motion and freeze counts with the previous edit.

### Paper borders on portrait cutouts
For scrapbook edits, prefer a warm white silhouette edge on transparent cutouts. Cache the silhouette once per size on a padded canvas (8 px radius, 48 radial copies, 14 px padding at 720 px stage width). Tint via source-in, composite the original above, preserve its anchor and animate as one layer. Check the encoded entry, hold and photo swap for face clearance including the border and shadow. Keep eyes, mouth and chin free of foreground art.

### Balancing a sparse row beneath lyrics
For scrapbook MVs, when a lone arrow leaves an awkward gap between two accents, try a rotating four-point sparkle with two small dots moving on a thin tilted ellipse. Keep the existing palette and leave breathing room around the lyric and portrait. Reveal the ornament smoothly over about a third of a second. Drive rotation and orbit from continuous timeline time, with a subtle bass pulse on the sparkle scale. Let the scene wipe carry the group out. Keep intentional whitespace elsewhere.

Check the encoded entrance, full pose, portrait changes and wipe at phone size. Inspect the closest approach to letters and faces throughout the rotation. Compare motion and frozen frames against the prior cut.

### Short music loops from a continuous chorus

Choose beat-aligned in/out points. When the groove and phrase boundary already match, blend the last 100–150 ms toward the source audio immediately preceding the in-point. Use a raised-cosine ramp and keep the output duration fixed. The last sample then leads into the first sample along the original source waveform. Check the decoded AAC across the join against nearby sample-to-sample changes and listen to a tail-plus-head clip.

### Instagram Highlight assets in a headless session

A public Highlight link may resolve to a login prompt even when the account profile is public. Use only an authorized dedicated browser session. If Instagram asks to confirm the viewer identity and explicitly says the account owner will see the view, resolve the confirmation before opening. For video story stills, wait for a decoded frame after the first fraction of a second before sampling and inspect a contact sheet for black lead-in frames or unrelated interstitials.

### Smooth layered photo wipes

Carry each card along a continuous parallax path before and after the scene boundary. Overlap the outgoing and incoming layouts for roughly 0.65 seconds, use a feathered directional mask, and apply eight real fractional shutter samples across the overlap. Compare adjacent optical-flow changes on both decoded revisions at the same scale and record the mean and 95th percentile. Check identical-frame counts and inspect a contact sheet extracted from the encoded master.

### Reusing a local edit as a motion reference

When a user names a previous local export as the target for motion and type, inspect the encoded export and the rig together. If the original rig is available, reuse its scene transitions and layer motion, substitute assets and copy, then remap scene timing to the new vocal entrances with monotone cubic interpolation. Compare paired frames at corresponding scene poses before exporting. Same-time SSIM is not a useful visual acceptance gate when the images, language, and audio timing intentionally differ.

### Loop with an explicitly silent join

When the user asks for silence at the join, reserve the requested samples as zero PCM at both ends and apply the fade curves inside the active segment. Offset lyric cue times by the leading silence. Decode the final AAC and its tail-plus-head clip and measure peak within the silent interval. A fade alone can leave audible sound at the join.

### Checking word cues against the encoded master

Transcribe the actual master audio so the time origin includes any silence and fade. Use a known-text prompt when music-only or unprompted recognition hallucinates. Treat timestamps as estimates. Give each sung word its own reveal time on the audio clock and pull overlapping scene entrances forward if masks cover a lyric cue. Extract encoded frames just after each cue to confirm readability. When only visuals change, stream-copy audio and compare elementary-stream hashes.

For a timing revision, recheck short windows around each disputed phrase using the encoded audio. Compare full-context and local onset estimates. A timestamp pinned to a window boundary or paired with low-confidence transcription is weak evidence. Prefer cues supported by overlapping passes and check the first readable encoded frame after each edit.

When the brief asks to fill space beside portraits, parent the illustrated decoration to the scene wrapper that carries the portraits. Position it in a verified negative-space pocket, then stagger the draw-on and add a small drift. Check the encoded frame during the incoming transition and with the longest lyric visible so the decoration stays beside the subject.
