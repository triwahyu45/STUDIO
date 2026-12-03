# Full-Web Zero-Install 2D/2.5D Vector Puppet Animation ("Web-Moho" Engine)

Production architecture for buttery-smooth **60 FPS on 1s** 2D/2.5D anime character & prop animation running **100% in the browser** with zero desktop install (no Moho Pro, Blender, Spine, or Node bundler required). Distilled from 2D Bezier vector + Smart-Bone rigging craft and mapped directly onto native browser APIs (Canvas2D / WebGL2 + WebCodecs `mp4-muxer`).

---

## 1. Why Full-Web Matches Moho-Grade Smoothness (Engine Decision Matrix)

Buttery 60fps 2D anime reels do **not** rely on heavy 3D PBR raytracing or frame-by-frame hand-drawn 12fps cels. Their smoothness comes from **lightweight math**: cubic Bezier vector contours + 2.5D Smart-Bone control-point morphs + dual-weight skeletal skinning + angular damped springs + Smooth cubic interpolation @ `60 FPS, Interval = 1`. Every operation runs comfortably at locked `60–120 FPS` in a single HTML file on any laptop or tablet.

| Full-Web Zero-Install Path | Core Runtime | Best Used For | Trade-Off |
| :--- | :--- | :--- | :--- |
| **A. Single-HTML Canvas2D Vector Puppet** *(Default)* | Pure ESM JS + Canvas2D `Path2D` + WebCodecs `mp4-muxer` (~25–40 KB) | Moho-style 2D/2.5D anime shorts, vehicles/props, full code/JSON control, zero bundler | Requires authoring vector contours + Smart-Bone delta tables in SVG/JSON |
| **B. WebGL2 Skinned 2D Mesh** | PixiJS v8 / Three.js Ortho `BufferGeometry` + custom vertex skinning | Painted raster PNG/PSD character layers needing Live2D-style triangle mesh deformation | Needs triangulated mesh UV layout per body part |
| **C. Rive Web Editor + `.riv` Runtime** | Browser-native visual editor (Bones + Mesh + Joysticks + State Machine) + `@rive-app/canvas` | Visual GUI curve/rig authoring in browser without installing desktop apps | Proprietary `.riv` binary format (free tier available for web authoring) |
| **D. 3D Cel-Shaded Web-VRM (`KAGAMI`)** | Three.js + `@pixiv/three-vrm` (`references/web-anime-vrm-rig.md`) | True 360° camera orbits, dramatic dolly-zooms, or full-body perspective turns | Slightly heavier GPU load; requires `.vrm` model instead of 2D vector art |

---

## 2. 2D Anime Visual & Cel-Shader DNA (Zero Slop)

Match crisp 2D vector anime production values without flat Flash-puppet stiffness:

- **Warm Tinted/Sepia Outlines (Never `#000000`)**:
  - Skin & hair strokes: warm sepia (`#4A3832` to `#5C4038`).
  - Clothes & props: hue-matched dark strokes (base fill with lightness `-32%`, saturation `+10%`).
  - Stroke styling: `ctx.lineJoin = 'round'`, `ctx.lineCap = 'round'`, width `1.8–2.6px` (clamp screen-space stroke width during camera push-ins via `baseWidth / Math.pow(camZoom, 0.65)` so close-ups never look bloated).
- **2-Tone Flat Cel Shading**:
  - Render each limb/hair/clothing shape as: `(1) Base flat fill -> (2) ctx.save(); ctx.clip(); draw 1 hard-edged vector shadow polygon -> ctx.restore() -> (3) Stroke outline on top`.
  - Avoid soft muddy airbrush gradients on limbs; keep shadows crisp and directional.
- **Face Micro-Polish**:
  - **Cheek Blush**: Soft `ctx.createRadialGradient` (`rgba(255, 122, 138, 0.36)` -> `0.0`) attached to cheek morph anchors.
  - **Anime Eyes**: Masked iris inside sclera clip path + upper crescent shadow + crisp pure-white `#FFFFFF` dual-dot specular highlights that lag eye movement subtly (`0.15×` parallax).
