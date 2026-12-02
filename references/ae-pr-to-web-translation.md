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
