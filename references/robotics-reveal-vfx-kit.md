# Robotics & Hardware Reveal VFX Kit (CAD + 2D Motion Graphics)

Distilled from `@ftc5214helios` (`Dhq8nqDTdjs`, 2027-01-01, `15.17s` `1920×1080`, 100% 3D PBR CAD renders + 2D/2.5D motion graphics, ~130–138 BPM). Pairs with **`ATELIER`** (`references/hardware-reveal-cinema-pipeline.md`) for Blender `bpy` CAD passes, Object Index/Cryptomatte alpha cutouts, and studio lighting.

---

## 1. 3-Tone Industrial Color & Pacing Blueprint

- **Strict 3-Tone Palette (Zero Muddy Midtones):**
  - Crushed blacks: `#000000` / `#0A0A0A`
  - Cyber-yellow accent: `#FFE000` / `#F7E869`
  - Crisp speculars & LEDs: `#FFFFFF`
- **5-Beat Reveal Cadence (~15s Edit):**
  1. **Intro Grid Void (`0.0–2.0s`):** locked symmetrical hero CAD on white tile grid vs `#000` void, hit with rhythmic blur/highlight pulses.
  2. **Accelerating Numbered CAD Orbits (`2.0–4.85s`):** `01 → 02 → 03` (`1.30s → 0.77s → 0.60s`), bridged by 2–3 frame yellow/white flashes.
  3. **Mid-Track Telemetry Spec Card (`4.85–6.85s`):** shrinks plate to `~52%` centered card over micro-dot grid, then `0.6s` solid yellow tension breath before drop 2.
  4. **Rapid Graphic/CAD Escalation (`6.85–11.5s`):** halftone reveal → kinetic cutout → `64px` mosaic wipe → exploded flat-lay → poster cutout with 1–2 frame pixel/dither glitch strobes.
  5. **4-Row Outro Lockup + Audio Tail (`11.5–15.2s`):** brand stack resolves cleanly over micro-dot grid, hard cut to `#000` tail.

---

## 2. Complete 10-Effect Catalog & Code Recipes

### 1. Vertical Blur Burst + Unblurred PiP Inset
Full-frame vertical motion blur interrupted for `~0.10s` by a razor-sharp rectangular crop box in the corner:
```bash
ffmpeg -i in.mp4 -filter_complex \
  "[0:v]split=2[bg][fg]; \
   [bg]avgblur=sizeX=1:sizeY=60[blur]; \
   [fg]crop=420:260:1420:760[pip]; \
   [blur][pip]overlay=1420:760:enable='between(t,0.55,0.65)'[out]" \
  -map "[out]" -map 0:a? out.mp4
```

### 2. Additive / Screen Yellow Sweep Blocks
Sharp semi-transparent `#FFE000` rectangles with outer feather sweeping left/right across the static hero frame on intro beats:
```bash
# Composite a feathered #FFE000 block via Screen blend
-filter_complex "[0:v]split=2[base][tint]; \
  [tint]crop=480:ih:220:0,drawbox=w=iw:h=ih:color=#FFE000:t=fill,gblur=sigma=8[blk]; \
  [base][blk]overlay=220:0:shortest=1,blend=all_mode=screen:all_opacity=0.65:enable='between(t,1.05,1.35)'[out]"
```
*(Or render feathered `<rect>` elements directly on an HTML/Canvas overlay with `globalCompositeOperation = 'screen'` for smoother left/right tweening.)*

### 3. 3D-Projected Tracking HUD (`01`) & Curved Bezier Node Web (`02`)
Export exact per-frame 2D coordinates from Blender `bpy` — zero manual motion tracking:
```python
from bpy_extras.object_utils import world_to_camera_view
import json

tracks = []
for f in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(f)
    for empty in target_empties:
        v = world_to_camera_view(scene, cam, empty.matrix_world.translation)
        if v.z > 0 and 0.0 <= v.x <= 1.0 and 0.0 <= v.y <= 1.0:
            tracks.append({
                "frame": f, "id": empty.name,
                "x": round(v.x * res_x, 1),
                "y": round((1.0 - v.y) * res_y, 1),  # flip Y for SVG/Canvas
            })
Path("tracks.json").write_text(json.dumps(tracks), encoding="utf-8")
```
- **Shot `01` (Bounding-Box HUD):** load `tracks.json` in SVG/Canvas to draw `1.5px` `#FFE000` rects + monospace `x: ### y: ###` badges (`#FFF` on dark translucent pill) + bold italic corner index `01`.
- **Shot `02` (Bezier Node Web):** pick 1 central chassis node `(cx, cy)` radiating `12–14` white quadratic Beziers (`<path d="M cx,cy Q mx,my tx,ty" />`) to floating yellow `x` crosshairs with coordinate tags.

