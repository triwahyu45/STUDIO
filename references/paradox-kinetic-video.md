# Paradox Live — Kinetic Video & Motion Tokens (`STUDIO` Reference)

> Distilled from empirical 29.97fps burst analysis of `https://youtu.be/eLu8SJfpduI` (`1920x1080`, `316.07s`, `113` cuts, avg shot `2.77s`). Full workspace JSONs & starter HTML live at `scratch/ref_paradox_live/`.

| Effect | Frames | Duration | Direction / Layer Order | Easing (CSS / AE) |
| :--- | :--- | :--- | :--- | :--- |
| **Text Scramble / Decoder** | `28f` (`f14–f42`) | `934 ms` | L→R per line, top→bottom (`ASCII 1–2f/ch`, `Kanji 2–4f/ch`) | `steps(2, end)` |
| **Diagonal Slash / Block Wipe** | `19f` (`f16–f35`, `3f` flare lead) | `634 ms` | Bottom-left → top-right (`~65°`): BG → flare → slash burst → portrait → parallel slat mask wipe-out | `cubic-bezier(0.16, 1, 0.3, 1)` / AE Easy Ease Out (`85–92%`) |
| **Character Entrance Reveal** | `25f` (`f01–f25`) | `834 ms` | Rainbow bar L→R (`434ms`) → prism flash (`67ms`) → hollow→solid RGB title slam (`167ms`) | `cubic-bezier(0.16, 1, 0.3, 1)` |
| **Quote Blur Slam (Pop)** | `8f` (`f04–f12`) | `267 ms` | Horizontal+radial blur (`100ms`) → staggered snap (`167ms`) → white fill + thick black stroke | `cubic-bezier(0.22, 1, 0.36, 1)` |
| **Dark Scanline Tear + Smoke** | `8f` tear + `12f` smoke | `267 / 400 ms` | Black horizontal tear widens to grid BG → RGB-split text → dual magenta/cyan plumes + black circular medallion | `cubic-bezier(0.22, 1, 0.36, 1)` |
| **50/50 Split + Micro-Flicker** | `7f` in / `13f` hold / `3–4f` flicker | `234 / 434 / 117 ms` | Laser scanline at `35–40% Y` widens into duotone split; exit tears horizontally | `steps(2, end)` + snap |

## 4 Mood Presets
- **Flashy Street (`BAE`):** Inverted glowing triangle + Memphis squiggles, rainbow bar wipe (`434ms`), prism flash (`67ms`), stacked blur slam (`267ms`).
- **Sleek Jazz (`TCW`):** Diamond/square frame + gold marble, vertical tick-bar sweep + dot-grid fade, L→R outlined kanji decoder (`934ms`).
- **Dark Grunge (`cozmez`):** Concentric halo + square graph-paper grid + dual ink smoke, black horizontal scanline tear (`267ms`), readability medallion.
- **Aggressive Punk (`Akanyatsura`):** Gold hexagon + seigaiha waves/kamon wall, `65°` diagonal slash + parallel slat louvers (`634ms`), tilted brush typography.
