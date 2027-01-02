---
name: studio
description: "PRIMARY local code-driven Video Studio: beat-synced kinetic MVs (HTML/CSS/SVG + Playwright + FFmpeg), talking-head auto-edit, Mobile OS UI forensics, and 2D puppet rigs. Use when building/rendering code-driven videos, kinetic MVs, talking-head edits, or 2D web puppets. NOT for treatments/storyboards (director), scene_spec.json (samurai), AI clip gen (lens), or Blender PBR (atelier)."
license: MIT
compatibility: Python 3.10+, Node.js, Playwright, FFmpeg 6.1+
---

# AI Video Studio (Unified Director & Local Production Suite)

Complete, 100% free local code-driven video production suite (FFmpeg, `faster-whisper`, Remotion, Three.js r186+, Playwright/Canvas2D) — zero paid SaaS subscriptions or diffusion slop. **Code-First Zero-Limit Rule:** Always generate graphics, posters, previews, and visuals via local code (HTML/CSS/SVG + Playwright, Canvas2D, Three.js, or Blender `bpy`) so renders are infinite and never hit AI image 429 limits.
- **Sibling Boundaries**: **`DIRECTOR`** owns treatments, 11-block storyboards, and 3-pass critic QA; **`SAMURAI`** owns deterministic Katana `scene_spec.json` rendering; **`LENS`** owns generative AI video (Flow/Veo/Omni/Seedance) & real-to-anime POV micro-FX; **`ATELIER`** owns headless Blender PBR; **`SONIC`** owns TTS, SFX, ducking, and `-14 LUFS` mastering.
- **Golden Starter**: [`templates/kinetic_9x16_starter.html`](templates/kinetic_9x16_starter.html) (or low-token preset engine [`scripts/apply_preset.py`](scripts/apply_preset.py) + [`assets/presets/catalog.json`](assets/presets/catalog.json): `kinetic@1` with validated `title` & `accent` knobs and `--preview`), or [`templates/previewer/`](templates/previewer/) (`index.html`, `overlay_render.html`, `previewer.css`, `previewer.js`, `state-schema.json`, `README.md`) for standalone project previews ([`references/html-project-preview-workflow.md`](references/html-project-preview-workflow.md)).

## Routing Matrix (4 Production Tracks)

### Track 1 — Motion, Kinetic MV & PMV
| Video Need | Primary Workflow & Reference | Key Output |
| :--- | :--- | :--- |
| **Product reveals, UI & type transitions** | [Motion handoffs](references/motion-handoffs.md) | Two-shot proof, anchor tracking, matte timing, final-frame checks |
| **Motion physics, easing & camera rig** | [`references/motion-physics-engine.md`](references/motion-physics-engine.md) *(vault: `motion-physics-bible`)* | 12 axioms, `outExpo`/`inCirc`/spring math, 5-layer log-zoom, 9-check QA |
| **AE/PR -> Web motion DNA** | [`references/ae-pr-to-web-translation.md`](references/ae-pr-to-web-translation.md) | Empirical pacing, AE expressions, 11-family transitions, 16 SFX buckets |
| **AE-grade kinetic MV / PMV rig** | [`references/ae-kinetic-mv-rig.md`](references/ae-kinetic-mv-rig.md) *(vault: `vscode-kinetic-typography`)* | Additive `evalCamChain`, `.bleed-bg`, 120fps OLED type MV, `8×` `tmix` |
| **Mobile OS MV replication kit** | [`references/mobile-os-replication-kit.md`](references/mobile-os-replication-kit.md) + [`scripts/fetch_web_mv_assets.py`](scripts/fetch_web_mv_assets.py) | Pure-web asset manifest, iOS/Android/OriginOS UI, `f0` lock, `--ab` parity |
| **Vocaloid / hand-drawn lyric MVs** | [`references/vocaloid-lyric-mv-patterns.md`](references/vocaloid-lyric-mv-patterns.md) *(vault: `vocaloid-style-mv`)* | 4-layer JIZURA lyric engine, 12fps koma, OKLab LUT, BT.1702 flash guard |
| **Archival scrapbook / desk PMV loops** | [`references/scrapbook-pmv-loop-production.md`](references/scrapbook-pmv-loop-production.md) | Painter's-order parallax, zero-shimmer quotes, `HDEMUCS` sync, Reels loop |
| **Acoustic wave-front sound animation** | [`references/acoustic-wavefront-animation.md`](references/acoustic-wavefront-animation.md) + [`scripts/wavefront_math.py`](scripts/wavefront_math.py) | Radial crest/echo ring, staggered impulses, 3-frame hit-stop, GLSL cue |
| **Paradox Live kinetic PV system** | [`references/paradox-kinetic-video.md`](references/paradox-kinetic-video.md) | Scramble decoder, `65°` slash wipe, RGB scanline tear, 4 mood presets |
| **Robotics / hardware reveal VFX kit** | [`references/robotics-reveal-vfx-kit.md`](references/robotics-reveal-vfx-kit.md) + **`ATELIER`** | 10 CAD-reveal FX: 3D->SVG HUD/Bezier web, halftone/Bayer strobes, 64px mosaic wipe, invert flash, LED type |