- **2.5D Z-Space Staging & Cached DOF Backdrops**:
  - **Hard Performance Rule**: NEVER call `ctx.filter = 'blur(8px)'` per frame on a `1080×1920` canvas (tanks Canvas2D below 25fps). Pre-blur background/foreground 2D plates **once at startup** into cached `OffscreenCanvas` layers.
  - Stage multiple 2D planes (sky, far buildings, midground props, character, foreground bokeh) at virtual Z depths and project with `scale = focal / (focal + z)` for subtle parallax and camera push-ins.

---

## 3. Smart-Bone 2.5D Control Dial System (Zero Popping)

Replace choppy frame-swap switches with continuous normalized **Smart-Bone Dials** that drive synchronized vector point morphs AND animated layer Z-order swaps:

### Standard Character Dial Rig
- **2.5D Pose Turns (`[-1, +1]`)**: `headTurn` (L/R), `headPitch` (up/down), `bodyTurn` (torso twist).
- **Face & Expression (`[0, 1]` or `[-1, 1]`)**: `blink`, `eyeLookX`, `eyeLookY`, `browMood` (sad -> neutral -> angry), `mouthOpen`, `mouthRound`, `mouthSmile`.
- **Secondary & Modular**: `hairWave` (manual wind bias), `outfitIndex` (clean modular layer swap).

### Additive Bezier Control-Point Morph Evaluator
Store each vector contour as cubic Bezier knots (`{ x, y, inX, inY, outX, outY }`) plus sparse delta arrays per Smart-Bone dial (`left`, `right`, `up`, `down`, `closed`):

```javascript
export function evalMorphContour(baseKnots, morphMap, dials) {
  return baseKnots.map((k, i) => {
    let { x, y, inX, inY, outX, outY } = k;
    for (const [dialName, spec] of Object.entries(morphMap)) {
      const u = dials[dialName] ?? 0;
      const d = u >= 0 ? spec.pos?.[i] : spec.neg?.[i];
      if (!d) continue;
      const w = Math.abs(u);
      x += d.x * w;     y += d.y * w;
      inX += d.inX * w; inY += d.inY * w;
      outX += d.outX * w; outY += d.outY * w;
    }
    return { x, y, inX, inY, outX, outY };
  });
}
```

- **Animated Z-Order Layer Swaps**: Compute deterministic sort keys from dials every frame (e.g., `farEar.z = headTurn > 0 ? -12 : +12`, `farArm.z = bodyTurn > 0 ? -20 : +18`) and sort drawable layers by `z` before painting so head/body turns cleanly pass far features behind the silhouette.
- **Continuous Parametric Lip-Sync & Blink**:
  - **Lip-Sync**: Drive `mouthOpen`, `mouthRound`, and `mouthSmile` smoothly from either Web Audio `AnalyserNode` (low-mid RMS -> `mouthOpen`, spectral centroid -> `mouthSmile`/`mouthRound`) or pre-computed `words.json` phoneme curves (`60–90ms` smooth easing). Never snap between 3 static mouth sprites.
  - **Blink**: Asymmetric natural bell curve (`0.06s` fast close -> `0.03s` closed hold -> `0.11s` ease-out open) with subtle `-2px` lash squash on close, triggered organically every `2.6–4.8s` + on major head turns.

---

## 4. Skeletal Hierarchy, Flexi-Bind Skinning & Analytic 2-Bone IK

Eliminate stiff paper-doll cutouts by binding Bezier points across joint pairs and pinning contact limbs with analytic IK:

- **Articulated Hierarchy**:
  - Body: `hips -> spine -> chest -> neck -> head`
  - Arms: `shoulder -> upperArm -> lowerArm -> hand -> 5×3 finger chains` (3 bones per finger enable expressive hugs, lap-pillow rests, and gripping props)
  - Legs: `pelvis -> upperLeg -> lowerLeg -> foot -> toe`
  - **2D Vehicle/Prop Vector Rigs**: Use the exact same bone graph for motorcycles, carts, or trains (`chassis` + `wheelFront`/`wheelRear` continuous spin + radial spoke-blur gradient overlay at high RPM + spring-driven `shockFront`/`shockRear` compression).
