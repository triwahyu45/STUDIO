# AE & Premiere Pro -> Web-Based Motion Translation Cookbook (Editing DNA)

Distilled production reference derived from **43 Premiere Pro timelines (`1,513` real cuts)** and **31 original After Effects 3D/motion projects**, translating proven NLE/AE editing habits, effects, and JS expressions directly into deterministic **HTML/CSS/SVG/Canvas/Three.js + Playwright + FFmpeg** web-rendered video pipelines.

---

## 1. Timeline Pacing, Format & Delivery DNA

- **Target Formats**: `1920x1080` (primary 16:9), `3840x2160` (4K), `1080x1920` (9:16 vertical Shorts/Reels).
- **Frame Rates**: `30fps` (`29.97/30.0`) for editorial/storytelling; `60fps` for kinetic typography, UI motion, and short-form delivery.
- **Cut Rhythm Profile** (empirical baseline across `1,513` cuts):
  - **Fast Hook / Montage Cuts (`<= 2.0s`)**: ~`27%` of timeline (p25 = `1.97s`) — use for opening hooks, beat-synced B-roll, and kinetic text punches.
  - **Medium Editorial Beats (`2.0–5.0s`)**: ~`27%` of timeline (median = `4.53s`) — use for explainers, UI walkthroughs, and visual callouts.
  - **Story / Demo Holds (`> 5.0s`)**: ~`46%` of timeline (p75 = `7.36s`) — keep alive with subtle 3D camera drift, `wiggle` micro-float, or zoom punch-ins so frames never feel dead.
- **Editorial Transition Discipline**:
  - Default to clean **Hard Cuts**, **Cross Dissolve** (dominant), **Linear Wipe**, and **Mirror-Edge Transform Whip** (never cheesy stock 3D cube/page-peel transitions).

---

## 2. AE & Premiere Effect -> Web-Based Equivalent Matrix

Every frequently used AE/Premiere effect maps cleanly to deterministic web rendering (zero paid plugins):

| AE / Premiere Effect | Frequency DNA | Web-Based Equivalent (`renderAt(t)` / CSS / SVG / Three.js / FFmpeg) |
| :--- | :--- | :--- |
| **Motion Tile / CC RepeTile / PR Mirror** | Very High (edge-fill on whip/zoom) | Oversized `.bleed-bg` (`inset: -900px`) or mirrored CSS/Canvas edge-tiling (`scaleX(-1)` clones) so camera pans/shakes never show black borders |
| **AE Glow (`ADBE Glo2`) / Alpha Glow / VR Glow** | Very High (`19/31` AE, `57x` PR) | Dual-radius additive bloom: SVG `<feGaussianBlur>` + `mix-blend-mode: screen`, Canvas/NumPy separable `box_blur_2d`, or Three.js `UnrealBloomPass` |
| **Fill / Hue-Sat / Curves / Levels / Tint / Lumetri** | Very High (`20/31` AE) | CSS `filter: hue-rotate() contrast() saturate()` + SVG `<feColorMatrix>` / `<feComponentTransfer>` + FFmpeg `eq`/`curves` or `.cube` LUT (`lut3d`) |
| **Gradient Ramp (`ADBE Ramp`)** | High (`9/31` AE) | Interpolated multi-stop CSS `linear-gradient` / `radial-gradient` with smoothstep RGB transitions |
| **Displacement Map / Turbulent Displace** | High (`12/31` & `9/31` AE) | SVG `<feTurbulence>` + `<feDisplacementMap>` (keep `baseFrequency` smooth `0.006 0.08`, scale `<= 12px` for clean glitch) or WebGL UV distortion |
| **Mosaic / Pixel Scan / Roughen Edges** | High (`11/31` AE) | Low-res offscreen `<canvas>` with `imageSmoothingEnabled = false` scaled up, or stepped pixel-grid SVG mask |
| **Fractal Noise / Perlin Noise 3D** | High (`10/31` AE) | Deterministic 2D/3D simplex/FBM noise in Canvas/GLSL or SVG `<feTurbulence>` for atmospheric fog, matte reveals, & grain |
| **Fast Blur / Box Blur / Sharpen / Unsharp Mask** | High (`9/31` AE, `24x` PR) | Smoothstep-ramped `filter: blur()` for DoF, **4x/6x subframe `tmix`** in FFmpeg for true directional motion blur, & `unsharp` in FFmpeg encode |
| **Optics Compensation / CC Glass** | Medium (`5–7/31` AE) | Radial barrel/pincushion lens warp shader (WebGL) or CSS `perspective` + curved 3D plane (`THREE.CylinderGeometry` arc) |
| **Drop Shadow / Linear Wipe / Set Matte** | High (`13/31` AE, `81x` PR) | Layered `drop-shadow` / flat offset shadows, `clip-path: inset(...)` or `polygon(...)` wipes, and SVG `<mask>` / CSS `mask-image` |
| **3D Camera + Time Remapping** | **100% (`31/31` AE)** | `#camera-rig` (`preserve-3d`, `evalCamChain` 65–84% overlap) + pure functional `renderAt(remapTime(t))` speed-ramp curves |
| **Slider / Color / Checkbox / Point Controls** | High (`13/31` AE) | Centralized `CONFIG` / `TOKENS` JSON object at top of the web scene so theme, speed, colors, and toggles are 1-line swaps |

