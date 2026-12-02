# Code-Driven `renderAt(t)` Motion Engine (`staryone/motlab` Pattern)

Distilled from `staryone/motlab` (Apache-2.0 / MIT) for deterministic, zero-AI-slop 60fps HTML Canvas2D video production rendered locally via headless Playwright + FFmpeg.

---

## 1. Deterministic `renderAt(t)` Scene Contract

Every scene is a standalone HTML page exposing `window.renderAt(t)` (where `t` is float seconds from `0.0`), drawing the exact frame on a `<canvas>` element:
- **Zero wall-clock `requestAnimationFrame` dependency during export**: Python Playwright steps `t = frame / 60.0`, calls `await page.evaluate(t => window.renderAt(t), t)`, and pipes `page.screenshot()` PNG bytes directly to `ffmpeg -f image2pipe -r 60`.
- **Same page works as interactive preview**: Attach a lightweight scrub/play loop for local browser review, and disable it when `window.__EXPORT_MODE__ = true`.
- **Serve over local HTTP (`http.server`)**: Never use `file://` when loading local PNG/SVG/JSON assets onto Canvas2D to avoid tainted-canvas CORS errors.

---

## 2. `kinetic-reel` 9:16 (`1080×1920`) Quantitative Rules

| Parameter | Verified Spec | Why |
| :--- | :--- | :--- |
| **Safe Zone** | `x: 72..960`, `y: 180..1520` | Clears IG/TikTok/YT bottom bars (`~384–400px`), top tabs (`~180px`), and right action rail (`120px`) |
| **Zero `shadowBlur`** | Use flat dark offset shapes (`+6px, +8px`) | `shadowBlur` caps 1080p Canvas2D at ~32fps; flat offsets render at full 60fps |
| **Frame 0 Cover** | Headline legible by `t = 0.08s` | Never fade in from black on Frame 0; Frame 0 doubles as the cover thumbnail |
| **Beat Pacing** | Visual change every `1.6–3.2s` (max `2.5s` static) | Smooth punch-in / punch-out (`1.00x -> 1.12x -> 1.00x`, `inOutCubic`/`outExpo`) |
| **Incoming Cards** | Rise `36px` + scale `0.94 -> 1.00` over `0.32–0.36s` (`outExpo`) | Crisp tactile entrance without bounce slop |
| **Typography** | Headline `58–92px` bold (<=5 words/line); body `32–42px` (never `<28px`) | Passes mobile outdoor contrast (`>= 4.5:1` body, `>= 3:1` headline) |
| **Caption Pill** | `y ~ 1400–1440px`, rounded pill (`radius 20–22`), dark fill, accent active word | Balanced, readable without covering main motion card |
| **Backdrop** | OLED dark gradient + drifting `96px` grid (`alpha 0.045`, `18 px/s`) | Prevents static-frame compression artifacts |

## 5. Vivid OLED Color Pop, Word-Synced Actions & 60fps Interaction Polish
- **Seamless OLED `#000000` Color Pop**: When boosting dark-canvas simulation captures (`#0D0E0F`) with `ctx.filter = 'contrast(1.12) saturate(1.26) brightness(1.04)'` (remember to reset `ctx.filter = 'none'` immediately after `drawImage`), set the outer canvas fill to pure OLED `#000000` so post-filter dark edges blend seamlessly with zero visible rectangle seam.
- **Cohesive Light-Blue Subtitle & Vivid IDE Accent**: Match the active caption word highlight (`#7DD3FC`) and pill/IDE borders (`#38BDF8`) to the code editor's light-blue variable token color, paired with high-contrast syntax colors (`#FF3B7F` keywords, `#5FF566` functions, `#FBBF24` objects, `#34D399` comments, `#FFFFFF` punctuation). Always include closing braces `}` on truncated IDE code blocks.
- **Word-Synced Piecewise Action Mapping (No Premature Clicks)**: Never linearly `lerp` an entire recorded simulation take across a beat—click/drag actions will fire seconds before the narrator says them. Map exact trigger word timestamps from `vo_words.json` (e.g., `"tekan tombol"`, `"putar potensio"`) into piecewise `getTakeFrameFloat(t)` keyframes AND align `sfx_click`/`sfx_servo` cues to the exact same millisecond.
- **Silky 60fps Interpolated Cursor & Circular Rotary Knob Gesture**:
  - Linearly interpolate cursor `(cx, cy)` between `floor(fFloat)` and `ceil(fFloat)` with smooth fade-in/out windows around interactions (never snap to 18fps `Math.round`).
  - For rotary knobs/potentiometers, drag in a true 270° clockwise circular arc (`135°` bottom-left → `270°` top-center → `405°` bottom-right) during capture and overlay a subtle matching sky-blue swept arc guide during rotation.

---

## 6. HyperFrames Pattern (`heygen-com/hyperframes`, Apache 2.0 — HTML + GSAP Timeline)

Declarative HTML + GSAP alternative to React/Remotion for fast UI/SaaS motion, explainers, and kinetic typography without framework boilerplate:
- **Declarative HTML Track Markup**:
  - Root container: `<div id="root" data-composition-id="demo" data-width="1920" data-height="1080">`
  - Timed layers/clips: `class="clip" data-start="1.0" data-duration="4.0" data-track-index="1"` (works natively on `<video>`, `<audio>`, `<div>`, `<svg>`, and text layers).
- **GSAP Deterministic Playhead Contract**:
  - Author motion with paused GSAP timelines (`const tl = gsap.timeline({ paused: true })`) using labels, `stagger` (`from: "start"|"end"|"center"`), `CustomEase` / `power4.out` / `back.out`, and SVG DrawSVG/Morph.
  - Register on `window.__timelines[compositionId] = tl` so the headless Chrome `BeginFrame` engine (or Playwright `tl.time(t)`) seeks deterministically with zero wall-clock drift.
- **CLI Workflow**: `npx hyperframes init` -> `npx hyperframes preview` -> `npx hyperframes lint` -> `npx hyperframes render --output out.mp4` (`doctor` for env checks; `@hyperframes/studio` for browser scrubber).

---

## 7. Web Video Engine Decision Matrix (Motlab vs HyperFrames vs Remotion)

| Engine | Core Stack | Best Used For |
| :--- | :--- | :--- |
| **Motlab (`renderAt(t)`) + WebGL2/Three.js** | Pure JS/Canvas2D/SVG/WebGL2 + Playwright + FFmpeg `4x`/`6x` `tmix` | AE-grade kinetic MV/PMV, 3D camera chains (`evalCamChain`), optical shaders (DOF/halation/OLED), pixel-exact procedural/ASCII cinema, subframe RSMB |
| **HyperFrames** | Declarative HTML (`data-start`/`data-track-index`) + **GSAP Timeline** | Fast AI-authored UI/SaaS explainers, kinetic typography, multi-track HTML/CSS/video clips with zero React overhead & Apache-2.0 license |
| **Remotion** | React + TS (`useCurrentFrame()`, `spring()`, `interpolate()`, `@remotion/three`) | Reusable data-driven templates (`inputProps` JSON batching 100+ variants), `@remotion/transitions`, `@remotion/captions`, & interactive Studio scrubber |
