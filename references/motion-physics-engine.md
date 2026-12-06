# Motion Physics, Easing, Living Camera & Automatic Motion QA Engine

Universal physics & timing discipline for every code-driven video in `STUDIO` (Remotion, React, Canvas2D, WebGL/Three.js, Python). Full deep-dive equations & tables are available locally in companion skill `skills/motion-physics-bible/` when installed.

---

## 1. Core Motion Physics Axioms & Exact Handoff Rules

1. **Deliberate Easing Only**: Never leave framework defaults or `linear` on primary moves (`linear` is allowed only for scene-long ambient drift, constant spins, tickers, or global time-remaps). Prefer exact functions (`outExpo`, `outQuart`, `outQuad`, `inCubic`, `inQuint`, `inCirc`, `inOutCubic`, `inOutQuint`, `outBack`, damped spring, parabolic bounce) over rough bezier approximations.
2. **Zero Dead Frames (`< 0.3 px/f` @ 1080p)**: Every frame must exhibit visible motion (primary move, secondary follow-through, ambient gradient/camera drift); holds are *living holds*, and the final frame still breathes.
3. **Additive Overlap (`Never A -> stop -> B`)**: Sum independent delta tweens (`base + sum(delta_i * ease_i(t))`) instead of switching `if/else` segments. Start the next same-element motion during the decelerating settle tail:
   - `outExpo` (peak `6.9x`, `t95=0.43`) -> handoff **`@50%`** (`40–65%`)
   - `outQuart` (peak `4.0x`, `t95=0.53`) -> handoff **`@60%`** (`50–70%`)
   - `outQuad` (peak `2.0x`, `t95=0.78`) -> handoff **`@70%`** (`60–80%`)
   - `inOutQuint` -> **`@68%`** | `inOutCubic` -> **`@72%`** | `inOutQuad` -> **`@75%`**
4. **The Ease-IN Exception (Critical)**: Motions peaking at `t=1` (`inQuad`, `inCubic`, `inQuint`, `inCirc`, bounce-fall) **NEVER hand off early (`100%`)** — interrupting them destroys impact. Their landing frame must trigger either an **impact reaction** (squash & stretch preserving area `scaleX = 1/scaleY`, dust particles, camera trauma punch), a **clean off-screen exit**, or a **2–6f tension beat**.
5. **No Frame-Identical Sync Starts**: Stagger sibling elements by `8–30%` of item duration (`1f` chars, `2–3f` words, `3–5f` cards @ 30fps) with total spread `<= 1x` single-item duration; use seeded deterministic jitter (never `Math.random()`).
6. **Overshoot Hygiene**: Confine overshoot (`outBack`, `spring`, `elastic`) strictly to **one property per element** (position, scale, or rotation). Never allow overshoot on `opacity`, `blur`, `color`, or exact numeric counters/charts.
7. **Mass & Projectile Physics**: Heavier/larger elements take softer curves (`outQuart`/`inOutCubic`) and longer tiers; vertical jumps use `outQuad` up + `inQuad` down; bounces decay geometrically (`height * e^2`, `airtime * e`) off a visible surface with sharp velocity reversal at contact.

---

## 2. Pacing Profile, ITU-R BT.1359 Sync & Motion Score

Declare a **Pacing Profile** before writing keyframes:
- **Mode & Grid**: `FAST` (`128 BPM`), `MEDIUM` (`110 BPM`), `SLOW` (`80 BPM`), or `VARIABLE`; quantize every primary accent frame to the grid (`±1f` tolerance: `out` accents on start frame, `in` on end frame, `inOut` transitions on midpoint).
- **Duration Palette & Rhythm**: Lock `3–4` durations as beat multiples (`{1/4, 1/2, 1, 2}` beats) and apply consistent house-style timing across matching actions with `3+1` rhythmic variation.
- **VO Sync (ITU-R BT.1359)**: Visual emphasis lands on the word onset or **`1–2 frames early`**, never late; pauses `> 0.4s` become camera breaths or transitions, not frozen frames.
- **Motion Score Before Code**: Draft a table (`Element | Property | Start | Dur | Delta | Curve | Why | Handoff`) verifying overlap, single-hero eye-trace focus, and readable text hold minimums before coding components.