---

## 3. AE JS Expressions -> Deterministic Web Functions

All 8 core AE expression patterns port 1:1 into `renderAt(t)` (zero `Math.random()`):

1. **`wiggle(freq, amp)`** -> Deterministic multi-octave sine drift:
   `amp * (0.6 * Math.sin(t * freq * 6.283 + seed) + 0.4 * Math.sin(t * freq * 10.17 + seed * 2.3))`
2. **`valueAtTime(t - delay)`** -> Simply evaluate the same pure `evalPose(t - idx * delay)` function for echo/staggered follower layers.
3. **`linear(t, t0, t1, v0, v1)` / `ease()`** -> `lerp(v0, v1, clamp((t - t0) / (t1 - t0), 0, 1))` and `smoothstep` / Newton-Raphson `cubicBezier`.
4. **Inertial Bounce (`amp`, `freq`, `decay`, `Math.exp` + `Math.sin`)** ->
   `target + amp * Math.sin(freq * dt * 2 * Math.PI) / Math.exp(decay * dt)` for punchy overshoot landings on titles, UI cards, & icons.
5. **`posterizeTime(fps)`** -> Quantize clock per layer: `const tStepped = Math.floor(t * fps) / fps` (ideal for stop-motion / retro HUD / glitch accents).
6. **`loopOut("cycle" | "pingpong")`** -> `t % dur` (cycle) or `dur - Math.abs((t % (2 * dur)) - dur)` (pingpong).
7. **`sourceRectAtTime()`** -> Measure live text bounds via `el.getBoundingClientRect()` (DOM) or `ctx.measureText()` (Canvas) to auto-size lower-third & caption backing boxes cleanly.
8. **`time * speed`** -> Direct linear phase driver for continuous rotations, scrolling grids, and noise evolution.

---

## 4. Composer-Style Motion Preset Library -> Web Primitives

Modular text, transition, and shape motion grammar (distilled from Animation/Premiere Composer workflows) expressed as zero-dependency web primitives:

