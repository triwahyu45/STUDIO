# 9:16 Vertical Video (1080x1920) Animation Recipes

Guidelines for building high-engagement vertical short films and explainer reels.

---

## 1. Canvas Dimensions & Coordinate Layout
- Canvas Width: `1080px`, Canvas Height: `1920px`.
- Aspect Ratio: `9:16`.
- Safe Zone:
  - Header: `y = 80` to `y = 350`.
  - Main Stage: `y = 380` to `y = 1450`.
  - Captions & Footer: `y = 1480` to `y = 1820`.

---

## 2. Dynamic Animation Techniques

### A. Camera Shake on Impact (e.g. Robot Kicks Ball)
```javascript
let shakeX = 0, shakeY = 0;
if (currentTime > impactTime && currentTime < impactTime + 0.3) {
  const intensity = (1 - (currentTime - impactTime) / 0.3) * 15;
  shakeX = (Math.random() - 0.5) * intensity;
  shakeY = (Math.random() - 0.5) * intensity;
}
ctx.save();
ctx.translate(shakeX, shakeY);
// draw scene
ctx.restore();
```

### B. Speed Lines (Action Rush)
```javascript
function drawSpeedLines(ctx, cx, cy, radius, numLines) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
  ctx.lineWidth = 2;
  for (let i = 0; i < numLines; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r1 = radius + Math.random() * 50;
    const r2 = r1 + 80 + Math.random() * 100;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
    ctx.stroke();
  }
}
```

### C. Kinetic Subtitle Highlighting (TikTok/Reels Style)
Render text with large bold typography (font-size: 38-44px), highlighting the active spoken word in neon yellow/cyan with a drop shadow.

### D. Zero-Flash Asset Preloading in Headless Render
Always inject images into a hidden DOM container and block frame capture on `window.imagesLoaded`:
```javascript
const totalImgs = Object.keys(assets).length;
let loadedCount = 0;
Object.values(assets).forEach(img => {
  if (img.complete && img.naturalHeight !== 0) loadedCount++;
  else img.onload = () => { loadedCount++; if (loadedCount === totalImgs) window.imagesLoaded = true; };
});
```
This guarantees zero asset flicker or transparent frames across multi-worker browser rendering.

---

## 3. High-End Tech Explainer Layout (Sekilo Karbon Formula & DOM Typography)

To eliminate Canvas 2D font distortion and thick stroke artifacting, use real DOM CSS Flexbox/Grid on top of or alongside canvas simulations:

