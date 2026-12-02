# Zelva-Style "2D World, 3D Camera" Keyframe-Pinned Animation Pipeline

Distilled production workflow for viral storybook/comic **2D characters inside aggressive 3D camera moves** (fly-arounds, eye push-ins, overhead top-downs, continuous doorway pull-backs) — adapted for local-first (`NOVA`/ComfyUI Wan 2.1, Gemini Omni 1.2 Flash) or user-supplied video APIs, with code-driven pin retiming and quantitative QA.

---

## 1. The Core Visual Law ("It's the Camera, Not Just the Drawings")
- **Why AI Copies Look Like Slop**: Good 2D illustrations with a **dead/static camera** immediately scream amateur AI.
- **Zelva Camera Cadence**: Change camera angle/framing roughly every **`~2.0 s`** — mix **push-in to eyes**, **overhead top-down**, **over-the-shoulder**, and **continuous 1-shot camera glides** linking multiple beats without hard cuts.
- **Why Pure Text-to-Video & Pure 3D Puppet Code Fail**:
  - Raw text-to-video drifts faces and wanders randomly.
  - Pure 3D code-built puppets look stiff/skeletal and take tens of minutes per frame.
  - **Winning Architecture**: **Character Sheets + Timestamped Keyframe "Pins" + Multi-Pin Video Interpolation + Code Retiming**.

---

## 2. 5-Step Production Pipeline

1. **Character Turnaround Sheets (Identity Lock)**
   - Generate 1 clean turnaround sheet per main character (**front, side, 3/4, back** on solid white background) so faces/outfits stay locked during 360° camera orbits.
2. **Keyframe "Pins" (Exact Visual Targets)**
   - Author clean keyframe stills (*pins*) defining exact composition at exact timestamps (no captions/overlays baked in).
   - **Action Density Rule**: Use 1 pin per camera beat in dialogue/establishing shots, and **1 pin every `0.5 s`** in fast action/expression scenes so characters never look slow or floaty.
3. **One Camera Move = One Clip (Multi-Pin Interpolation + Cause-Effect Prompting)**
   - Group every continuous camera move into a **single clip** fed with its ordered pins (`2–9` stills) + character sheets (via local **Wan 2.1 First-Last/Multi-Frame** on `NOVA`, **Gemini Omni 1.2 Flash**, or a multi-keyframe video API).
   - **Cause-and-Effect Prompting**: Explicitly state temporal causality (*"muzzle flash FIRST, THEN target breaks"*) and pin the exact peak-action frame so events never fire out of order.
   - **Lip-Sync**: Pass the dialogue audio clip as an audio reference when the model supports audio-conditioned generation.
4. **Code-Driven Pin Retiming (NO Frame Blending!)**
   - Generative clips rarely land on exact pin timestamps. Locate each pin inside the generated clip via frame similarity (SSIM/L1) and **piecewise-retime** each segment (`setpts`) so every pin hits its exact musical/editorial second.
   - **Hard Rule — NEVER Blend Frames**: Never use optical-flow or `minterpolate` frame blending to stretch/squeeze timing — blending smears crisp 2D ink lines and drops perceived motion energy by `~25%`. Always use **real discrete frames** (nearest drop/dup).
5. **Voiceover & Word-Synced Captions (`SONIC` + `STUDIO`)**
   - Layer VO (`SONIC` `-14 LUFS`) and `faster-whisper` word-by-word yellow captions cleanly in post.

---

## 3. Quantitative QA Gate ("You Can't Fix an Opinion, You Can Fix a Number")
Never ask *"does it look good?"* — measure all 3 numbers via Python/OpenCV before accepting a clip:
1. **Sharpness**: Laplacian variance per frame (flags smeared/blended frames immediately).
2. **Motion Magnitude**: Mean optical-flow delta per shot vs target cadence (flags dead/floaty shots `< 75%` of target energy).
3. **Pin Timing Error**: `|actual_pin_sec - target_pin_sec|` in milliseconds (must be `<= 1` frame after piecewise retiming).