### A. Text Entrance & Text-Box Primitives (44 Patterns -> 5 Composable Axes)
1. **Auto-Sized Fill & Outline Text Boxes (4-Way Wipe)**: Measure text box via `getBoundingClientRect()` / `ctx.measureText()`, render a solid fill or `2px` outline backing rect, and reveal via `clip-path: inset(0 100% 0 0)` -> `inset(0 0 0 0)` (Left/Right/Up/Down). For multiline, wrap each line in its own clipped container staggered by `60–90ms`.
2. **Baseline Mask Slide (`Position & Mask Ease-In`)**: Wrap headline in `overflow: hidden` container; translate inner span `translateY(110%)` -> `0%` (or `±110% X`) with Expo-Out `cubic-bezier(0.16, 1, 0.3, 1)` — crisp editorial reveal with zero opacity mud.
3. **Per-Character Stagger (`Position + Rotate + Scale` Overshoot)**: Split text into `<span class="ch">` spans (`display: inline-block`); drive each char with `dt = t - idx * stagger` (`stagger = 0.025–0.04s`) using Inertial Bounce (`amp=0.18, freq=2.2, decay=6.5`) on `translateY`, `rotate(±12deg -> 0)`, and `scale(0.6 -> 1)`.
4. **Decode & Fade Characters**: For `p = clamp(dt / dur, 0, 1)`, while `p < 0.75` pick deterministic glyph `CHARS[(idx * 7 + Math.floor(t * 24)) % CHARS.length]`, then lock final glyph as `opacity` ramps `0 -> 1`.
5. **Tracking + Scale Breath**: Animate `letter-spacing: 0.35em -> 0.02em` + `scale(1.12 -> 1.0)` + `opacity: 0 -> 1` for cinematic title cards.

### B. 11-Family Transition Grammar (28 Directional Presets)
1. **8-Way Directional Pan** (`L/R/T/B` + 4 diagonals): Whip outgoing & incoming frames along unit vector `(dx, dy)` with `.bleed-bg` / mirrored edge tiles + `4x`/`6x` subframe `tmix` motion blur.
2. **Zoom In / Zoom Out Whip**: Exponential scale curve `Math.pow(2, lerp(0, ±2.2, easeInOutExpo(p)))` with radial blur peak at `p = 0.5`.
3. **Rotate CW / CCW Whip**: `±90°` to `±180°` angular whip around center with mirrored corner padding so edges never expose black triangles.
4. **Shake & Distort**: High-frequency damped sine trauma (`freq=28Hz, decay=10`) + peak-frame RGB channel split (`±8px` red/cyan) + subtle SVG `<feDisplacementMap>`.
5. **Light Leak Sweep**: Warm amber/peach radial gradient overlay (`mix-blend-mode: screen`) sweeping across `x: -40% -> 140%` while cutting underneath at peak luminance (`p = 0.5`).
6. **Fade to Black**: Clean dip-to-black (`0.25–0.4s` down, `0.05–0.1s` hold, `0.25–0.4s` up) for chapter breaks.
7. **Digital Glitch**: `posterizeTime(18)` quantized horizontal slice offsets (`clip-path: inset(y0% 0 y1% 0)` + `translateX(±24px)`) + chromatic aberration bursts.
8. **2-Color Matte Wipes (3 Geometries × 4 Directions)**:
   - *Rectangles*: 2 staggered full-frame color slabs sweeping L/R/T/B (`delay = 80ms`), swapping scene behind slab #2.
   - *Corner Circles*: 2 concentric `<circle>` masks expanding from any corner (`r: 0 -> 150vmax`).
   - *Diagonal Stripes*: 2 angled `skewX(-25deg)` bands sweeping corner-to-corner.

### C. Vector Shape & Social CTA Primitives (25 Patterns)
- **Trim-Path Strokes (Circle / Rect / Line)**: Animate SVG `stroke-dasharray: L` and `stroke-dashoffset: L -> 0` (lead-in) + `0 -> -L` (tail chase) for animated underlines, callout boxes, & progress rings.
- **Animated Arrows & 2-Point Curves**: SVG `<path>` with `getPointAtLength(p * L)` + tangent `Math.atan2(dy, dx)` to orient arrowhead cleanly along any Bezier curve.
- **Glitter & Particle Fireworks**: Deterministic polar burst `(r = v * easeOutCubic(dt), theta = seed * 6.283)` with 4-point star SVGs scaling `0 -> 1 -> 0`.
- **Social Lower Thirds & CTA Pills**: Pill container + brand SVG icon + `sourceRectAtTime` auto-width + animated cursor click (`scale(1 -> 0.85 -> 1)` + ripple ring) + incrementing notification badge.