- **Dual-Weight Flexi-Bind Skinning (Zero Joint Seams)**:
  Apply bone world matrices directly to Bezier anchor + tangent points using smooth weights (`w0 + w1 = 1`) around elbows, knees, and wrists:
  ```javascript
  export function skinPoint(localPt, influences, worldMats) {
    let wx = 0, wy = 0;
    for (const { boneId, weight } of influences) {
      const m = worldMats[boneId]; // [a, b, c, d, tx, ty]
      wx += weight * (m[0] * localPt.x + m[2] * localPt.y + m[4]);
      wy += weight * (m[1] * localPt.x + m[3] * localPt.y + m[5]);
    }
    return { x: wx, y: wy };
  }
  ```
- **Analytic 2-Bone 2D IK (`solveIK2D`)**:
  Lock hand-on-shoulder hugs, seated feet, or handlebar grips while the torso breathes:
  ```javascript
  export function solveIK2D(root, target, L1, L2, bendSign = 1) {
    const dx = target.x - root.x, dy = target.y - root.y;
    const dist = Math.max(1e-4, Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5));
    const baseAngle = Math.atan2(dy, dx);
    const cosA = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)));
    const cosB = Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2)));
    const theta1 = baseAngle + bendSign * Math.acos(cosA);
    const theta2 = -bendSign * (Math.PI - Math.acos(cosB)); // local elbow/knee bend
    return { theta1, theta2 };
  }
  ```

---

## 5. Fixed-Substep Bone Dynamics & Wind Dynamics (Secondary Motion)

Lagging hair bangs, side-locks, ribbons, tails, and vehicle suspension create the illusion of hand-crafted secondary motion. Run a deterministic 2nd-order angular spring-damper solver at fixed `subDt = 1 / 120` (2 substeps per 60fps frame) with a `0.5s` warm-up pre-roll before `t = 0` so offline `renderAt(t)` export stays 100% deterministic with zero frame-0 pop:

```javascript
export function stepSpringBone(state, parentAngAccel, t, subDt = 1 / 120) {
  const { stiffness, damping, inertia, restAngle, minAngle, maxAngle, windAmp, windFreq, phase } = state;
  const wind = windAmp * (
    Math.sin(t * windFreq + phase) + 0.45 * Math.sin(t * windFreq * 2.3 + phase * 1.7)
  );
  const accel = -stiffness * (state.angle - restAngle) - damping * state.vel
                - parentAngAccel * inertia + wind;
  state.vel += accel * subDt;
  state.angle = Math.max(minAngle, Math.min(maxAngle, state.angle + state.vel * subDt));
}
```

| Secondary Chain | Stiffness (`k`) | Damping (`c`) | Inertia | Angle Clamp | Feel |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Hair Bangs / Ahoge** | `140` | `14.0` | `0.35` | `±0.28 rad` | Crisp, snappy bounce without jitter |
| **Long Hair / Dragon Tail** | `65` | `8.5` | `0.55` | `±0.65 rad` | Silky lagging wave across 3–5 chained segments |
| **Ribbons / Sleeves / Collar** | `90` | `10.0` | `0.45` | `±0.45 rad` | Soft fabric follow-through |
| **Vehicle Shock Absorbers** | `220` | `18.0` | `0.60` | `±0.18 rad` | Tight mechanical rebound over road bumps |

---

## 6. 60 FPS on 1s Smooth Motion & Comedy Beat Cadence

- **Authored at 60 FPS, `Interval = 1`**: Evaluate every track smoothly at `t = frame / 60.0` using **Cubic Hermite / Catmull-Rom Smooth** interpolation. Never step character poses onto 2s/12fps unless intentionally cutting for a stylized smear gag.
- **Simultaneous Overlapping Action (Zero Robotic Synchrony)**:
  - Layer continuous micro-curves so no frame is ever dead static:
    1. **Eye Saccade**: Leads head turn by `2–3 frames` (`33–50ms`).
    2. **Head Turn & Pitch**: Leads chest/shoulder follow-through by `3–5 frames`.
    3. **Breathing Idle**: Continuous `0.26–0.34 Hz` sine on `chest.y` (`±2–4px`) + `shoulders.rot` (`±0.015 rad`).
    4. **Spring Secondary Trail**: Hair/tail/clothing naturally trails by `5–10 frames` via the spring solver.
