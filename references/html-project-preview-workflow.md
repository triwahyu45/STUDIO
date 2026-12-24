# HTML-First Project Preview Workflow (Zero Duplicate Renders)

Treat **1 interactive HTML file + 1 JSON timeline/subtitle manifest (tracked in `git`)** as the editable project file (like After Effects `.aep` or Premiere `.prproj`). Never dump multiple gigabyte MP4 drafts (`v1`, `v2`, `v3`) during iteration.

## Folder Contract

```text
<project>/
  Preview_Project.html      # Single interactive browser preview studio
  Assets/
    VlogPipeline/
      .git/                 # Version history (small text diffs, zero bloated MP4s)
      timeline.json         # Clip list, trims, BGM tracks, SFX cues, callouts
      subtitles.json        # Proofread speaker-colored subtitles (Tri/Bagas/etc.)
      overlay.html          # Pure-code rounded HTML/CSS/SVG overlays (Playwright-ready)
      build_final.py        # Renders ONE single final MP4 after preview approval
  Final_Output.mp4          # Single approved final render (overwritten or released once)
```

## Core Rules

1. **Preview Before Full Render:** Always generate or update `Preview_Project.html` first so the user can play, scrub, inspect framing, verify speaker colors, catch subtitle typos, and audition/balance **Dialog / BGM / SFX** volume layers instantly in the browser (0 render wait).
2. **Edit Code & JSON, Not Videos:** On every revision request (typo fix, BGM swap, volume balance, color tweak, clip trim, callout timing), update `timeline.json`, `subtitles.json`, or `overlay.html`, commit to `git`, and refresh `Preview_Project.html`.
3. **Speaker-Color Consistency & Legibility:** Keep one fixed color per speaker across the entire timeline inside **rounded pills/textboxes** (`border-radius: 18px-24px` or `999px`) with crisp **white stroke/outline** for instant mobile legibility (avoid sharp rectangular boxes and muddy dark strokes).
4. **One Single Final Render:** Only invoke Playwright + FFmpeg full encode **after** the user approves the HTML preview (or confirms ready to render). Keep only **1** final output MP4 in the project folder alongside the lightweight HTML + JSON project files.
5. **Interactive Audio Layer Controls:** Include simple mute/volume sliders for **Vocal**, **BGM**, and **SFX** inside `Preview_Project.html` (plus a **Save / Export JSON** button) so timing and mix tweaks stay fast and reproducible.
6. **Git Tracking:** Commit every revision of `timeline.json`, `subtitles.json`, `overlay.html`, and `build_final.py` so `git diff --stat` clearly shows every change between versions without duplicating heavy video files.