### A. Proportional CSS Typography Stack
- Font Family: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`.
- Modern Glassmorphic Cards:
  ```css
  background: rgba(15, 26, 34, 0.88);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  border-radius: 24px;
  backdrop-filter: blur(20px);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
  ```

### B. 6-Beat Narrative Anatomy
1. **Hook**: Direct question or bold statement with real high-res robot action photo.
2. **Leaderboard / Prestige**: Country/competition badges, ranking table, and big metric stats (`24 TIM KAMPUS | 100% OTONOM`).
3. **Core Question**: Giant punchy inquiry ("Kok robot bisa tahu?").
4. **Sensory Breakdown Flowchart**: Visual step cards with glowing connector dots (`Kamera AI -> Sensor Induktif -> Sensor Jarak`).
5. **Actuator & Physics Simulation**: Top-down arena view showing conveyor sorting and 4-wheel mecanum vector arrows.
6. **Closing Pride Card**: Team podium photo and inspiring national impact statement.

---

## 4. 5-Zone Brand-Chibi 3D Layout & Separate 4:5 Feed Cover

### 5 Mandatory Vertical Zones (`1080×1920`)
1. **Header Zone**: Compact avatar, `@username`, and brand logo cleanly inset from top and side margins.
2. **Upper 2D B-Roll Zone**: High-contrast info cards or real screenshots framed inside clean 2D browser/UI cards — **must never overlap the 3D character's head**.
3. **Center 3D Stage**: Expressive 3D character (lip-sync + pose changes) with diegetic 3D props (floating boards, scales, monitors) and **>= 5 distinct bokeh 3D room/world backgrounds** rotating every `<= 3s`.
4. **Active-Word Subtitle Zone**: Translucent glass/pill container with bold active-word color highlight.
5. **Empty Bottom Safe Zone**: Strictly clear of TikTok/Reels/Shorts bottom UI buttons.

### Separate 4:5 Instagram Feed Cover (`cover.png`)
- Always generate a dedicated `cover.png` alongside the 9:16 video with a **centered 4:5 safe crop box** (max **2-line headline** + centered 3D hero character) so the thumbnail never crops awkwardly on Instagram profile grids.

---

## 5. Verified 9:16 Educational Explainer Pipeline (Breathable VO + Deterministic Canvas2D)

End-to-end local recipe for 45–60s Indonesian tech/coding explainers (TikTok/Reels/Shorts):

1. **Breathable Script (~95–110 Words):** Structure into 6–7 visual scenes (Hook -> Problem -> Visual Analogy -> Solution -> Working Analogy -> Syntax-Highlighted Code Comparison -> CTA). Avoid cramming 150+ words.
2. **Natural VO & Canonical Alignment (`SONIC`):** Synthesize per-thought segments via HeyGen v3 (`language: "id"`, inline `[excited]`/`[happy]` tags) or Gemini TTS, stitch with `0.35s` intra-scene and `0.60–0.65s` inter-scene pauses, pre-level Dry VO (`highpass=f=75,loudnorm=I=-14:TP=-1.5:LRA=5`), extract word timestamps via `faster-whisper`, normalize ASR typos against the canonical script, and export `words_data.js`.
3. **VO-Dominant Mix (`SONIC`):** Batch-generate SFX via `earshot make --spec sfx_spec.json -o ./sfx` + upbeat lo-fi NumPy BGM (`volume=0.075` + `sidechaincompress`), place subtle SFX (`-17` to `-10 dB`, ambient `-24 dB`), and master to `-14 LUFS` (`LRA 2–5 LU`).
4. **Deterministic Canvas2D + Pre-Final Visual QA:** Drive `index.html` strictly via stateless `window.renderFrame(t)` (`1080x1920`, offline fonts, 9:16 safe margins, kinetic active-word subtitle pill). Render an 8-frame `contact_sheet.jpg` (`--preview`) and visually inspect via `read_file` before running the 6-worker Playwright render + FFmpeg H.264/AAC mux + `ffprobe`/`ebur128` verification.

---

## 6. TikTok HD 60fps Anti-Burik Delivery & Anti-Jedag-Jedug Discipline

- **TikTok HD 60fps Ingest Sweet Spot (Prevents Server Fallback Re-Encode & Dark Blocking)**:
  - Convert high-FPS masters (`120fps` -> `60fps` CFR) with optical 2:1 shutter blending (`tmix=frames=2:weights='2 1',select='not(mod(n,2))',setpts=N/60/TB`) + subtle micro-sharpening (`unsharp=3:3:0.32:3:3:0.0`) for crisp thin typography.
  - Encode strictly as **`libx264` High Profile Level 4.2** (`-crf 15 -maxrate 15M -bufsize 24M`, `SAR 1:1`, `bt709` color metadata, 2s GOP `-g 120 -keyint_min 120 -sc_threshold 0 -bf 2`, `-movflags +faststart`) keeping final size **`< 72 MB`** for Android HD upload.
  - Protect dark/OLED scenes (`#000000` backgrounds) with `-x264-params "aq-mode=3:aq-strength=1.1:deblock=-1,-1:psy-rd=1.05,0.10"` so gradients and subtle glows never crush into gray macroblocks.
- **Anti-Jedag-Jedug & 2D-vs-3D Separation**:
  - On emotional/dark aesthetic tracks, breathe on **phrases and bars**, not mechanical zoom-pumping on every quarter-note kick (`beat` zoom coupling `0.000–0.008` during calm holds).
  - Keep 2D illustrations/lyrics calm and readable on a flat 2D plane during reading holds, reserving 3D camera motion strictly for transitions or real 3D geometry.

---

## 7. Multi-Platform Resolution, FPS & Bitrate Matrix (`media_prep.py export --platform <name>`)

| Platform (`--platform`) | Resolution | FPS (CFR) | H.264 Level | Max Bitrate | GOP | Audio (48kHz) | Note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`tiktok`** | `1080×1920` (9:16) | `60` | High L4.2 | `15 Mbps` | `120` (2s) | AAC `256k` | Keep `< 72 MB` on Android app; `aq-mode=3` + `+faststart` |
| **`reels`** (IG Reels) | `1080×1920` (9:16) | `30` / `60` | High L4.2 | `10 Mbps` | `120` (2s) | AAC `192k` | Avoid >15 Mbps so IG server doesn't crush bitrate; min `720×1280` |
| **`shorts`** (YT Shorts) | `1080×1920` (9:16) | `60` | High L4.2 | `15 Mbps` | `30` (½ fps) | AAC `256k` | YT Shorts caps playback at `1080p` (4K vertical adds no quality) |
| **`yt-1080`** | `1920×1080` (16:9) | `60` | High L4.2 | `15 Mbps` | `30` | AAC `320k` | Standard 1080p60 SDR (`bt709`) |
| **`yt-1440`** | `2560×1440` (16:9) | `60` | High L5.1 | `28 Mbps` | `30` | AAC `320k` | Triggers YouTube's higher-bitrate **VP9/AV1** tier |
| **`yt-4k`** | `3840×2160` (16:9) | `60` | High L5.2 | `65 Mbps` | `30` | AAC `320k` | 4K60 SDR (`53–68 Mbps` recommended by YouTube) |

