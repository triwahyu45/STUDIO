# `EDITORIAL-DATA-REEL` — Neo-Brutalist 0-Cut Data Storytelling & Retention HUD Bible

Production specification for high-retention code-driven explainer Reels (`9:16`, `1080x1920`, `30fps` or `60fps`). Replaces cut-heavy B-roll with **0 hard cuts**, a strict 3-color neo-brutalist drafting stage, a living pixel-art mascot guide, and open-loop retention HUD elements.

---

## 1. Visual Stage & 3-Color Neo-Brutalist Blueprint

- **Canvas & Zero-Cut Continuity:** `1080x1920` (`9:16`), `30fps` (snappy data snaps) or `60fps`. Keep `0` hard cuts across `45–60s` (`AVG_DIFF ~11` continuous morphs where charts, tiles, cards, and code panels transform seamlessly in world space).
- **Matte Drafting Checkerboard Canvas:** `#0F1211` void with subtle alternating `#111413` / `#161A18` drafting squares — zero hazy glassmorphism or glowing neon fog.
- **Strict 3-Color + 1 Mascot Spot Discipline:**
  - **Surfaces:** Pure white `#FFFFFF` bars, cards, and pills framed by crisp `2px–3px` `#0B0B0B` ink outlines and hard offset shadows (`4px 4px 0 #0B0B0B`).
  - **Primary Accent:** Signal Yellow `#F6DA2B` for highlighted data, stamps, active caption pill, and unlocked HUD flags.
  - **Living Mascot Spot:** Coral Terracotta `#CA715B` pixel-art companion standing out cleanly against both `#0F1211` and `#FFFFFF`.

---

## 2. Persistent Retention HUD Shell (Open-Loop Watch-Time Lock)

Lock viewer retention from frame 0 with three persistent chrome bands outside the central `14%–72%` Y stage:

1. **Top-Left Chapter Pill (`Y ~7%`):** `#F6DA2B` rounded pill + mini icon + bold uppercase chapter label (`THE HIGH EFFORT ERA`, `WHY IT MATTERS`, `1: SORT 20 FORMATS`, `2: KEEP YOUR EASY ONE`, etc.).
2. **Top-Right Evidence / Source Stamp (`Y ~7%`):** Dark outlined mono pill displaying exact primary citation & date or count (`INSTAGRAM · 30 Apr 2026`, `YOUTUBE HELP · 15 Jul 2025`, `FORMATS · 20`).
3. **Bottom Scrubber + Zeigarnik Milestone Flags (`Y ~86%–92%`):** Full-width timeline scrubber (`0:00 / 0:55`) popping `#F6DA2B` checkpoint flags at every beat, paired with **2 locked mystery badges** (`[PREMIUM ?]`, `[STEP 4 ?]`) visible from `t=0` that flip to unlocked (`✓`) at the climax.

---

## 3. Living Pixel Mascot Guide (`<Mascot x, y, pose />`)

Use a small procedural pixel-art sprite (`#CA715B`) as a persistent eye-tracking anchor across every morph:
- Hops along bar tops as effort rises (`← EASY` to `HARD →`), perches atop waffle grids, dives inside subdivided cells, reacts beside flooded debris bars, peeks over transforming cards, and jumps in celebration on climax unlock.

---

## 4. Five Signature Data-Storytelling Morphs (`0` Hard Cuts)

1. **20-Bar Spectrum Staircase:** Ascending white bars with rotated vertical labels (`Repost` -> `Original research`) above a checkered hazard baseline; top-tier bars illuminate `#F6DA2B` as a smooth virtual camera pans/zooms into target bars.
2. **10x10 Waffle -> 20x20 Subdivision Morph:** `100` square tiles fill `75%` `#F6DA2B`, then subdivide seamlessly into `400` mini play-button tiles stamped with tilted neo-brutalist banners (`MASS-PRODUCED` -> `INAUTHENTIC CONTENT`).
3. **2D Physics Debris Flood:** Grey clone tiles rain down and stack physically over the low-effort bars (`FLOODED` / `5 MIN TO COPY`).
4. **Bar-to-Card Live Transformation:** One bar lifts out (`YOU POST THIS`) -> expands into a white checklist card stamped `LAZY` -> live prompt bar types above -> upgrades line-by-line with mini charts, black citation pills, and a live mini phone preview (`THIS REEL, 0:00`) -> tilted `#F6DA2B` `PREMIUM` stamp slaps over `LAZY` -> collapses back and migrates to the high-effort right end.
5. **Meta Code-Explosion Climax:** Dark code editor (`Reel.tsx`) opens beside a live frame-counter phone preview (`FRAME 1,506 / 1,665`), triggering spring-launched bar reordering (`CHEAP NOW`).

---

## 5. Captions, Motion & Audio Spec

- **Framed Pill Karaoke Captions (`Y ~78%`):** Single `#FFFFFF` rounded pill (`2px solid #0B0B0B`, bold black sans, `1–4` words) where the active/keyword sits inside an inner `#F6DA2B` rounded highlight box with crisp black outline.
- **Audio & Loudness Target:** `-14.0 LUFS` (`-14.23` measured), True Peak `<= -1.5 dBTP`, ultra-tight `LRA 1.8–3.0 LU` — upfront crisp VO + tactile foley (`pop`, `tick`, `stamp slam`, `whoosh`) synced 1:1 to data morphs.
- **Compatible Engines:** **Remotion** (`React` + `useCurrentFrame()` + lightweight 2D rigid-body debris), **Playwright + HTML/SVG**, or **HyperFrames**.

---

## 6. Research-Explainer Visual Metaphor Library (High-Retention Abstract Concepts)
When explaining academic papers, data distributions, or AI vs human comparisons on dark charcoal (`#0D0F0E`), pair semantic 3-color coding (**Emerald Green** = human/original, **Amber Gold** = model bias/warning, **Neutral White/Grey** = baseline/AI) with these concrete visual metaphors:
- **Text-Filled Violin / Density Shape:** clip real excerpt lines inside a distribution silhouette so viewers *feel* both data shape and prose texture in one glance (pair with percentile callout + horizontal mean marker).
- **Rigid Grid vs Organic Graph:** contrast formulaic outputs (uniform orthogonal matrix) directly against varied human structure (irregular spring-node graph with branching arcs) on a split stage.
- **Train-on-Rails Linear Track:** show predictable single-track narratives as a literal train rolling straight `Start → Middle → End`, contrasted against branching side tracks/flashback loops.
- **Spotlight Waffle Grid (`X%` Highlight):** highlight exact share of occurrences (e.g. `88%` tiles lit amber inside a matte grid) instead of relying on dry bar charts alone.
- **Single-Word Bottom Anchor + Overhead Lamp:** pin 1–2 spoken keyword beats beneath the visual stage on long conceptual frames so phone viewers keep pace effortlessly without dense subtitle walls.
