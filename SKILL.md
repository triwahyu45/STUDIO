---
name: studio
description: "PRIMARY local AI Video Studio: beat-synced kinetic typography/MVs (HTML/CSS/SVG + Playwright + FFmpeg subframe blur), talking-head auto-edit (silence cut, depth text, 60fps MP4), TikTok/Mobile OS UI reference forensics & A/B compare, and 60fps puppet rigs. NOT for scene_spec.json (samurai) or Blender PBR (atelier)."
license: MIT
compatibility: Python 3.10+, Node.js, Playwright, FFmpeg 6.1+
---

# AI Video Studio (Unified Director & Local Production Suite)

Complete, 100% free local code-driven video production suite (FFmpeg, `faster-whisper`, Remotion, Three.js r186+, Playwright/Canvas2D) — zero paid SaaS subscriptions or diffusion slop.
- **Sibling Boundaries**: **`DIRECTOR`** owns creative direction, treatments, 11-block blueprints, and 3-pass critic QA; **`ATELIER`** owns headless Blender PBR/Cycles rendering; **`SONIC`** owns TTS, `earshot` SFX, ducking, and `-14 LUFS` audio mastering.

---

## Routing Matrix (Pick Your Production Mode)

| Video Need | Primary Workflow & Reference | Key Output |
| :--- | :--- | :--- |
| **Product reveals, UI and type transitions** | [Motion handoffs](references/motion-handoffs.md) | Two-shot proof, anchor tracking, matte timing and final-frame checks |
| **Motion Physics, Easing & Living Camera Engine** | [`references/motion-physics-engine.md`](references/motion-physics-engine.md) *(vault kit: `skills_vault/motion-physics-bible`)* | 12 motion axioms, exact `outExpo`/`inCirc`/spring/bounce math & Ease-IN handoff law, 5-layer log-zoom camera rig + trauma² fBm shake, ITU-R BT.1359 VO sync, sub-frame blur, & 9-check automatic motion QA |
| **Agency Motion Craft (6 Looks & 2D->3D Morphs)** | [`references/motionsmith-agency-craft.md`](references/motionsmith-agency-craft.md) + [`references/dark-grid-ui-explainer.md`](references/dark-grid-ui-explainer.md) + [`references/editorial-data-reel.md`](references/editorial-data-reel.md) | 6 Look Bibles (`SAAS-LAUNCH`, `KINETIC-EDIT`, `VOX-EXPLAINER`, `TALKING-HEAD-PRO`, `DARK-GRID-UI`, `EDITORIAL-DATA-REEL`), 0-cut oversized UI camera, 2D-to-3D hardware morphs, Figma/halftone ripples, & Blender HD-2D `prompts.md` 3-cam loop |
| **Talking-Head / Creator Edit / Longform Clipper** | [`references/talking-head-presets.md`](references/talking-head-presets.md) + [`scripts/analyze_footage.py`](scripts/analyze_footage.py) *(vault kit: `skills_vault/video-editing`)* | 60fps/30fps MP4 with silence auto-cut, 5-dim viral clip scoring, cursor tracking, depth-text behind speaker (`DEPTH`, `LUMEN`), & 25 named effects |
| **2D / 2.5D Voiceover Explainer** | [`references/mograph-24-styles.md`](references/mograph-24-styles.md) + [`references/vertical-9-16-recipes.md`](references/vertical-9-16-recipes.md) *(vault kit: `skills_vault/edu-vo-motion`)* | Frame-synced 9:16/16:9 explainers (24+ presets) + fast CPU cartoon VO-to-MP4 (`Pillow`/`NumPy`), pause-snapped beat alignment, envelope lip-sync, & pentatonic SFX |
| **Procedural 3D Motion (Three.js r186+)** | [`references/motion3d-19-styles.md`](references/motion3d-19-styles.md) + **`KURA`** | Pick-first 3D assets via `kura` MCP, exploded hardware (`PRECISION`, `BONGKAR`), Zack D (`ZACK-EXPLAINER`), 8-bit (`PIXEL-8BIT`), `STUDIO-BENCH`, `SIM-GRID`, & R3F/WebGPU guardrails |
| **Reference Deconstruction & Directing** | [`references/video-director-pipeline.md`](references/video-director-pipeline.md) + [`references/rea-video-forensics.md`](references/rea-video-forensics.md) + [`scripts/media_prep.py`](scripts/media_prep.py) | `yt-dlp` + `media_prep.py` (`probe`, `dissect`, `ab-compare`, `tiktok` 60fps anti-burik), `rea-video` (`VIDEO.md` 4-layer forensics), `Loud word` beat tables, `#00FF00`/`#000000` free asset prompts, & Pre-Final Visual Self-QA |
| **Open-Source Video Tooling & Benchmarks** | [`references/open-source-video-stack.md`](references/open-source-video-stack.md) | 15-repo stack (`claude-shorts`, `threejs-skills`, `OpenMontage`, `MotionClone`, `Barty-Bart`, render speed benchmarks) |
| **Audio, TTS & `-14 LUFS` Mastering** | Delegate to **`SONIC`** + [`references/3d-kinematics-engine.md`](references/3d-kinematics-engine.md) + [`references/vertical-9-16-recipes.md`](references/vertical-9-16-recipes.md) | Multi-provider TTS, `earshot`/Openverse SFX, sidechain BGM ducking, `-14 LUFS`, & 9:16 web kinematics |
| **Remotion, 3D PMV, Product Promos & Story Shorts** | [`references/remotion-and-story-shorts.md`](references/remotion-and-story-shorts.md) *(active: `remotion-best-practices`; vault: `skills_vault/video-shotcraft`, `skills_vault/birthday-pmv-creator`)* | React/Three.js Remotion compositions (`1080x1920` / `--scale 1.3333`), Ink Press product promos + SFX alignment (`video-shotcraft`), continuous-world 3D PMV (`evalCamChain` + `<AECamera3D>`), Chromium `preserve-3d`/BSP guardrails, & 45–70s story shorts |
| **Code-Driven Web & Native GPU Video (`Motlab` / `HyperFrames` / `FFrames` / `raea` / `Bang Motion` / `OpenMotion`)** | [`references/motlab-canvas-engine.md`](references/motlab-canvas-engine.md) + [`references/open-source-video-stack.md`](references/open-source-video-stack.md) *(vault kits: `skills_vault/bang-motion`, `skills_vault/fframes-video`, `skills_vault/raea`, `skills_vault/openmotion`, `skills_vault/hyperframes`)* | Deterministic Canvas2D + Playwright, HyperFrames/Bang Motion HTML+GSAP cinematic promos/explainers (+ AE bridge), **FFrames** (Rust `svgr!` + Skia GPU), **raea** (Rust + Bevy GPU, 0-browser), & **OpenMotion** cloud video/game MCP |
| **AE-Grade Kinetic MV / PMV & 3D Camera Rig** | [`references/ae-kinetic-mv-rig.md`](references/ae-kinetic-mv-rig.md) *(vault kit: `skills_vault/vscode-kinetic-typography`)* | Overlapping additive `evalCamChain` (65%–84% overlap, 6 `EZ` curves), zero-clip `.bleed-bg`, 1080×1920 @ 120fps Curved OLED VS Code typography MVs, AE-to-Web 1:1 `AfterFX.com` teardown, `8×` Gaussian-tent `tmix`, & homography/anaglyph QA |
| **Pure-Web Mobile OS MV Replication Kit** | [`references/mobile-os-replication-kit.md`](references/mobile-os-replication-kit.md) + [`scripts/fetch_web_mv_assets.py`](scripts/fetch_web_mv_assets.py) | 100% pure-web asset fetching (iTunes/Spotify/map tiles/512px icons/Google Fonts + SHA-256 `manifest.json`, zero ref-frame crops), iOS/Android/OriginOS HTML/CSS/SVG patterns, `f0` hold lock (`ff <= 0.85`), 6-worker NVENC `6x` RSMB, & `--ab` visual parity loop |
| **Archival Scrapbook / Desk PMV Loops** | [`references/scrapbook-pmv-loop-production.md`](references/scrapbook-pmv-loop-production.md) | 2D painter's-order parallax (`0.96/1.00/1.03`), zero-shimmer quote stability, `Image.open` AR locks, occupancy-map line-art/watermark QA, `HDEMUCS` + `MMS_FA` backup-vocal sync, and IG Reels safe-zone loop mastering |
| **Procedural Python ASCII / Glyph Cinema** | [`references/ascii-glyph-cinema.md`](references/ascii-glyph-cinema.md) | Pure-CPU `NumPy`+`Pillow` split-screen Code-as-Cinema (`29,340` supersampled `6x8` glyphs + live-scrolling source IDE), woven stipple blocks, `np.cumsum` dual-radius bloom, & dithered rim lighting |
| **AE, Premiere & Composer -> Web Motion DNA** | [`references/ae-pr-to-web-translation.md`](references/ae-pr-to-web-translation.md) | Empirical pacing (`1,513` cuts), AE/PR effect-to-web cookbook, AE Keyframe/Graph Editor engine (`Influence %`/Hold/Spatial Bezier), 8 AE expressions, 11-family transitions, & 16-bucket SFX |
| **Zelva "2D World, 3D Camera" Pinned Animation** | [`references/zelva-2d-world-3d-camera.md`](references/zelva-2d-world-3d-camera.md) | Character turnaround sheets, timestamped keyframe "pins" (`0.5s` action density), 1-camera-move-1-clip causality, non-blended piecewise pin retiming, & sharpness/motion/timing numeric QA |
| **Full-Web Zero-Install 2D/2.5D Vector Puppet Rig** | [`references/web-2d-puppet-rig.md`](references/web-2d-puppet-rig.md) | Single-HTML 60fps "Web-Moho" Bezier puppet: Smart-Bone 2.5D morphs, Z-order swaps, Flexi-Bind + 2-Bone IK, fixed-substep spring/wind physics, warm sepia 2-tone cel look, & client-side WebCodecs `mp4-muxer` export |
| **Multi-Style Code-Driven Explainer Engines** | [`references/vertical-9-16-recipes.md`](references/vertical-9-16-recipes.md) (§9) | Unified style-contract (`background/title/label/arrow/box/counter/emphasis/transition/finish`), `OfflineAudioContext` procedural SFX/beds, native 9:16 phone-legible floors, storyboard-stills precheck, & whole-cel causal motion gates |
| **Vocaloid / Hand-Drawn (`手書き`) Anime Lyric MVs** | [`references/vocaloid-lyric-mv-patterns.md`](references/vocaloid-lyric-mv-patterns.md) *(vault kit: `skills_vault/vocaloid-style-mv`)* | 4-layer deterministic Canvas2D/WebGL2 + JIZURA lyric engine (`S.fg` text-behind-singer), 12fps koma cadence, dual-key night/day OKLab LUT & bloom tuning, deny-list curation, ITU-R BT.1702 flash safety, & native 9:16 re-layout |
| **Acoustic Wave-Front Sound Animation** | [`references/acoustic-wavefront-animation.md`](references/acoustic-wavefront-animation.md) + [`scripts/wavefront_math.py`](scripts/wavefront_math.py) | Origin-anchored radial reveal ("spread from the bell"), glowing crest + echo ring, staggered prop impulses, anticipation wind-up + 3-frame hit-stop freeze, GLSL snippet, & JSON cue exporter |
| **Paradox Live Kinetic PV System** | [`references/paradox-kinetic-video.md`](references/paradox-kinetic-video.md) | Empirically measured 29.97fps scramble decoder (`934ms`), `65°` slash wipe (`634ms`), RGB scanline tear (`234ms`), quote blur slam (`267ms`), & 4 mood presets |