### Track 2 — Explainers, Talking-Head & Stories
| Video Need | Primary Workflow & Reference | Key Output |
| :--- | :--- | :--- |
| **Agency craft & 2D->3D morphs** | [`references/motionsmith-agency-craft.md`](references/motionsmith-agency-craft.md) + [`references/dark-grid-ui-explainer.md`](references/dark-grid-ui-explainer.md) + [`references/editorial-data-reel.md`](references/editorial-data-reel.md) | 6 Look Bibles (`SAAS-LAUNCH`, `DARK-GRID-UI`, `EDITORIAL-DATA-REEL`, etc.) |
| **Talking-head / longform clipper** | [`references/talking-head-presets.md`](references/talking-head-presets.md) + [`scripts/analyze_footage.py`](scripts/analyze_footage.py) *(vault: `video-editing`)* | 60/30fps MP4, silence cut, viral scoring, depth-text, 25 named effects |
| **2D/2.5D voiceover & multi-style explainer** | [`references/mograph-24-styles.md`](references/mograph-24-styles.md) + [`references/vertical-9-16-recipes.md`](references/vertical-9-16-recipes.md) *(vault: `edu-vo-motion`)* | 24+ frame-synced presets, unified style contract (§9), phone-legible 9:16 |
| **Remotion, 3D PMV & story shorts** | [`references/remotion-and-story-shorts.md`](references/remotion-and-story-shorts.md) + [`references/animated-shorts-rendering-qa.md`](references/animated-shorts-rendering-qa.md) | React/Three.js Remotion, Ink Press, DPI/single-pass-audio/caption-drift fixes, incremental cache, IK/wrist QA & laptop benchmarks |
| **Vlog motion presets & audio handoff** | [`references/vlog-motion-recipes.md`](references/vlog-motion-recipes.md) + [`presets/vlog_motion_presets.json`](presets/vlog_motion_presets.json) + [`references/3d-kinematics-engine.md`](references/3d-kinematics-engine.md) | Renderable vlog recipes, 9:16 kinematics; audio/TTS delegated to **`SONIC`** |