### 4. Luminance Invert / Solarize Blueprint Flash
2-frame transition flash blowing dark shadows white while preserving crisp dark structural outlines:
```bash
negate,eq=contrast=1.6:brightness=0.1:enable='between(t,4.72,4.80)'
```

### 5. Shrink-to-Telemetry Spec Card (`03b`)
Scale the 3D shot to `~52%` centered viewport over a `#050505` matte with faint micro-dot grid (`24–32px` spacing), surrounded by:
- Pulsing vertical equalizer/bar motif morphing to a `3×4` yellow checkerboard.
- Top-right uppercase yellow technical callout (`ENGINEERED WITH INTENT...`).
- Bottom-left index/code name over an expanding full-width `#FFE000` rule bar.

### 6. Halftone Dot-Matrix Reveal & 4×4 Bayer-Dither Silhouette Strobes
Export alpha-matted CAD PNGs (`Cryptomatte` / transparent background) from Blender and process on an offscreen `<canvas>`:
- **Halftone Reveal:** sample every `step = 8..24 px`; draw `#FFFFFF` circles where `radius = luma * step * 0.5`, ramping down into the crisp shaded CAD plate.
- **Bayer-Dither Strobe (1–2 frame off-beat glitch):** threshold alpha-matted luma against a normalized `4×4` Bayer matrix into flat `#FFF` or `#FFE000` blocks on `#000` background.

### 7. Nearest-Neighbor Pixelation Ramps & `64px` Mosaic Block Wipes
- **Pixelation Ramp (`64px → 1px` and reverse):** draw the cutout onto a tiny offscreen canvas (`w/block, h/block`), then blit back at full size with `ctx.imageSmoothingEnabled = false`.
- **Mosaic Block Wipe (`64×64` grid):** iterate grid `(col, row)` with deterministic seeded `rand`; reveal cell color (`#FFE000`, `#FFF`, `#000`, or `transparent` exposing next shot) via `progress * 1.4 - (col / cols + rand * 0.3)`.

### 8. Exploded CAD Flat-Lay + Radial Spline Leaders + Whip-Pan Flash
- **Camera:** high-angle top-down orthographic or long focal length (`85mm+`) over a white/yellow-striped architectural floor, keyframing sub-assemblies outward along radial vectors.
- **Leader Lines:** curved yellow SVG splines linking each separated part to a tiny square pin/tag.
- **Exit Whip-Pan:** horizontal blur ramp into a 2-frame `#FFF` → `#FFE000` flash:
  ```bash
  avgblur=sizeX=80:sizeY=1:enable='between(t,9.50,9.72)'
  ```

### 9. Poster Cutout + Strobe Impact Flashes
Place the sharp alpha-matted CAD hero over solid `#FFE000` with massive slanted `#000` team/model digits behind it and an offset `#000` drop-rectangle. Punctuate kick/snare transients with 2–3 frame solid flashes:
```bash
drawbox=x=0:y=0:w=iw:h=ih:color=#F7E869:t=fill:enable='between(t,3.33,3.42)'
```
*(Respect BT.1702 flash-safety limits — avoid clustering rapid high-contrast flashes within any 1-second window.)*

### 10. 4-Row Kinetic Outro Stack (`scaleY` Slam + LED Dot-Matrix Sweep)
Over `#000` micro-dot grid, stack 4 rows of wide geometric sans (`Eurostile` / `Microgramma` / `Monument Extended` style):
1. Bold `#FFE000` solid fill.
2. Bold italic `#FFE000` slammed with `transform: scaleY(...)` overshoot (`cubic-bezier(0.16, 1, 0.3, 1)`).
3. `1px` `#FFFFFF` stroke outline (`WebkitTextStroke: 1.5px #FFF; color: transparent`).
4. `7×5` circular yellow LED dot-matrix bitmap sweeping alpha left-to-right.

---

## 3. Pre-Render QA Guardrails

1. **Clean Cutout Edges:** Export straight (unpremultiplied) alpha or verify Cryptomatte matte on both `#000` and `#FFE000` backgrounds for zero dark halos.
2. **Projection Bounds:** Guard `world_to_camera_view` with `v.z > 0` and `0 <= v.x, v.y <= 1` so behind-camera empties never wrap onto HUD overlays.
3. **BT.1702 Flash Safety:** Keep 2–3 frame `#FFF`/`#FFE000`/invert hits spaced across beats (never continuous >3 Hz full-screen strobes).
4. **Keyframe Precheck & Final Encode:** Inspect 1 keyframe per beat (`01`, `02`, `03b`, halftone, mosaic wipe, flat-lay, poster, outro) before final H.264 encode:
   ```bash
   ffmpeg -i frames_%04d.png -i audio.wav -c:v libx264 -pix_fmt yuv420p -crf 16 -c:a aac -b:a 192k -movflags +faststart out.mp4
   ```