- **Dramatic Contrast Beat Pattern (Viral Reels Pacing)**:
  - Build immersion with **long hypnotic continuous beats (`3.0–8.0s`)** of unbroken 1s glide + subtle camera push/drift.
  - Break tension with **instant comedy snap-cuts** (`Step` interpolation): deadpan freeze (`1.0–1.4s`) -> reality reveal cut -> camera punch-in (`1.00x -> 1.28x` in 4f) + 2-frame crimson flash (`rgba(204, 17, 34, 0.32)`) + procedural vector particle burst (cotton tufts / sparks / `💢` vein icon).

---

## 7. Zero-Install Single-HTML Browser Studio & Client-Side WebCodecs MP4 Export

Package the rig + timeline + lightweight editor UI inside **one self-contained `.html` file** (opened via local `python -m http.server` or static GitHub Pages — zero desktop software install):

- **Interactive Browser Studio Controls**: Timeline scrubber, Play/Pause (`60fps`), live Smart-Bone dial sliders, keyframe JSON import/export, and `window.renderAt(t)` contract (also compatible with `STUDIO` Playwright batch renders).
- **Tier 1 — 100% Client-Side Deterministic MP4 Export (Zero FFmpeg Install!)**:
  Use the browser's built-in **WebCodecs `VideoEncoder`** + lightweight **`mp4-muxer`** (~14 KB ESM) to step `renderAt(frame / 60)` offline frame-by-frame. Because rendering is offline, even an older laptop exports locked, silky **60fps H.264 High MP4** with zero dropped frames:

```javascript
import { Muxer, ArrayBufferTarget } from 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.4/+esm';

export async function exportMP4(canvas, renderAt, { fps = 60, durationSec = 10, bitrate = 10_000_000 } = {}) {
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: canvas.width, height: canvas.height },
    fastStart: 'in-memory',
  });
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => { throw err; },
  });
  encoder.configure({
    codec: 'avc1.640028', // H.264 High Level 4.0 (TikTok/IG/YT compatible)
    width: canvas.width,
    height: canvas.height,
    bitrate,
    framerate: fps,
  });

  const totalFrames = Math.round(durationSec * fps);
  // Deterministic 0.5s spring warm-up before frame 0
  for (let w = -30; w < 0; w++) renderAt(w / fps, true);

  for (let i = 0; i < totalFrames; i++) {
    renderAt(i / fps, false);
    const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1_000_000) / fps) });
    encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
    frame.close();
    if (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
  }
  await encoder.flush();
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
```
*(Add `AudioEncoder` with `codec: 'mp4a.40.2'`, `sampleRate: 48000`, `numberOfChannels: 2` + `muxer.addAudioChunk(...)` when muxing VO/BGM directly inside the browser.)*

- **Tier 2 Fallbacks**:
  - **Non-WebCodecs Browsers**: `canvas.captureStream(60)` + `MediaRecorder` (`video/mp4` or `video/webm;codecs=vp9`).
  - **CLI Batch / Loudness Mastering**: Pipe `window.renderAt(t)` via Playwright + FFmpeg (`scripts/media_prep.py tiktok`) and `SONIC` `-14 LUFS` mastering.

---

## 8. Self-Audit & Visual QA Gate

Before delivering any Web-2D Puppet rig or exported MP4:
1. **Visual Parity Check**: Render a 4×3 contact sheet (`media_prep.py dissect` or browser snapshot grid) and inspect via `read_file` — confirm warm sepia/hue-matched outlines (zero harsh `#000000`), crisp 2-tone cel shadows, zero paper-doll joint gaps at bent elbows/knees, and clean Z-order swaps across `headTurn = -1 -> 0 -> +1`.
2. **Smoothness & Physics Check**: Verify `60fps` output (`media_prep.py probe`), continuous 1s motion (`> 85%` moving transitions during glide beats), zero hair/tail spring explosions on Frame 0 (confirm `0.5s` warm-up ran), and zero per-frame `ctx.filter` blur bottlenecks.
3. **9:16 Safe Margins**: Keep faces, action focus, and captions inside `x: 72..960`, `y: 180..1520` on `1080×1920`.