### Track 3 — 3D, Web & Procedural Engines
| Video Need | Primary Workflow & Reference | Key Output |
| :--- | :--- | :--- |
| **Procedural 3D motion (Three.js r186+)** | [`references/motion3d-19-styles.md`](references/motion3d-19-styles.md) + **`KURA`** | Pick-first `kura` MCP assets, exploded hardware, `ZACK-EXPLAINER`, `SIM-GRID` |
| **CAD / 3D devlog reels (<59s)** | [`references/cad-3d-devlog-pipeline.md`](references/cad-3d-devlog-pipeline.md) + [`templates/cad_3d_devlog/`](templates/cad_3d_devlog/) | Dynamic 3D-to-SVG callouts, gap-trimmed VO, low-lag resumable WebGL render |
| **Code-driven web & native GPU video** | [`references/motlab-canvas-engine.md`](references/motlab-canvas-engine.md) + [`references/open-source-video-stack.md`](references/open-source-video-stack.md) *(vault: `bang-motion`, `fframes-video`, `raea`, `openmotion`, `hyperframes`)* | Canvas2D/Playwright, HyperFrames/Bang Motion, Rust FFrames/raea, OpenMotion |
| **Zelva 2D-world / 3D-camera pins** | [`references/zelva-2d-world-3d-camera.md`](references/zelva-2d-world-3d-camera.md) | Turnaround sheets, `0.5s` pins, 1-move-1-clip causality, numeric QA |
| **Full-web 2D/2.5D vector puppet rig** | [`references/web-2d-puppet-rig.md`](references/web-2d-puppet-rig.md) | Single-HTML 60fps Bezier puppet, Smart-Bone morphs, 2-bone IK, WebCodecs |
| **Procedural Python ASCII / glyph cinema** | [`references/ascii-glyph-cinema.md`](references/ascii-glyph-cinema.md) | Pure-CPU `NumPy`+`Pillow` split-screen IDE glyphs, stipple, dual-radius bloom |
| **Procedural Python pixel-art & Bayer dither** | [`references/python-pixel-art-creative-coding.md`](references/python-pixel-art-creative-coding.md) + [`templates/pixel_dither_loop_starter.py`](templates/pixel_dither_loop_starter.py) | Low-res `NEAREST` upscale, 4×4 Bayer dithering, spiral galaxy, mirror water, live code strip |

### Track 4 — Forensics, Previewers & Tooling
| Video Need | Primary Workflow & Reference | Key Output |
| :--- | :--- | :--- |
| **Reference deconstruction & directing** | [`references/video-director-pipeline.md`](references/video-director-pipeline.md) + [`references/rea-video-forensics.md`](references/rea-video-forensics.md) + [`scripts/media_prep.py`](scripts/media_prep.py) | `yt-dlp`, `probe`/`dissect`/`ab-compare`/`tiktok`, `VIDEO.md` 4-layer forensics |
| **Open-source video stack & benchmarks** | [`references/open-source-video-stack.md`](references/open-source-video-stack.md) | 15-repo OSS stack (`claude-shorts`, `OpenMontage`, `MotionClone`, benchmarks) |
| **HTML-first project previewer** | [`references/html-project-preview-workflow.md`](references/html-project-preview-workflow.md) + [`templates/previewer/`](templates/previewer/) | Zero-server `Preview_Project.html`, single overwrite `output/render_final.mp4` |
| **Beatgrid, Look Gate & 16-bit Lab** | [`references/beatgrid-lookgate-finish-lab.md`](references/beatgrid-lookgate-finish-lab.md) | STFT `beatgrid`, `motion.json` SFX, FFmpeg `look_gate` QA, 16-bit non-destructive post |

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
   - **Resumable Batch Renders:** Save frame chunks/state to disk so interrupted sessions resume from the last completed frame (and keep revised exports under `-v2.mp4` without overwriting the approved take — unless the project explicitly uses single-overwrite `output/render_final.mp4`).
   - **Low-Lag Desktop Render Defaults:** Cap background Playwright/WebGL renders at `<=2` workers, launch child processes with `BELOW_NORMAL_PRIORITY_CLASS` on Windows, cap FFmpeg with `-threads 4`, and check `--resume` **before** `--full` in CLI parsing so passing both flags never wipes cached frames (see [`templates/cad_3d_devlog/render_webgl_resumable.py`](templates/cad_3d_devlog/render_webgl_resumable.py)).
   - **Dynamic 3D-to-SVG Callouts, Real Mating Pairs & Seamless Loops:** Never hardcode pixel coordinates for rotated/asymmetric 3D parts; project world `Box3` centers with `projToSafe` + X-clamping + dark halo stroke (`paint-order: stroke`, see [`proj_callout_snippet.js`](templates/cad_3d_devlog/proj_callout_snippet.js)), and trim VO silence gaps (`trim_vo_gaps.py`) instead of `atempo` to stay `<= 59.0s`. Always include mating bracket/cap/hardware together in fastener proof shots (never fake explode gaps). For Reels/Shorts devlogs, default to a **seamless loop** (final `1.5–2.5s` camera/mood/audio/VO bridging back to frame `0`) verified via a `6s` `tail 3s + head 3s` seam check clip before uploading.
   - **Macro Close-Up Proof & 1-to-1 Audio-Visual Fact Audit:** Never show a CAD/UI revision purely as a distant spinning turntable — zoom tightly onto the exact changed feature (or use a solid B-Rep cutaway for internal walls/webs) with pinned labels. Every concrete VO claim ("floating debris", "plain bolt without nut", "90° rotated", "red FEA hotspot") MUST display the exact matching real part/evidence at that timestamp (never substitute a different part or hide a raw FEA peak behind a percentile without disclosing both); re-record VO + re-align `faster-whisper` word timestamps whenever narration falls behind the latest revision.
   - **Never Do (Seen in Real Runs):** Never run `npm audit fix --force` on Remotion/Three templates; if headless Chromium stalls or throws `spawn EFTYPE`, re-extract `chrome-headless-shell-win64.zip` cleanly rather than retrying blind. Always abort if frame `0` hits any console error or HTTP `404`.
