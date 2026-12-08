# Agency Motion Craft — 6 Complete Look Bibles, 0-Cut 2D-to-3D Morphs & Hybrid HD-2D

Production blueprint distilled from forensic analysis of agency-grade SaaS launch, kinetic edit, Vox documentary, and talking-head reels. Designed for 100% free local execution (`Remotion` / `Three.js` / `ATELIER` Blender / `SONIC` `earshot` SFX / `NOVA` Colab GPU) — zero paid SaaS motion tools.

---

## 1. The 6 Agency Look Bibles (30fps, `-14 LUFS`, SFX-Only Default)

Never prompt an agent for a raw "make a motion graphic" (produces a title + fade). Always lock ONE complete Look Bible first:

| Look Bible | Visual Stage & Palette Discipline | Typography & Spatial Grammar | Camera, Transitions & Audio Default |
| :--- | :--- | :--- | :--- |
| **`SAAS-LAUNCH`** | Strict **1-accent color** (`#3B82F6` / `#5B3DF5` on `#EFF6FF`/`#F8F7FF`) OR **zero-color monochrome** (`#EAEAEA` ground, `#FAFAFA` light card, `#161618` obsidian drawer; depth purely via shadow + radius) | Neutral grotesk (`Geist`, `Instrument Sans`, `Bricolage Grotesque`, `Plus Jakarta Sans`, `Manrope`, `Onest`); sharp weight/scale jump (`"Just this."` muted -> `"A skill file."` heavy `#111827`) + mono YAML/code cards | **0-cut continuous camera** gliding across oversized UI space; UI pieces morph directly into next screen or 3D hardware; **SFX-only (no music)**: crisp UI clicks, pops, odometer ticks, whooshes |
| **`KINETIC-EDIT`** | Deep saturated radial stages (`#D85A0A->#4A1404`, `#B8121B->#2A0406`, `#120806`) + micro pixel embers/bokeh; strict 1 hot accent (`#E84855` / `#F02E38`) | Type lives **inside the scene**: depth-sandwiched behind desk/silhouette while hero word crosses in front, 3D cylindrical orbiting text around sprites, giant two-tone word stacks, flat color poster stages | Portal zoom-through laptop/phone screens, red block-wipe reveals, horizontal color-channel smear entrances, 3D diagonal 5-card carousel fan, micro-icons bobbing on **12fps (`on 2s`)**; **SFX-only (no music)** |
| **`VOX-EXPLAINER`** | Tactile desk collage: scanned paper/cardboard, vintage newspapers, old manuscripts, antique maps, archival industry/city/machine cutouts (source free via Wikimedia Commons, Library of Congress, Internet Archive, or generated via `prompts.md`) | Editorial serif + bold condensed sans + mono date/evidence stamps; physical charts/tags casting desk shadows + highlighter wipes marking the exact claim | Shape-chained transitions, documentary camera panning over multi-plane flat layers, animated **partly on 2s (12–15fps)** for handmade stop-motion texture; tight VO (~3.7 words/s) + **SFX-only** (paper rustle, marker swipe, shutter click) |
| **`TALKING-HEAD-PRO`** | Low-key dark studio (`#060404`) OR natural atrium + single warm accent (`#F25C2A`) or 2 muted pastels (`#B794F4` + `#7DD3FC`); **deliberate 2–3s Tonal-Flip B-Roll Resets** to bright ivory (`#F2F0EC`) | Unified caption system: chest-height 1–3 minimal white words OR dual-tier small italic lead-in over massive uppercase/chrome impact word; rotoscoped behind-subject depth words (`EXPERT`, `50+`, `YOU.`) | Minimal hard cuts; whip-pan motion blur, selective-DOF live phone HUD, circular iris orbital cutout, 4-corner face reticle, interactive `Follow->Following` cursor click, avatar-collapse end-card; **SFX-only (no music)** |
| **`DARK-GRID-UI`** | Obsidian void (`#020206`) + persistent bottom 35% 3D perspective wireframe grid floor + chapter-morphing volumetric radial glow (`#E01E49` crimson / `#2563EB` cobalt / `#D97706` amber / `#2DD383` emerald / `#35BCA1` cyan) + tonal-flip pure-white style-sheet card | `Inter` bold white + **italic editorial serif inside glowing `#E01E49` pill**; 1–3 word uppercase boxed karaoke captions at `78%` Y (`#FFFFFF` inactive / `#FFE63B` active word pill, black text) | 0-cut continuous stage (`1.5–3.5s` micro-beats); curved-path interactive cursor clicks, 2x2 dashed-slot bento unlocks, laser scan extraction, glowing Bezier node wires, DM/comment end-card; `-14 LUFS`, `LRA ~3 LU`, VO + crisp UI micro-SFX (full spec: [`dark-grid-ui-explainer.md`](dark-grid-ui-explainer.md)) |
| **`EDITORIAL-DATA-REEL`** | Matte dark drafting checkerboard (`#0F1211`) + strict 3-color neo-brutalist system: `#FFFFFF` surfaces with `2px–3px` `#0B0B0B` outlines, `#F6DA2B` signal yellow accent, & `#CA715B` pixel-art mascot guide | Bold clean sans inside `#FFFFFF` pill (`2px solid #0B0B0B`, `78%` Y) with active/keyword boxed in `#F6DA2B`; top-left chapter pill, top-right mono citation/date stamp, bottom scrubber + Zeigarnik `[PREMIUM ?]`/`[STEP 4 ?]` badges | 0-cut continuous world (`AVG_DIFF ~11`); 20-bar spectrum staircase, 10x10->20x20 waffle morph, 2D physics debris flood, bar-to-card live upgrade + `PREMIUM` stamp slam, `Reel.tsx` meta code-explosion climax; `-14 LUFS`, `LRA ~2 LU`, VO + tactile foley (full spec: [`editorial-data-reel.md`](editorial-data-reel.md)) |

