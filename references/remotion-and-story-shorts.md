# Remotion, Cartoon 3D Story Shorts & Sketch-to-3D

> Sub-module for `STUDIO` covering Remotion programmatic React/Three.js video, 45–70s 2D-in-3D story shorts, hand-drawn sketch-to-3D marker reveals, and portrait explainer verification.

---

## 1. Remotion Verified CLI & Composition Rules

- **Scaffold & Preview**: `npx create-video@latest --yes --blank --no-tailwind my-video` -> `npx remotion studio --no-open`.
- **Render Commands**:
  - Standard MP4: `npx remotion render <comp-id> out/video.mp4`
  - 2K Vertical 9:16: `npx remotion render <comp-id> out/video.mp4 --scale 1.3333` (from `1080x1920` base -> `1440x2560`)
  - Stills QA: `npx remotion render <comp-id> out/frames --frames=0,30,60`
- **3D & Transitions**: `npm i @remotion/three three @react-three/fiber @remotion/transitions @remotion/paths`. Always drive Three.js animations strictly from Remotion `useCurrentFrame()` / `fps` (never `requestAnimationFrame` or wall-clock time).

---

## 2. 2D-Characters-in-3D-World Story Shorts (45–70s, 9:16)

- **Script Beat Formula (~3.7 words/s)**:
  1. **Hook (1 line)**: Surprising true fact immediately in motion (zero throat-clearing).
  2. **Setting**: Year, place, stakes.
  3. **Escalating Action (3–4 beats)**: Each beat raises physical or absurd tension.
  4. **Snap + Deadpan Double Line**: Visual climax + *"Luckily... / Unluckily..."* contrast.
  5. **Everyday Analogy + Consequence + Callback Twist**: Explain physics/mechanism simply, show the lasting consequence, and close with callback punchline.
- **Frame-Exact Audio/Visual Sync**: Generate voiceover first, extract exact word timings (`words.json`), and time every camera kick, prop swap, and character reaction **0–3 frames before its trigger word**. Never overlay on-screen captions when visuals already tell the story.
- **Audio Mix Baseline**: Keep narration dry/unchanged (`0 dB`), SFX around `-6 dB`, and duck BGM cleanly under speech before final `-14 LUFS` normalize.
- **4-Round Visual Verifier Loop**: Extract stills at key beats (`HOOK`, `SNAP`, `ANALOGY`, `OUTRO`), inspect via `read_file` for clipped props/dark frames/muddy silhouettes, and iterate lighting/camera FOV until clean.

---

## 3. Sketch-to-3D & Portrait Motion-Graphic Honesty Gate

- **Sketch-to-3D Reveals**: Pair hand-drawn marker construction outlines/strokes with subtle paper grain so 3D geometry feels sketched-on dynamically instead of static CAD turntables.
- **Self-Check Before Reporting Done**: Confirm zero hallucinated statistics/names in voiceover scripts, inspect rendered still frames at 9:16 (`1080x1920`), and verify `ffprobe` codec + loudness (`-14 LUFS`, `TP <= -1 dB`).

---

## 4. Remotion 4 Continuous-World 3D PMV Craft & Headless Chromium `preserve-3d` Guardrails

> Runnable local companion kit (when installed): `skills/birthday-pmv-creator/` (`scripts/analyze_reference.py`, `scripts/analyze_photos.py`, `scripts/scaffold_remotion.mjs`, `scripts/qc_verify.py`, and Remotion 4 template worlds). Prefer invoking it directly for reference-matched birthday/tribute PMVs; apply these universal rules to every Remotion 3D CSS/SVG production.

