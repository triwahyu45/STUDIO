# Open-Source Video Editing & Motion Stack (15-Repo Matrix)

Distilled workflows and benchmarks from the 15 open-source GitHub repositories featured in `@aiagently`'s Claude Video Editor stack. Zero paid SaaS dependencies.

---

## 1. Verified 15-Repo Matrix

| # | Repository | Status / Local Coverage | Unique Craft / Value |
| :--- | :--- | :--- | :--- |
| 01 | `yt-dlp/yt-dlp` | **Installed locally** | Reference video & audio download for Stage 1 deconstruction |
| 02 | `openai/whisper` (`faster-whisper`) | **Installed locally** | Word-level timestamps (`analyze_footage.py`) for captions & cut snapping |
| 03 | `kajisho5/ffmpeg-skill` | **Installed locally** (`ffmpeg-skill`) | Deterministic FFmpeg cutting, probing, loudness, & export |
| 04 | `ychol-kr/claude-ffmpeg-skill` | 404 (not found on GitHub) | Covered by `ffmpeg-skill` |
| 05 | `kurbaitaev/ghost-editor` | **Active (★911, MIT, Mac-only)** | 19 talking-head reel styles; Windows covered by `talking-head-presets.md` (20 presets) |
| 06 | `agricidaniel/claude-shorts` | **Active (★510)** | 10-step longform-to-shortform clipper, 5-dim viral rubric, cursor tracking |
| 07 | `cloudai-x/threejs-skills` | **Active (★4.3k)** | Three.js `r186` + R3F `9.8` + `WebGPURenderer`/TSL anti-hallucination APIs |
| 08 | `impertio-studio/threejs-claude-skill-package` | 404 (not found on GitHub) | Covered by `ai-animation-styles` + `remotion` |
| 09 | `iart-ai/motion-skills` | **Active (★2.3k, MIT)** | 56 modular skills across 19 packs (Manim, WebGL, safe areas, true loops, screenshot self-verify) |
| 10 | `Barty-Bart/motion-graphics` | **Active (★1.5k)** | Single-job skills: `motion-broll`, `object-separation`, `explainer-engaging` (one-take) |
| 11 | `mattypark/Motion-graphics-skill` | **Active (★141)** | Local Canvas/SVG/Three.js/GSAP director + talking-head editor |
| 12 | `LPengYang/MotionClone` | **Active (★569, ICLR 2025)** | Training-free motion cloning via sparse temporal attention guidance |
| 13 | `Bujiazi/MotionClone` | Duplicate of #12 (`LPengYang/MotionClone`) | Same ICLR 2025 MotionClone paper |
| 14 | `heygen-com/hyperframes` | **Active (★92k, Apache-2.0)** | HTML/CSS/JS/GSAP deterministic MP4 renderer (no React required; CLI & Studio app; ~23 min/15s brief) |
| 15 | `zhuyansen/awesome-claude-video-skills` | **Active (★3k)** | 570 security-graded AI video repos & 16 end-to-end timed benchmarks (`agentskillshub.top`) |
| 16 | `Leonxlnx/earshot` | **Installed (MCP)** | Local audio/foley studio (922 designs, 252 film SFX bank, 20 MCP tools, MIT) |
| 17 | `Bodila51/opus-sound-layer` + `Openverse API` | **Reference / Zero-Key** | 1,139 CC0 recordings (`opus-sound-layer`) + 5.2M+ CC audio search (`api.openverse.org/v1/audio/`, no key) |
| 18 | `dmtrKovalenko/fframes` | **Active (★5.9k, MIT) + Local `fframes-video` skill** | Rust + SVG (`svgr!`) + Skia GPU (`Metal`/`Vulkan`) programmatic video engine (`~10x` faster than CPU, zero Chromium DOM), live GPU preview, `fframes::three_d`, & `inspect --pops`/`onion`/`strip` agent QA CLI |
| 19 | `shinyobjectz/raea` | **Active (★5.8k, FSL->Apache-2.0) + Local `raea` skill** | React/TS compositions rendered natively on GPU via Rust + Bevy (no browser; `10–20x` faster on complex scenes), 3D/Gaussian splats/playable games, local SFX, & `brief.ts` + `raea check` QA |

---

## 2. Longform-to-Shortform Viral Clipper (`agricidaniel/claude-shorts`)

When converting long podcasts, interviews, or screen-recordings into 9:16 Reels/Shorts/TikToks:
1. **Preflight & Transcribe**: Validate media + disk space, run GPU `faster-whisper` for word-level timestamps.
2. **Auto-Classify Content**: Detect `talking-head`, `screen recording`, or `podcast` framing.
3. **5-Dimension Viral Scoring Rubric** (score 8–12 candidate clips, present ranked table with rationale):
   - **Hook strength** (0–3s scroll-stopper)
   - **Coherence** (self-contained without prior context)
   - **Emotion** (curiosity, surprise, tension, conviction)
   - **Value density** (insights per second)
   - **Payoff** (clean, memorable closing punchline)
4. **Audio-Aware Boundary Snapping**: Never cut mid-word or mid-sentence. Snap clip start/end to exact word boundaries, sentence endings, and audio silences.
5. **Screen-Recording Cursor Tracking**: Detect mouse cursor via frame differencing and smoothly pan the 9:16 crop window to follow active UI interaction.

---

## 3. Single-Job Commercial Formats & Render Benchmarks (`Barty-Bart` & `awesome-claude-video-skills`)