---

## 2. 0-Cut Continuous World & 2D-to-3D Physical Materialization Recipes

### A. Oversized Bento UI Virtual Camera (`0 Cuts`, Remotion / CSS)
- Build the entire multi-section UI at **`2.5x` viewport scale** (`1350x2400` inside `540x960` or `2700x4800` inside `1080x1920`) inside ONE transformed stage:
  `transformOrigin: '0 0'`, `transform: translate3d(-camX, -camY, 0) scale(camZoom)`.
- Drive `(camX, camY, camZoom)` with critically-damped `spring()` segments (`damping: 22, stiffness: 120, mass: 0.9`) or `cubic-bezier(0.16, 1, 0.3, 1)`.
- Layer micro-interactions inside the pan: hand-drawn SVG wavy underline (`pathLength=1`), integer odometer roll (`56 -> 120+`), cursor hover/click bounce, and staggered checklist blur-to-sharp (`8px -> 0px` over 6 frames) synced 1:1 to micro-foley clicks.

### B. 2D Bento Slab -> 3D Extruded Hardware Clamshell (`0 Cuts`, Three.js / R3F)
1. **Shared Texture**: Render the 2D UI onto a high-DPI offscreen `<canvas>` -> `CanvasTexture` (`anisotropy = 16`) mapped onto the top face of `RoundedBoxGeometry(w, thickness, h, 4, r)`.
2. **Orthographic-to-Isometric Pullback**: Start camera looking straight down `-Y` (`fov = 25`, `phi = 0`) so frame 0 matches the flat 2D UI seamlessly; animate spherical orbit (`phi: 0 -> 0.95rad`, `theta: 0 -> -0.55rad`, `dist: 1.0 -> 2.2`) while ramping slab thickness `scale.y: 0.01 -> 1.0` over `ContactShadows`.
3. **Mechanical Transformation**: Parent an OLED display lid to a hinge pivot (`rotation.x: 0 -> -1.15rad`), connect with a curved colored flex-ribbon `PlaneGeometry`, unfurl a braided cable via `TubeGeometry(CatmullRomCurve3)` with woven normal/alpha map, and depress individual 3D keycaps (`position.y -= 0.14 * pressEnv(t)`) synced to `[frame, char, sfx]` events that update the OLED `CanvasTexture` and trigger mechanical switch thock SFX.