### Reference Telemetry + Intelligent Photo Slot Mapping
- **Full-FPS Telemetry + Vision Fusion**: Decode references at native 30 FPS into a `0.5s` overview contact sheet, dense `±5`-frame transition strips around cuts, and audio beat frames (`reference-analysis.json`) before writing any scene timing.
- **Smart Photo Reuse (Never Abort on Few Photos)**: Auto-convert HEIC/HEIF inputs, inspect subject framing, and distribute photos across non-adjacent scenes with varied `objectPosition`, `zoomMultiplier`, and color treatment. Reserve clean solo portraits for focal hero grids and use crowd/group photos for dense closing mosaics (`56–120` overlapping cards so tilted edges reveal zero gaps).

### Continuous Multi-World Composition Pattern
- **Discrete vs Continuous Worlds**: Choose data-driven discrete scenes (`SceneRenderer`) for hard-cut decks, or unbroken overlapping 3D worlds (`World1..WorldN`) sharing one additive `evalCamChain` + `<AECamera3D>` rig for swooping AE-style PMVs.
- **Remotion Determinism Rules**: Always load local media with Remotion `<Img>` + `staticFile(...)` (never plain `<img>`), forbid `Math.random()` (out-of-order parallel Chromium workers cause flicker), and forbid CSS `@keyframes` or CSS `transition`.
- **Monotonic Camera Swoops & HUD Isolation**: Never chain `IN -> OUT -> IN` yo-yo bounces or reverse `rotZ` roll mid-swoop across overlapping keyframes. Mount camera-independent HUD elements/subtitles on the untransformed root `<AbsoluteFill>` outside the 3D rig.

### Critical Headless Chromium / SwiftShader `preserve-3d` & BSP Pitfalls
1. **No CSS `filter` on `preserve-3d`**: Applying `filter: blur(...)` directly to any `transform-style: preserve-3d` container flattens its 3D hierarchy; move shutter/motion blur strictly onto an outer wrapper outside `<AECamera3D>`.
2. **No `backdropFilter: blur(...)` Over `preserve-3d`**: Triggers Skia Y-flipped ghost reflections in headless Chromium; use translucent solid fills or pre-blurred layers instead.
3. **No Nested `perspective(...)` or Mixed Tilted Ground Planes**: Never nest a child `perspective(...)` inside an ancestor already using `preserve-3d`, and never place a tilted `rotateX` ground plane inside a parallel multi-layer `preserve-3d` `<svg>` stack (causes Chromium BSP mid-plane slicing).
4. **3D Chassis Flip Anti-Z-Fighting**: Keep solid interior core plates clear of front/back faces (`|dz| <= 2px` vs faces at `±13px`) paired with hollow perimeter rings, and never place a perpendicular `rotateY(90deg)` spine at `x=50%` (BSP splits back logos).
5. **No Oversized `feTurbulence` CSS Scaling**: Never CSS-`scale(>3x)` a large `feTurbulence` SVG (hits `>4096px` GPU filter crop); keep CSS scale `1:1` and zoom inside inner `<g>` (`<= 2.45x`).
6. **Flexible 3D Paper Bending**: Chain `16–20` narrow strips (`overlap ~0.45`, cap total arch `<= 38°`, per-joint bend `<= 5.8°`), keep whole-sheet `rotateX` strictly on the parent (avoids staircase slicing), and separate overlapping sheets into disjoint Z bands (`>= 140px` apart, rendered back-to-front).
7. **Progressive Dashed SVG Routes & 2.5D Upright Props**: Reveal dashed SVG paths using a solid white `<mask>` stroke (`pathLength={100}`), never `strokeDashoffset` directly on a dashed stroke. Mount 2.5D upright pins/flags as children of a single shared tilted tabletop/map plane (`rotateX(62°..74°)`) with `transformOrigin: bottom`, `rotateX(-90deg)`, and a painted cast shadow.

### Side-by-Side Automated QC
- Verify non-zero file size, exact resolution/FPS, duration delta `<= 0.25s`, and active audio stream via `ffprobe`, then auto-generate mid-scene `[REF | RENDER]` `hstack` JPEGs per scene to inspect visual parity before final delivery.
