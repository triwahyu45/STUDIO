# Acoustic Wave-Front Animation ("Animate Sound You Can See")

Clean-room motion-design protocol for visualizing sound propagating through a 2D/3D world instead of generic global fade-ins. Every output is a **pure deterministic function of song/video time `t`** (`f(t)`) so parallel headless Playwright or Blender workers always render identical frames.

---

## 1. Four Core Principles

1. **Spread From the Origin ("From the Bell")**
   - Never fade the entire scene in uniformly. Anchor the wave at the physical sound emitter `origin` (bell, speaker, footstep, pluck, drop).
   - Compute radial distance `d = hypot(p - origin)`. Every tile, prop, or UI node wakes strictly when the wave reaches it: `t_hit = t_strike + t_hitstop + d / speed`.
2. **Leading Glowing Front + Trailing Echo**
   - Render a bright, tight leading crest centered at `R(t)` plus a dimmer, softer trailing echo ring at `R_echo = R(t) - echo_gap`:
     - `lead_energy = exp(-((d - R) / lead_width)^2)`
     - `echo_energy = 0.35 * exp(-((d - (R - echo_gap)) / echo_width)^2)` (when `R > echo_gap`)
     - Soft radial wake behind `R`: `smoothstep(0, 1, clamp((R - d) / wake_fade, 0, 1))`
3. **Make the World React (Damped Prop Impulse)**
   - When `t >= t_hit`, trigger a staggered physical & emissive impulse per prop using elapsed local time `tau = t - t_hit`:
     - `prop_impulse = exp(-decay * tau) * sin(2 * pi * freq * tau)` (subtle vertical hop, scale pop, or emissive flare).
     - `world_reveal = 1 - exp(-reveal_rate * tau)` (keeps wireframe/edges glowing dimly after the wave passes).
4. **Anticipation Wind-Up + 3-Frame Hit-Stop Freeze**
   - **Wind-up (`windup_s` ≈ `0.15–0.30 s` before `t_strike`):** compress/pull inward, dim surrounding wireframe, and brighten the isolated emitter orb (`anticipation` eases `0 -> -1`).
   - **Hit-stop (`hit_stop_frames = 3`, e.g., `50 ms` @ 60 fps / `100 ms` @ 30 fps):** freeze wave expansion (`radius = 0`) while pulsing `impact_flash = 1.0` so the strike punches before releasing the wave.

---

## 2. Color Contrast & Art Direction Recipe
- **Background:** near-black matte void (`#030807`–`#070A0D`) with thin low-poly wireframe/grid architecture.
- **Warm Origin vs Cool Wavefront:** tiny warm-gold/amber emitter orb (`#FFC857`) + rim light on the striker, contrasted against high-bloom electric mint/emerald or cyan wavefront rings (`#4CFFBB` / `#38BDF8`).
- Keep bloom additive and edges razor sharp — avoid noisy confetti clutter so the expanding arc reads instantly at phone size.

---

## 3. Drop-In GLSL Fragment Snippet (Three.js / WebGL2)

```glsl
// Uniforms: uOrigin (vec3), uRadius (float), uEchoGap (float), uImpact (float)
float d = distance(vWorldPos, uOrigin);
float lead = exp(-pow((d - uRadius) / 0.35, 2.0));
float echo = step(uEchoGap, uRadius) * 0.35 * exp(-pow((d - (uRadius - uEchoGap)) / 0.70, 2.0));
float wake = smoothstep(0.0, 0.4, uRadius - d) * 0.22;
vec3 waveCol = vec3(0.30, 1.00, 0.73) * (lead * 1.8 + echo + wake);
waveCol += vec3(1.00, 0.78, 0.34) * uImpact * exp(-d * 1.5);
```

---

## 4. Frame-Accurate Cue Generator (`scripts/wavefront_math.py`)

```bash
python -B scripts/wavefront_math.py --duration 1.5 --fps 30 --strike 0.4 --distance 6.0 --json
python -B scripts/wavefront_math.py --duration 3.0 --fps 60 --strike 0.5 --distance 12.0 --out cues.json
```

Feed the exported JSON directly into **Blender `bpy`** (`ATELIER`), **Three.js** (`PRISM`), **Canvas2D/Playwright** (`STUDIO`), or **FFmpeg** overlays.