---

## Non-Negotiable Production Rules

1. **Pre-Final Visual Self-QA Gate**: Render a fast test pass/contact sheet first and inspect for text overlap, label collision, hard bottom edges on screen-blended fire/effects, cropped push-in text, and `#00FF00` halos before final render.
2. **Audio & Loudness**: Prefer **SFX-ONLY (no music)** for SaaS Launch & Vox Editorial cuts, or duck BGM under narration; verify `-14 LUFS` & H.264/AAC via `ffprobe`.
3. **Safe Margins (9:16)**: Keep captions inside `top >= 14%`, `bottom <= 78%`, `right >= 120px` on `1080x1920`.
4. **`KURA` Pick-First 3D Asset Loop**: Always query `kura` MCP (`search_assets`) first -> pick local or `fetch_cc0_asset` -> build procedural `.js` only when missing and persist via `save_asset` -> on user revision, call `revise_asset` so upgrades persist for all future videos.
5. **Color Matrix & Social Playback Parity**: Convert Playwright/CDP MJPEG frames with `scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv` (never stamp `-colorspace bt709` onto unconverted BT.601 pixels). For looping social exports, add player-safe audio micro-fades (`150–250ms` out / `80–150ms` in) and choose native `30fps` (`8×` `180°` blur, `6–8 Mbps`) or lean `60fps` (`<=7–8 Mbps`, `6×` blur) to stay smooth across 30fps fallbacks.
   - **No manual head/tail freeze frames on social loops:** Reels/TikTok/Shorts already insert a micro-pause on replay. Keep visuals continuously moving from frame `0` through the final frame — do NOT pad static head/tail holds that double the perceived freeze.
   - **1-frame preflight before full renders:** Always render frame `0` first and abort immediately on any console error or HTTP `404` (prevents discovering a missing stylesheet after rendering 1,400+ frames).
   - For Instagram Reels on the user's account, prefer constant 30 fps unless requested otherwise. For fast kinetic edits that judder, test eight real subframes per frame with a wider exposure. Sample the animation at i + 0.84*(k+0.5)/8 in 30 fps frame units for k=0..7. Feed the samples at 240 fps through `tmix=frames=8:weights='1 2 4 6 6 4 2 1',select='eq(mod(n,8),7)',setpts=N/(30*TB)` and export at 30 fps. Keep text sharp by checking fast pans at phone size and shortening exposure if needed.
   - Verify sorted MP4 video timestamps against i/30 within one stream timebase tick with ffprobe. Compare optical flow at matched times (every second frame of a 60 fps reference). Inspect lyric handoffs in the encoded file and fade outgoing text before the next layer covers it. Local QA does not test Instagram transcoding.