---

## 3. 5-Layer Additive Camera Rig (Log-Zoom + Trauma² Shake)

Build camera state in world coordinates `{ x, y, logZoom, roll }` as a pure function of fractional frame `f` (`zoom = Math.exp(logZoom)` for perceptual speed uniformity, pivoting cleanly on the hero subject):
1. **L1 Base Drift**: Continuous `linear` or long `inOutSine` (`1.00 -> 1.05–1.10` scale or `2–5%` pan + `0.5–1.5°` roll) from frame 0 to last frame.
2. **L2 Overlapping Beat Moves**: Must be big enough to feel (`>= 15%` frame width translate or `>= 12%` zoom); overlap consecutive camera moves at `65–75%`.
3. **L3 Organic Spring Follow**: Critically damped spring (`damping: 200, stiffness: 80`) with `4–8f` lag + central `20–30%` dead-zone so the camera ignores nervous micro-motion.
4. **L4 Operator Settle + Parallax**: Multiply layer motion & zoom by fixed depth factors (BG `0.2–0.5x`, Hero `1.0x`, FG occluders `1.3–2.0x` with DoF blur). Never alter parallax constants mid-shot.
5. **L5 Seeded Trauma² Shake (Smooth fBm Noise)**: Sum decaying linear trauma events (`traumaAt(f, events, decay=0.12)`), apply `k = trauma^2` to 2-octave smoothstep value noise (seeded separately per X/Y/roll axis). Use only two profiles: **Handheld breathing** (`0.3–1.5 Hz`, `0.2–0.6%` W, `0.2–0.6°` roll) or **Impact trauma** (`8–15 Hz`, `0.5–1.5%` W, `0.5–1.5°` roll decaying in `4–10f` @ 30fps). Always maintain overscan so corners stay inside world bounds.
- **Judder & Comfort Limits**: Keep sustained linear pans `<= 1 frame width / 5–7s` (`~9 px/f` @ 30fps, `4.6 px/f` @ 60fps); cap beat roll `<= 8°` (except `<= 1/2`-beat blurred spins); never stack large roll + large zoom simultaneously.

---

## 4. Velocity Motion Blur & 9-Check Automatic Motion QA

- **Physical Motion Blur**: Default `180°` cinema shutter (`225–270°` for fast UI, `360°` for whip transitions). Prefer **sub-frame sampling** across `[f - shutter/360, f]` in linear light with `samples = clamp(ceil(maxBlurPx / 2.5), 8, 32)` (eliminates ghost copies). For cheap per-element fallback, compute central-difference velocity `(fn(f+0.5) - fn(f-0.5))` and apply directional blur along `atan2(vy, vx)` only when `blurLen > 1.5px` (zero blur at rest).
- **Seamless Transition Laws**: Cut strictly at **peak velocity** (`inQuint` out -> `outExpo` in, `60–80%` overlap), preserve motion direction across the cut, and land accent on a phrase downbeat.
- **Run 9-Check Automatic QA Before Delivery**:
  1. `0` dead frames (`< 0.3 px/f`)
  2. `0` handoff violations (Ease-OUT overlaps inside window; Ease-IN finishes `100%`)
  3. `0` frame-identical sync starts across sibling elements
  4. `0` un-whitelisted `linear` curves on primary moves
  5. `0` forbidden overshoots (`opacity` outside `[0,1]`, `blur < 0`, overshooting counters)
  6. Grid alignment (`±1f`), duration palette compliance, and minimum reading holds
  7. Camera QA (always moving, `>=15%`/`>=12%` beat amplitude, 4-corner overscan coverage, judder/roll limits)
  8. Motion blur sample sufficiency on fastest entrance/impact/whip frames
  9. Dual watch check: review full export once **with sound** (groove/sync) and once **muted** (visual rhythm alone).