- **`explainer-high-energy` (12–20s)**: Beat-locked kinetic typography and geometric shape transitions for fast product hype.
- **`explainer-default` (45–90s)**: Clean product UI rebuilt in HTML/React and animated up close while in use.
- **`explainer-engaging` (10–30s, One-Take Continuity)**: One continuous hero element (e.g. a drop, cursor, card, or orb) travels uninterrupted through the entire product workflow with zero hard cuts.
- **Measured Real SFX**: Pair visual beats with measured real-world sound effects (mechanical clicks, paper, subtle whoosh) — never cheap synthetic beeps.
- **Turnaround Benchmark Rule**: For fast 15s promos, prefer **Remotion / Canvas2D (~2–5 min)** over heavy HyperFrames (~23 min) or multi-pass illustrated kits (~22 min) unless HTML/GSAP multi-track composition is specifically required.

---

## 4. Training-Free Motion Transfer (`LPengYang/MotionClone`)

For generative diffusion video when cloning camera/subject motion from a reference clip:
- Use **MotionClone**'s sparse temporal attention guidance (ICLR 2025) to transfer motion trajectories directly from a reference video without fine-tuning or slow DDIM video inversion.

---

## 5. Agentic Multi-Pipeline Video Production (`OpenMontageInc/OpenMontage`)

- **Paste-A-Video Entry Point**: Accepts a reference video URL/file first, analyzes structure and pacing, then routes into one of 12 specialized agentic production pipelines (explainer, product demo, short-form, documentary, etc.).
- **Local Complement**: Use OpenMontage's pipeline separation pattern (Research -> Script -> Asset Gen -> Timeline Assembly -> Multi-Provider Render) alongside our local Remotion/FFmpeg/Three.js Director stack.

---

## 6. Rust + Skia GPU Programmatic Video (`dmtrKovalenko/fframes`)

> Runnable local companion skill (when installed): `skills/fframes-video/` (`SKILL.md` + `references/{api,design,3d,audio,captions}.md`). Use when building fast native Rust/SVG/Skia GPU videos without headless Chromium DOM overhead.

- **Scaffold & Backend**: `cargo install --locked cargo-fframes && cargo fframes new my-video --format landscape|portrait|square|uhd --fps 30 --yes`. Defaults to Skia GPU (`Metal`/`Vulkan`, ~10x faster than `--backend cpu`, enables real-time `preview`). Windows links prebuilt FFmpeg 9 shared build (`FFMPEG_DIR` + `LIBCLANG_PATH` via LLVM).
- **Zero-Allocation Inline Timelines**: Write `frame.animate(fframes::timeline!(...))` directly in `svgr!` attributes so the macro lifts & caches static easing runtimes once; leave spring end times open for natural settle (`SNAPPY 300/26`, `SOFT 150/18`, `BOUNCY 220/12`). Measure/wrap text via `frame.text_width` / `frame.text_break_lines` memoized in `OnceLock`; never animate `<rect>` from `width=0` (use hairline `0.5`).
- **Pixel-First Agent QA Loop (Preview Over Re-Render)**:
  1. `F timeline` -> verify scene/audio timing structure.
  2. `F inspect` (exit code 2 on missing glyphs, clipped text, zero-sized rects, bad transforms) and **`F inspect --pops`** (detects single-frame visual pops/jumps and prints exact `frame ... --crop ...` commands).
  3. `F strip <scene> -n 12` (contact sheet), `F frame 3s --crop x,y,w,h --ids` (zoomed detail + element ID outlines), and **`F onion "Scene@0..Scene@1s" -n 6`** (blended onion-skin trajectory check for easing/overshoot/stagger).
  4. `F preview <t>` -> real-time GPU preview with audio at the exact edited second; run full `F render` only for final export.
- **Anti-Slop Test**: Inspect a strip and ask *"Would this video still work for a different product with only the text changed?"* — if yes, redesign the visual concept and bespoke motion, not just the palette.

---

## 7. React/TS-on-Rust+Bevy Native GPU Engine (`shinyobjectz/raea`)

> Runnable local companion skill (when installed): `skills/raea/` (`SKILL.md` + `motion/`, `3d/`, `craft/`, `reference/` guides, 126 files). Use when authoring videos, 3D scenes, matchmove, or playable ads in **React/TypeScript** while rendering natively on local GPU without headless Chromium.

- **Architecture & Speed**: Each composition is a pure function of frame `N` written in React/TS and rendered directly on GPU via Rust + Bevy (can export MP4, render single inspection frames, or run live as a playable game/ad). Benchmark: `1,079` frames in `7.2s` vs `25s` Remotion / `34.5s` HyperFrames (`10–20x` faster on heavy footage/3D).
- **Project Discipline (`brief.ts` as Root)**: Organize inside workspace/project folders (`compositions/`, `assets/`, `out/`). Every composition, check, or component must be reachable from `brief.ts` (unreachable files fail `raea check`).
- **Headless Agent Loop**: `raea workspace --json` / `raea project --json` -> plan tasks in `brief.ts` (`raea goal tasks`) -> author TSX + `raea make` assets (`sounds`, `motion`, `splat`, `bake`, `component`) -> `raea render` (auto-runs `raea check` and writes `OUT.check.json` with exact `ERROR` fixes) -> inspect frames & deliver (`raea check --at done`).
- **Caveats**: Canary release (`0.1.0-rc1`) with frequent updates, Windows is the newest platform (verify with `raea doctor`), and license is FSL (converts to Apache-2.0 two years after each release).