6. **Copy-Mod Starter Rule & Real-Run Windows Gotchas**:
   - **Golden Starter First:** Reuse an existing working project template/kit before building boilerplate from scratch.
   - **Stills Contact-Sheet Gate:** Before a full render, capture 1 frame from the middle of every shot (plus right after key word-synced reveals) into a contact sheet and verify nothing clips faces/labels/captions, camera is not inside geometry, and exposure is balanced.
   - **Resumable Batch Renders:** Save frame chunks/state to disk so interrupted sessions resume from the last completed frame (and keep revised exports under `-v2.mp4` without overwriting the approved take).
   - **Never Do (Seen in Real Runs):** Never run `npm audit fix --force` on Remotion/Three templates; if headless Chromium stalls or throws `spawn EFTYPE`, re-extract `chrome-headless-shell-win64.zip` cleanly rather than retrying blind. Always abort if frame `0` hits any console error or HTTP `404`.
---

## Mandatory Self-Audit & Revise-Before-Delivery Gate

Before delivering any video:
1. Run `python -B scripts/media_prep.py probe <out.mp4> --loudness` first (**numbers-before-eyes** — verifies resolution, fps, H.264/AAC, `fast_start_ok`, `< 72 MB`, and `-14 LUFS` in 1 call before loading images).
2. Render a fast test pass / contact sheet (`media_prep.py dissect` or `ab-compare`) and inspect via `read_file` for text overlap, cropped push-ins, hard effect edges, or `#00FF00` halos; fix defects and re-verify before final delivery.