### C. Oblique 3D Logo Flip & Colored Floor Shadow (`Laptop` / Product Reveal)
- Float a glossy extruded 3D emblem over a bright cyclorama (`#F8F7FF`) casting a **tinted brand-color floor shadow** (`#5B3DF5` at low opacity), flip it upright into a crisp flat 2D lockup beside wide-tracked (`0.25em`) uppercase grotesk, then cut on a sub-bass hit to the levitating 3D product over a cylindrical podium framed by out-of-focus curved foreground ribbons for depth parallax.

### D. Design-Tool & Optical Transitions
- **Figma 8-Handle Selection Box**: `1.5px solid #3B82F6` frame + 8 `7x7px` `#FFFFFF` handles (`1.5px solid #3B82F6`) + top-left dimension/name pill (`top: -22px`) -> zoom portal into screen or cloud stage.
- **Radial Halftone Click Ripple**: On Canvas2D/GLSL dot grid (`16px` pitch), compute `d = hypot(gx - clickX, gy - clickY)` and `r = clamp((waveR(t) - d) / bandW, 0, 1) * maxR` (`maxR = 9px` fills solid brand color inside while tapering cleanly into halftone dots along the expanding wave).
- **Red Block-Wipe Letter Reveal**: Solid accent block overlays each word; phase 1 (`0 -> 0.5`): `scaleX(0 -> 1)` from `left` while text `opacity: 0`; phase 2 (`0.5 -> 1.0`): text `opacity: 1` while block wipes out `scaleX(1 -> 0)` from `right`.
- **Velocity-Driven Directional Smear (30fps)**: Bind SVG `<feGaussianBlur stdDeviation="${vx} 0" />` directly to frame-delta velocity `vx = Math.abs(x[f] - x[f-1]) * 0.45` (or 4x subframe accumulation) so 30fps kinetic snaps feel optical rather than stiff CSS.

---

## 3. Hybrid Blender HD-2D Room + 2D Sprite Pipeline (Free Local/Colab)

For atmospheric 3D diorama / voxel-world / pixel-character videos:
1. **3D Room + 3-Camera Self-Fix (`ATELIER`)**: Study reference frame-by-frame -> script the 3D room in headless Blender (walls, desk, practical lamps/shelf LEDs, cameras) -> render **3 camera angles** and audit against reference (fix hazy/washed-out exposure, lamp temperature, screen glow, prop proportions until close-ups match).
2. **`prompts.md` Bespoke Asset Generation**: Save explicit prompts in `prompts.md` for every non-trivial character sprite, archival photo, or editorial illustration instead of coding crude SVG cartoons; generate free via Google Flow (`Nano Banana`) or local/built-in `image-generator`.
3. **HD-2D Sprite Integration**: Cut character out (`rembg`/alpha matte), mount as camera-facing plane inside the Blender 3D room, add slow dolly/push, subtle idle breathing scale, floating backlit dust particles, and shallow Depth of Field (`f/2.0–2.8`).
4. **Zero-Cost GPU Offload**: Render quick previews locally, or offload heavy 200+ frame Cycles renders to free Colab GPU via **`NOVA`** instead of paid cloud GPU rentals.

---

## 4. Agency One-Chat Production & Audio Mastering Loop

1. **Pick Look Bible + Dissect Reference**: Extract exact telemetry (`media_prep.py dissect` + `ffprobe`) before coding a single frame.
2. **Storyboard Approval + `prompts.md`**: Lock scene-by-scene beat sheet and generate any required editorial/character images upfront.
3. **Frame-Exact SFX-Only Mix (`SONIC` + FFmpeg)**: Place crisp short foley WAVs (`click`, `pop`, `thock`, `whoosh`, `paper`, `ding`) from a JSON event timeline via FFmpeg `adelay` + `amix` locked to exact motion impact frames; omit BGM by default (or duck `-6 dB` if requested) and master with two-pass `loudnorm=I=-14:TP=-1.5:LRA=11` (matches agency `-13.5` to `-15.3 LUFS` punch).
4. **Multi-Frame Visual Self-Fix Gate**: Render contact sheets / 3-camera checks, inspect for haze, overlap, clipping, or stiff timing, fix, and re-verify before final export.