---

## 5. NLE Preset Stack Recipes -> Web Macros

Reusable editorial macros distilled from production Premiere `.prfpset` stacks:

| Editorial Macro | Web-Based Implementation (`renderAt(t)` / CSS / FFmpeg) |
| :--- | :--- |
| **Transform (Motion Blur)** | Subframe supersampling (`4x`/`6x` FFmpeg `tmix`) driven by shutter angle (`180°` = `0.5` frame exposure window) |
| **Instant Scale (`120%`) / Punch-In** | Hard-cut `scale(1.20)` on emphasis words to hide jump-cuts cleanly without zoom drift |
| **Slow Zoom In / Out (Ken Burns)** | Continuous `scale(1.0 -> 1.08)` or `1.08 -> 1.0` across long `>5s` story holds so static footage stays alive |
| **Pop-In Text (Center / Bottom)** | Scale `0.0 -> 1.0` with Inertial Bounce overshoot (`amp=0.14, decay=7`) anchored at `50% 50%` or `50% 100%` |
| **Cinematic Bars In / Out** | Animated `2.39:1` letterbox matte (`height: 0% -> 12.1%` top & bottom bars) with Expo-InOut `0.45s` |
| **Darken Video + Blur (Focus Pull)** | Simultaneous `filter: brightness(0.45) blur(8px)` ramp on background plate whenever foreground text/UI enters |
| **3D Pan & 3D Shadow** | `perspective(1100px) rotateY(±12deg) rotateX(±4deg)` + multi-layer soft `drop-shadow(0 24px 36px rgba(0,0,0,0.45))` |
| **10-Slot Color Grade Presets** | Named CSS/FFmpeg LUT presets (`lut3d=file=grade.cube` or `eq` + `colorbalance` + `curves` tokens) swappable via 1 config key |

---

## 6. Pro Motion-Rig Ergonomics (Anchor, Wingman, Shifter)

Three high-leverage authoring utilities to bake into every web motion rig:
1. **9-Point Anchor Mover**: Expose `anchor: 'TL'|'TC'|'TR'|'ML'|'MC'|'MR'|'BL'|'BC'|'BR'` mapped to `transform-origin` (`0%|50%|100%` × `0%|50%|100%`) so scales/rotations pivot intentionally (e.g., `BC` for bottom-pop titles, `ML` for left-wipe bars).
2. **1-Knob Keyframe Wingman**: Standardize 4 named easing presets (`easeIn`, `easeOut`, `easeInOut`, `overshoot(strength)`) with a single `intensity` (`0.0–1.0`) knob instead of hand-tuning raw cubic-bezier handles per element.
3. **Transition Shifter (Cascade Stagger)**: Helper `shifter(idx, total, stepSec, mode)` supporting `'forward'`, `'reverse'`, and `'center-out'` (`Math.abs(idx - (total - 1) / 2) * stepSec`) to stagger layers, cards, or characters cleanly.

---

## 7. 16-Category Motion SFX Spotting Taxonomy (Sync with `SONIC`)

Pair visual motion hits directly with localized/free SFX (`earshot` / Openverse via **`SONIC`**) using these 16 proven spotting buckets:
- **Camera / Transitions**: `Swoosh` (fast pan/whip), `Transition` (oscillating/whoosh riser), `Approach` (dramatic build into reveal), `Slide` (hard/soft card & box wipe).
- **Impacts / Punches**: `Boom` (cinematic hit / title slam), `Bass` (clean bend / drop on beat-cut), `Blast` (sci-fi glitch / energy flash).
- **UI / Micro-Motion**: `Click` (mouse / mechanical keyboard on CTA & typing), `Pop` (hollow/small on badges, icons, & bubbles), `Beep` (UI telemetry / HUD), `Tap & Knock` (subtle list-item ticks).
- **Texture / Organic Accents**: `Creak` (elastic rubber overshoot), `Clink` / `Clang` (glitter/sparkle/glass accent), `Drone` (evolving sci-fi bed under 3D/tech sequences).