---

## 8. Fast CPU Cartoon VO-to-MP4 Architecture (Illustration-First 9:16 Pattern)

Reference architecture for lightweight, zero-browser CPU explainers rendered purely with `Pillow` + `NumPy` + `FFmpeg` (also available turnkey via the local `edu-vo-motion` kit):

- **Dual-Granularity Pause-Snapped Beat Alignment**:
  - Run two-pass RMS energy VAD on 16 kHz mono audio: coarse sentence gaps (`min_gap=0.28s, pad=0.05s`) and fine clause pauses (`min_gap=0.10s, min_speech=0.06s, pad=0.0`).
  - Split STT windows `<= 27s` strictly at the longest silence inside `[start+8s, start+27s]` so Whisper/ONNX never cuts mid-phrase.
  - Format proofread narration (`beats.txt`) as 1 visual clause per line (~3–10 words) with **blank lines** marking spoken sentence breaks; run dynamic-programming alignment weighted by vowel/CJK syllable weight (`max(1.0, vowels + 0.15 * len)`) so sentence boundaries snap deterministically to real audio pauses without word-level STT timestamps.
- **Fixed Safe-Zone + Auto-Shrink `1080×1920` Contract**:
  - Reserve safe bounds (`x108–971, y108–1665`), a fixed highlight caption plate (`x216–863, y1348–1422`), stage illustration space strictly above (`y170–1306`) with automatic scale-down if content overflows, and a mascot anchor below (`y > 1422`).
  - Render a 1-frame-per-scene `--sheet --guides` contact sheet first to catch text collisions or overflow warnings before running full H.264 encode (`~1.5s` render per video second on CPU).
- **10 Semantic Educational Layouts & Orbital Composition**:
  - Choose layouts by rhetorical role: `title`, `hero`, `term` (`glyph` + reading + meaning), `items` (1–3 wide rows / 4–6 grid), `steps`, `compare` (split A vs B), `stat`, `example` (`*word*` inline highlight), `formula` (monospace code/math), and free `scene` supporting parent-indexed orbital items (`around`, `radius`, `speed`, `tilt`).
- **Audio-Envelope Lip-Sync Mascot**:
  - Decode VO to 8 kHz mono `f32le` via `ffmpeg`, normalize per-frame RMS energy against the 92nd percentile, smooth with a 3-tap `[0.25, 0.5, 0.25]` kernel, map loudness to 3 discrete mouth poses (`<0.18`, `<0.55`, `>=0.55`), and layer periodic blinks (`t % 3.4 < 0.14`) and gaze shifts.
- **Zero-Asset Pentatonic Procedural SFX**:
  - Synthesize clean `pop`, `chime`, `boing`, two-note `tinkle` (subtle inter-scene accent instead of noisy whooshes), and `tick` in pure NumPy, pitched across major-pentatonic ratios (`[1.0, 1.122, 1.26, 1.498, 1.682]`) with a `0.11s` minimum cooldown gap.
- **Windows Font Fallback**: Bundle a local `.ttf` for Latin UI/captions and resolve Windows system fonts (`C:\Windows\Fonts\consola.ttf` / `msyh.ttc`) cleanly when Linux `fc-match` is unavailable.

---

## 9. Multi-Style Code-Driven Explainer Engine Patterns (Swappable Styles + Procedural Audio)

Distilled architectural patterns for building 50+ swappable faceless explainer styles on a single deterministic engine (also available turnkey via local `motion-styles`, `directing-stickman-videos`, and `faceless-shorts-creator`):

- **Swappable Style-Contract API (`MS.register` Pattern)**:
  - Decouple story scenes from visual skinning by enforcing one uniform primitive contract across all styles: `background`, `title`, `label`, `arrow`, `box`, `counter`, `emphasis`, `transition`, and `finish`.
  - **Pure-Function Determinism**: Every frame is `draw(ctx, W, H, t, S)` using seeded PRNG/noise only (never `Math.random()`), with static paper/grain/surface textures cached once.
  - **Mandatory Medium Finishing Pass**: Never skip the final `S.finish` pass (paper grain, ink pooling, CMYK misregistration, CRT scanlines, or bloom) — it is what separates authentic medium craft from flat vector templates.