---

## Quick Workflow

1. Copy `templates/kinetic_9x16_starter.html` (or `templates/previewer/`) and run a frame-0 preflight checking zero console/404 errors.
2. Capture a mid-shot stills contact sheet and verify safe margins (`top >= 14%`, `bottom <= 78%`, `right >= 120px` on 9:16).
3. Render resumable frames with BT.601→BT.709 color conversion (`30 fps` CFR for Reels, `-14 LUFS` mux).
4. Run `python -B scripts/media_prep.py probe <out.mp4> --loudness` and inspect the final MP4 contact sheet.

## Example Prompt → Output

- *Prompt:* "Build a beat-synced 9:16 kinetic lyric preview from this audio and render a verified MP4."
- *Output:* Copied `kinetic_9x16_starter.html`, inspected contact sheet PNG, `media_prep.py probe --loudness` passing, and final H.264/AAC MP4.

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

## Auto-Fix First

- **Auto-fix first:** When hitting solvable local blockers (GPU/WebGPU/headless fallback flags like `--use-angle=swiftshader`, Windows DPI `device_scale_factor=1`, `EPERM` lock retry, stale sync/lock drift, missing venv path), diagnose, fix, and verify automatically before reporting — never stop to ask back. (Still never bypass auth/anti-bot/security checks or run destructive/paid actions without consent.)

## Updates & Feedback (Optional)

- **Weekly update check (read-only):** At most every 7 days, run `python -B scripts/check_updates.py --quiet` (or `~/.config/arsenal/check_updates.py --quiet` when hub-installed; zero telemetry, never auto-overwrites; disable with `--disable`).
- **Private feedback (opt-in):** Missing/outdated `~/.config/arsenal/feedback.json` means **off**; never interrupt work or send raw prompts, transcripts, files, IDs, or telemetry. Only when the user explicitly reports a skill issue/improvement while opted in, run `python -B scripts/report_feedback.py --skill STUDIO --kind correction|bug|feature|learning --title "..." --summary "..." [--fix "..."] --submit` (works standalone or via `~/.config/arsenal/report_feedback.py`; sends redacted summary to owner-only private inbox or local outbox; revoke with `--consent off`).