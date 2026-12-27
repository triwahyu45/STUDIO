# Procedural Python Pixel-Art & Creative-Coding Music Videos

Clean-room techniques for building bold, zero-limit **retro pixel-art lyric videos & sci-fi loops** purely with **Python + NumPy + Pillow + FFmpeg** (no AI image generators, no 3D software required).

*(Inspired by public Python creative-coding pixel-art music reels; all code and palettes below are original and reusable.)*

---

## 1. The 4 Core Visual Ingredients

1. **Low-Res Internal Grid → Nearest-Neighbor Upscale**
   - Render everything onto a tight pixel canvas (e.g. `180×320` or `240×426` for `9:16`).
   - Upscale `4×` / `3×` using **`Image.Resampling.NEAREST`** to `720×1280` or `1080×1920` — crisp razor-sharp pixels, `16×` fewer pixels to compute!
2. **Ordered Bayer 4×4 Dithering Over Tight Palettes**
   - Pick **6–12 cohesive colors** per mood ramp (e.g., deep indigo → muted plum → coral amber → cream highlight — never rainbow noise).
   - Map continuous gradients (`0..1`) through a tiled `4×4` Bayer threshold matrix (`(bayer + 0.5) / 16 - 0.5`) before quantizing to the palette index. That instantly produces authentic retro dithering in skies, glow halos, nebula spirals, and even bold display typography!
3. **Vectorized NumPy Math Primitives**
   - **Logarithmic spiral galaxy:** `r = r0 + span * u**p`, `theta = arm * pi - twist * log(r + eps) + normal_jitter`, `z = normal * (base + slope * r)`. Project `(x, y, z)` with perspective tilt + rotate smoothly with `t`.
   - **Radial shockwave / shatter ring:** `exp(-((d - ring_r) / width)**2)` pushes debris plates outward along unit normals from an impact seam.
   - **Shimmering pixel water reflection:** copy rows above the horizon vertically flipped into the lower third, tint darker toward the bottom, and displace each row horizontally by `int(amp * sin(y * freq + t * speed))`.
4. **Live Highlighted Code Strip (Signature Dev Reel Look)**
   - Overlay a subtle dark bottom gradient holding `5–7` lines of the real math function that drives the shot.
   - Keep surrounding lines dimmed (`~30%` alpha) and **brighten the single active line** with a soft translucent highlight bar synced to the beat/cut.

---

## 2. Starter Code & Quick Workflow

- **Runnable template:** [`templates/pixel_dither_loop_starter.py`](../templates/pixel_dither_loop_starter.py)
  ```powershell
  python -B scripts_or_templates/pixel_dither_loop_starter.py --stills   # quick PNG check
  python -B scripts_or_templates/pixel_dither_loop_starter.py            # full 4s H.264 MP4
  ```
- **Tuning tips:**
  - Always check 1–2 `--stills` frames visually before encoding a full 30–60s video.
  - Pair crisp pixel art with `-14 LUFS` audio via `SONIC` and `-movflags +faststart -pix_fmt yuv420p` for instant mobile playback.
  - Keep lyric text bold, high-contrast, outlined in deep navy/black, inside top/center safe margins (above the scrolling code band and below IG/TikTok UI icons).