Optional support: [Trakteer](https://trakteer.id/triwahyu45) or [Saweria](https://saweria.co/triwahyu45).

## Mode Picker, Checkpoints & Preferences

- **Pick variant first (when unspecified):** Offer one compact numbered choice (e.g. visual style (`Kinetic MV / Dark Grid UI / Paradox PV / Explainer / Talking-Head`) and ratio (`9:16 / 16:9`)) with a recommended default; skip asking if the user already specified it.
- **Stage checkpoints:** Pause briefly for an `"oke"` before expensive/irreversible steps (full render, CAD export, firmware flash, deploy, or publish) unless the user asked for full autopilot.
- **Save user taste:** After completing a run, note confirmed non-secret preferences/defaults (e.g. chosen style, language, chassis, voice) in `.agents/WORKSPACE_STATE.md` or local notes so future runs stay consistent.
- **End-of-task tag:** Close non-trivial tasks with one short tag: `Skill: STUDIO` (or `Skill: STUDIO (Updated)` if improved); explain details only when asked.

## Auto-Git (Mandatory for Code Projects)
- Auto `git init` + binary-safe `.gitignore` (`*.mp4`, `*.mov`, `*.mkv`, `*.wav`, `*.mp3`, `proxies/`, `frames/`, `node_modules/`, `.env*`) if missing, and create structured `git commit` (`feat:`/`fix:`/`chore:`) after every verified previewer/script/state iteration.

## Updates & Feedback (Optional)

- **Weekly update check (read-only):** At most every 7 days, if `~/.config/arsenal/check_updates.py` exists, run `python -B ~/.config/arsenal/check_updates.py --quiet` (zero telemetry, never auto-overwrites; disable with `--disable`).
- **Private feedback (opt-in):** Missing/outdated `~/.config/arsenal/feedback.json` means **off**; never interrupt work or send raw prompts, transcripts, files, IDs, or telemetry. Only when the user explicitly reports a skill issue/improvement while opted in, run `python -B ~/.config/arsenal/report_feedback.py --skill STUDIO --kind correction|bug|feature|learning --title "..." --summary "..." [--fix "..."] --submit` (owner-only private inbox or local outbox; never public fallback; revoke with `--consent off`).

## Vlog Motion Presets
Use `references/vlog-motion-recipes.md` and `presets/vlog_motion_presets.json` for renderable code recipes.

## HTML-First Project Preview (Zero-Server, Template-First, Single Overwrite Render)
Use `references/html-project-preview-workflow.md`: **copy `templates/previewer/`** (`index.html`, `overlay_render.html`, `state-schema.json`) into every new video project (NEVER regenerate the NLE previewer from scratch!). Ship **1 double-click standalone `Preview_Project.html` (`file:///`, embedded `#embedded-project-state` JSON + relative media/proxies + `localStorage` draft — zero server required)** synced with git-tracked `project-state.json`. Render **one single overwrite output (`output/render_final.mp4`)** after approval (never pile up `v1/v2/v3` multi-GB MP4 drafts).
