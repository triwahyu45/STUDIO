# Procedural Python ASCII / Glyph Cinema ("Code-as-Cinema")

Pure-Python CPU engine (`NumPy` + `Pillow` + `subprocess` FFmpeg pipe — zero GPU/OpenGL/Pygame dependencies) for rendering narrative 9:16 vertical colored ASCII/monospace glyph short films (`1080x1920 @ 30fps`) with a synchronized live-scrolling view of the script's own source code in the lower third.

---

## 1. Split-Screen Composition & Decoupled Dual-Grid

Separating simulation resolution from glyph typography density keeps CPU frame times fast while producing rich, painterly ASCII frames:

- **Canvas**: `1080 x 1920`, `30 fps` (e.g. `45.0s` = `1,350` frames).
  - **Top 67.9% (`1080 x 1304`)**: Colored ASCII/glyph cinema viewport + minimal HUD (top-right `t XX.XXs`, bottom-left live particle counts like `petals 156 · blooms 140 · sparkles 75`, bottom-right subtle watermark).
  - **Bottom 32.1% (`1080 x 616`)**: Simulated dark IDE panel (`● script.py · running · 30 fps`) live-scrolling syntax-highlighted lines of the **actual running source file** from start to end across the runtime.
- **Dual-Grid Projection**:
  - **Logical simulation grid**: `CELL = 8` -> `135 x 163` `float32` RGB buffer (fast NumPy scene/particle math).
  - **True Glyph projection grid**: `GLYPH_CW = 6`, `GLYPH_CH = 8` -> **`180 x 163` = `29,340` colored monospace glyphs/frame** (zero dots; crisp Windows `consolab.ttf` / `courbd.ttf` or cross-platform monospace fallback).

---

## 2. Story-Driven Color Arc & Transitions

Define semantic color palettes (`dict[str, dict[str, tuple[int, int, int]]]`) with shared keys (`sky_top`, `sky_mid`, `sky_hor`, `cloud_hi/lo`, `bldg_far/mid/win`, `tree_dk/md/hi`, `trunk`, `fence`, `walk_hi/lo`, `curb`, `road`, `lamp_post/glow`, `sun`, `rim`, `leaf_a/b`) and interpolate via `lerp_pal(a, b, smoothstep(t0, t1, t))`:

- **5-Beat Narrative Arc Example**: `cool_neutral` (solitary walk) -> `neutral_warm` (close-up) -> `golden` (warm memory montage: cafe, flowers, open book, sunset silhouette) -> `balanced` (acceptance) -> `senja` (twilight dusk with rising fireflies & fading-in stars).
- **Signature Transitions**:
  1. **Coarse 3x Out-of-Focus Occluder Wipe**: Sweep a foreground dark silhouette rendered with `COARSE_RAMP = " .':;+*x%#"` diagonally across frame to bridge into a montage.
  2. **Pixel-Locked Match Cut (`0.000s`)**: Snap palette and scene cleanly on the exact beat timestamp (`t = 29.00s`) while holding character silhouette continuity.
  3. **Smoothstep Palette Grade (`0.50s`)**: Shift daytime/balanced tones smoothly into twilight (`senja`) without cutting camera.

---

## 3. Core Vectorized Rendering Techniques (Zero OpenCV / Zero GPU)

1. **4x-Supersampled Glyph Bank + Synthetic Woven Shade Blocks**:
   - Pre-render monospace glyph alpha masks at `4x` resolution (`cw*4, ch*4`) via Pillow `ImageDraw` and downsample with `Image.Resampling.LANCZOS` (plus an optional softer `2x` `BILINEAR` + `box_blur_2d(radius=1)` bank with gamma `** 0.85`).
   - Synthesize Unicode shade blocks (`\u2591`, `\u2592`, `\u2593`) procedurally with woven modulo stipple bitmasks (e.g., `(((xx + yy * 2) % 4) == 0).astype(np.float32) * 0.56`) so mid-tones never turn into ugly flat solid rectangles.
2. **Zero-Loop O(1) Separable 2D Box Blur (`box_blur_2d`)**:
   - Pad `(H, W, 3)` `float32` array with `np.pad(..., mode="edge")` and compute running window sums via `np.cumsum` along X, then along Y — constant time per pixel on pure NumPy.
3. **Dual-Radius Golden Bloom (`apply_glyph_bloom` / `apply_dreamy_bloom`)**:
   - Compute BT.601 luminance (`0.299*R + 0.587*G + 0.114*B`), threshold highlights (`84.0` for glyph glow; `132.0` for dreamy montage bloom), run two stacked `box_blur_2d` passes (`radius=3` and `radius=6`), and additively blend with a warm golden tint (`[1.08, 0.94, 0.72]`).
4. **Procedural Soft Glow (`add_soft_glow`)**:
   - Bounded `np.mgrid` radial elliptical falloff `g = (np.clip(1.0 - d, 0.0, 1.0) ** power) * strength`, additively stamped onto the logical float32 RGB grid.
5. **Row-Profile Silhouette & Discrete Dithered Rim Lighting (`dot_field_profile`)**:
   - Build characters, hands, and props procedurally into a scalar coverage field using row spans `xl, xr = span_fn(y)` (head -> shoulders -> torso taper -> coat/dress flare).
   - Compute 4-way directional exposure (`exp_r`, `exp_l`, `exp_u`, `exp_d`) weighted by light vector (`light_dx`, `light_dy`) and vertical falloff (`rim_y_fade` peaking on hair/shoulders).
   - Threshold with ordered dither (`rim_score >= 0.28 + 0.34 * dither_sub`), then add a **1-cell inward morphological step (`adj_rim`)** for a warm amber inner catch light.

---

## 4. Built-In Fast QA Harness & Encoding

- Always expose CLI flags:
  - `--stills-only` / `--qa`: Export 9 representative keyframe PNGs (`out/frames/`) in seconds for visual inspection before committing to a full 1,350-frame render.
  - Full render: Pipe raw RGB frames directly via `subprocess.Popen` into FFmpeg (`libx264`, `yuv420p`, `movflags +faststart`), then run `python -B scripts/media_prep.py probe <out.mp4>` before delivery.