- **Zero-Asset `OfflineAudioContext` Procedural Score**:
  - Synthesize deterministic SFX (`pop`, `stamp`, `thud`, `whoosh`, `scribble[marker/chalk/pencil/brush]`, `type`, `count`, `riser`, `glitch`) plus subtle ambient beds (`room`, `tape`, `hum`, `vinyl`, `space`) through a master limiter, dropping beds automatically when `--voiceover` narration is present and muxing via `amix=inputs=2:normalize=0`.
- **Phone-Legibility & Storyboard-Stills Precheck**:
  - Enforce minimum readable scales on mobile (`headlines >= 44px`, `labels >= 28px`, `key numbers >= 64px` at 720p, proportionally scaled for `1080×1920`).
  - Avoid em/en dashes (`—`/`–`) in on-screen explainer copy (reads as AI-generated).
  - Always render 5–6 beat stills (`--stills 1,3,5,7,9,11`) and inspect visually before committing to a full MP4 encode.
- **Native Dual-Format (16:9 & 9:16) & Causal Motion Gates**:
  - Never lazily crop 16:9 into 9:16; author portrait focal regions, 1–2 line semantic captions, and full-body/close-up framing natively.
  - Enforce `<= 3s` maximum dwell per unchanged principal picture state (micro-zooms or subtitle ticks do not reset visual dwell) and tie every graphic/connector event to spoken narration beats (Whisper word stamps).

---

## 10. Music Scale-Clock Explainer Recipe (9:16 3-Zone Pattern)

Distilled from `@bev_violin` (`DhNQ_ijxA1d` — *"5 Scales Around the World"*):

- **3-Zone Vertical Stack (`1080×1920`):**
  1. **Top Square Scale-Radar Card (~upper 40%):** Darkened region landmark photo (`color-accented` per mode) overlaid with a **12-hour chromatic pitch-class circle ("scale clock")** whose polygon edges draw incrementally during the bare scale walk and highlight each active vertex with a glowing halo dot synced to the active note. Preserve native scale-degree glyphs (`Gōng(宫)`, `Da(1)/Mi(2)/Na(3)/Ti(4)/La(5)`) alongside unified clock positions.
  2. **Middle Performance Window:** Clean close-up of the player/instrument/rig with **zero extra text or fingering overlays** obscuring hands or movement.
  3. **Bottom White Sheet-Music Strip:** High-contrast black-on-white treble staff — opens as a **1-staff scale walkthrough** (`Phase A`), then swaps cleanly to a **2-system (8-bar) transposed song score** (`Phase B`) so viewers track rhythm + pitch live across mode changes.

---

## 11. Mobile 9:16 Safe Zones, Record Mode & Preview Precheck

Additional practical rules distilled from ONEL Verse's public creator guides (`onelverseid.netlify.app`):

- **Exact `1080×1920` Safe-Zone Targets:** Place top header at **`top: 115–130px`**, keep **`>= 50px` headroom** above character hair/crown, and place bottom subtitles at **`bottom: 360–400px`** (clear of TikTok/Reels/Shorts buttons and captions).
- **High-Contrast UI Cards:** Never place dark text directly over dark 3D rooms/backgrounds; wrap key points in crisp light or frosted-light UI cards with bold dark text for instant phone readability.
- **Single-File Interactive Preview + Record Mode (`Hide UI`):** When shipping mobile HTML artifact previews (zero heavy external assets, `0` white-box flash on first load):
  - Include 3 safe-zone controls: **`Putar Intro (10d)`**, **`Mode Rekam (Hide UI)`** (shows `3-2-1` countdown then hides all UI for clean screen recording), and **`Tema: Gelap/Terang`**.
  - **Double-tap** any empty canvas area restores hidden controls.
  - **Photo Privacy Rule:** Extract visual traits (hair, outfit colors, glasses/accessories, expression) from a user's reference photo — **never embed the raw photo or personal data** inside the output HTML.
- **Lightweight `rms60` Lip-Sync:** Compute a 60fps audio RMS amplitude array (e.g., via `PyAV`/`ffmpeg` + `NumPy`) to drive smooth jaw/mouth animation alongside auto-blinks every `3–4s` on stylized/voxel characters.
