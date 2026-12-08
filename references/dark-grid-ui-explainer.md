# `DARK-GRID-UI` — Obsidian Perspective Grid & Interactive UI Explainer Bible

Production specification for dark-stage tech/AI/coding workflow Reels (`9:16`, `1080x1920`, `30fps` or `60fps`). Achieves zero-cut visual continuity using a locked 3D wireframe floor, chapter-shifting volumetric glow, and simulated interactive UI micro-components.

---

## 1. Visual Stage & 0-Cut Continuity

- **Canvas & Safe Zones:** `1080x1920` (`9:16`), `30fps` (snappy UI) or `60fps` (ultra-smooth cursor/camera). Keep hero UI inside `14%–70%` Y; reserve `76%–82%` Y for captions.
- **Obsidian Void & Persistent Perspective Grid Floor:**
  - Deep void background: `#020206` to `#070604`.
  - Bottom `35%` recedes as a locked 3D wireframe floor (`perspective(600px) rotateX(68deg)` + vertical linear gradient mask fading upward into the void). Keeping this floor static across chapters eliminates jarring hard cuts.
- **Mood-Shifting Volumetric Radial Backlight:** Shift chapter energy smoothly (`0.6s–0.9s` CSS/GSAP hue & opacity morph) via a centered radial glow behind the hero UI and reflecting softly on the grid floor:

| Chapter / Semantic Beat | Hex Accent | Usage |
| :--- | :--- | :--- |
| **Hook / Pain / Rejection / CTA** | `#E01E49` (Crimson Rose) | Cost badges, clone-wall alert, X-slash, keyword CTA pill |
| **Workspace / Setup / Prompting** | `#2563EB` / `#3B82F6` (Cobalt Blue) | Folder tree setup, live prompt input, AI execution |
| **Brand / App Launch** | `#D97706` (Warm Amber) | App emblem reveal, launch button spotlight |
| **Tool Stack / Ready / Success** | `#2DD383` (Emerald Mint) | Tool slot unlocks, progress completion, `✓ Ready` badge |
| **Scanning / Style Extraction** | `#35BCA1` (Cyan-Teal) | Laser scan sweep, attribute extraction |

---

## 2. Typography & 2-Word Boxed Karaoke Captions

- **UI & Headlines:** Geometric neo-grotesk (`Inter` Bold/SemiBold, `#FFFFFF`).
- **Hero Emphasis Pairing:** Pair upright bold white Sans with **italic Editorial Serif inside a glowing `#E01E49` crimson pill** (e.g., `"Clone an"` + `[editing style]`, `"No timelines,"` + `[no manual editing]`).
- **2-Word Boxed Karaoke Captions (`76%–82%` Y):**
  - Display `1–3` uppercase bold words per beat; wrap each word in an individual tight rectangular pill (`border-radius: 3px–4px`, `padding: 4px 10px`).
  - **Inactive word:** `#FFFFFF` fill + `#0A0A0C` text.
  - **Active spoken word:** `#FFE63B` (or `#FACC15`) fill + `#0A0A0C` text.
  - Zero drop-shadow muddiness, zero multi-line walls.

---

## 3. Nine Signature Interactive UI Micro-Components

Translate abstract technical workflows into tangible micro-animations (`1.5s–3.5s` visual beat cadence):

1. **Chapter Interstitials:** Giant translucent watermark numeral (`01`..`04`, opacity `0.08–0.14`) behind a floating hero icon/card deck + compact `STEP 0X` pill.
2. **Dark Laptop / App Frame on Grid Floor:** Thin dark bezel + macOS traffic-light dots + title bar (`App · Mode`), anchored flush on the lit grid floor with a tinted ground reflection.
3. **Curved-Path Interactive Cursor:** White pointer arrow traveling along a smooth cubic Bezier to hover/click buttons (`Open`, submit arrow, dropdown `Inter -> Serif`, toggle switches `Pop / Click -> ✓ Updated`).
4. **2x2 Dashed-Slot Bento Unlock:** Numbered slots (`01`..`04`) starting as dark dashed circular placeholders + `Free` badge, illuminating sequentially with neon top-edge glow, tool icon, and role tag pill.
5. **Live Progress & Segmented LED Bars:** Dual horizontal bars filling simultaneously (`25% -> 84%`) alongside segmented block meters (`fills as you work`).
6. **Infinite Clone-Wall Pain Shot:** Dense repeating `5x4` grid of monochrome reel cards (`SAME STYLE`) where one centered card glows `#E01E49` crimson (`Your reel -> same as theirs`).
7. **Laser Scanner Extraction:** Horizontal glowing scan bar sweeping vertically across a floating reference card while extracted attribute pills (`[00] Transitions`) pop outward.
8. **Tonal-Flip White Bloom + Glowing Connector Wires:** Full-frame radial white bloom transitions from obsidian void into a high-contrast pure-white `"Master style sheet"` card (Fonts, Color Swatches, Transitions, Waveform), then snaps upward and fans out glowing Bezier connector wires feeding 5 generated output cards (`✓ Saved as a rule`).
9. **Rejection X-Slash & Interactive Comment/DM End-Card:** Glowing neon `#E01E49` `X` slashing over a manual NLE timeline, closing on a glowing `Comment [KEYWORD]` pill + simulated DM notification card (`LINK SENT ✓`) with live incoming comment rows.

---

## 4. Pacing, Motion Curves & Audio Mastering

- **0-Cut Motion Cadence:** Trigger a new micro-state, UI transform, or glow shift every `1.5s–3.5s` using snappy spring/expo curves (`cubic-bezier(0.16, 1, 0.3, 1)` or `power4.out`) — avoid dead static holds `>2s`.
- **Audio & Loudness Target:**
  - Integrated loudness: **`-14.0 LUFS`** (tight range `LRA 2.5–4.0 LU`), True Peak `<= -1.5 dBTP`.
  - Crisp upfront VO paired with frame-locked UI micro-SFX (`click`, `pop`, `switch toggle`, `scanner hum`, `subtle whoosh`); BGM omitted or tucked low so UI clicks stay tactile.
- **Compatible Engines:** **HyperFrames** (`HTML/CSS/GSAP` sub-compositions), **Playwright + FFmpeg** (`studio` frame renderer), or **Remotion**.