---

## 8. AE Keyframe Engine & Graph Editor -> Deterministic JS

Full 1:1 port of After Effects timeline keyframes (Temporal Speed/Value Graph, Hold, Spatial Bezier, & Auto-Orient) into pure `renderAt(t)`:

### A. AE Speed Graph `Influence %` -> `cubicBezier(p1x, p1y, p2x, p2y)`
For standard zero-velocity keyframe endpoints (`p1y = 0, p2y = 1`):
- **`p1x = outInfluence / 100`** (outgoing handle from keyframe `A`)
- **`p2x = 1 - (inInfluence / 100)`** (incoming handle into keyframe `B`)

| AE Keyframe / Graph Preset | Out / In Influence | `cubicBezier(p1x, p1y, p2x, p2y)` | Best Use |
| :--- | :--- | :--- | :--- |
| **Linear** | `0% / 0%` | `(0.00, 0, 1.00, 1)` | Continuous pans, rotations, linear timers |
| **Easy Ease (`F9`)** | `33.3% / 33.3%` | `(0.333, 0, 0.667, 1)` | Default smooth editorial motion |
| **Easy Ease In (`Shift+F9`)** | `0% / 33.3%` | `(0.00, 0, 0.667, 1)` | Entering from cut & settling softly |
| **Easy Ease Out (`Ctrl+Shift+F9`)** | `33.3% / 0%` | `(0.333, 0, 1.00, 1)` | Launching cleanly into a hard cut |
| **Heavy Motion Ease** | `75% / 75%` | `(0.75, 0, 0.25, 1)` | Punchy UI cards, kinetic typography |
| **Snappy Arrival (Long Tail)** | `0% / 85%` | `(0.00, 0, 0.15, 1)` | Instant pop with silky deceleration |
| **Whip Launch** | `85% / 0%` | `(0.85, 0, 1.00, 1)` | Anticipation ramp into whip transition |
| **Value-Graph Overshoot / Anticipation** | `p2y > 1` / `p1y < 0` | `(0.34, 1.45, 0.64, 1)` / `(0.36, -0.25, 0.66, 1)` | Elastic pop-in or pull-back launch |

### B. Multi-Keyframe Track Evaluator (`linear` / `bezier` / `hold`)
Supports scalar or vector (`[x, y, z]`) tracks with **Toggle Hold Keyframe** (`type: 'hold'` snaps instantaneously at `k1.t`):
```js
function evalKeyframes(t, keys) {
  if (t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t < b.t) {
      if (a.type === 'hold') return a.v;
      const u = (t - a.t) / (b.t - a.t);
      const p = a.type === 'linear' ? u
        : (a.ez ? a.ez(u) : cubicBezier((a.outInf ?? 33.3) / 100, a.p1y ?? 0, 1 - (b.inInf ?? 33.3) / 100, b.p2y ?? 1)(u));
      return Array.isArray(a.v) ? a.v.map((v, j) => v + (b.v[j] - v) * p) : a.v + (b.v - a.v) * p;
    }
  }
  return last.v;
}
```

### C. Spatial Bezier Path, Auto-Orient & Roving Across Time
- **Decouple Spatial Path from Temporal Easing**: Compute eased progress `p = evalKeyframes(t, ...)` in `[0..1]`, then sample cubic spatial Bezier `B(p) = (1-p)^3 P0 + 3(1-p)^2 p C1 + 3(1-p) p^2 C2 + p^3 P3` for smooth curved arcs.
- **Auto-Orient Along Path**: Compute derivative `B'(p)` (or finite difference `B(p + 1e-3) - B(p - 1e-3)`) and set `rotate(${Math.atan2(dy, dx) * 180 / Math.PI}deg)` so arrows, planes, and cursors bank naturally along the trajectory.
- **Roving Across Time (Constant Arc Speed)**: Precompute a 64-sample cumulative arc-length LUT at init and binary-search `u` for target distance `p * totalLen` so motion speed stays uniform across uneven Bezier handles.
