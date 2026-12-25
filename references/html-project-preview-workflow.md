# HTML-First Project Preview Workflow (Template-First, Zero-Server Studio)

Treat **1 standalone interactive HTML file + 1 canonical `project-state.json` manifest (tracked in `git`)** as the editable project file (like After Effects `.aep` or Premiere `.prproj`). Every new video project **MUST start by copying [`../templates/previewer/`](../templates/previewer/)** — never regenerate the NLE previewer from scratch.

## Folder Contract

```text
<project>/
  .git/                       # Auto-Git repo tracking text/code/state diffs only
  .gitignore                  # Ignores *.mp4, *.mov, *.mkv, *.wav, *.mp3, proxies/, frames/, .env*
  Preview_Project.html        # Copied from STUDIO/templates/previewer/index.html (works on file:///)
  Assets/
    Pipeline/
      project-state.json      # Canonical single source of truth (validated via state-schema.json)
      overlay_render.html     # Copied from STUDIO/templates/previewer/overlay_render.html (1:1 1920x1080)
      proxies/                # Optional 720p H.264 browser proxies (gitignored)
      avatars/                # Pure-code SVG/pixel speaker portraits (zero AI image gen)
      audio/                  # Relative BGM files so file:/// plays cleanly
      sfx/                    # Relative SFX WAVs for live cue preview
      render_final.py         # Renders ONE overwrite MP4 after preview approval
  output/
    render_final.mp4          # Single approved overwrite render (never v1/v2/v3 duplicates)
```

## Core Rules (Zero-Server, Template-First, Auto-Git)

1. **Copy `templates/previewer/` First:**
   - Start from `templates/previewer/index.html`, `overlay_render.html`, and `state-schema.json` (demo canvas sequence runs cleanly out of the box offline with 0 errors and 0 missing media).
   - Wire real media paths into `project-state.json` and re-embed the JSON inside `<script id="embedded-project-state" type="application/json">...</script>` (escaping `</` as `<\/`).
2. **Must Work via Double-Click (`file:///`) — Zero Server Required:**
   - Never rely on `fetch()` on `file:///`. Use **relative paths only** and overlay `localStorage` drafts cleanly with **Save State**, **Import**, and **Reset Draft**.
   - Keep `loopClip = false` by default so Play crosses cuts smoothly; use async `loadAndSeekClip` with a cancellation token and visible error banner.
   - For browser-unfriendly codecs (HEVC) or large files (`>200 MB`), transcode fast 720p H.264 `yuv420p` proxies (`-g 30`) and set `clip.previewSrc` while keeping `clip.src` pointing to the full-res original for `render_final.py`.
3. **NLE Capabilities Included Out of the Box:**
   - Dynamic top-to-bottom `tracks[]` where index `0` renders with highest `z-index` (Move Up/Down, Eye, Lock, Mute/Solo).
   - Direct canvas drag-and-drop reposition synced to X/Y, 3D Space Transform (`X/Y/Z`, `RotX/Y/Z`, `Scale`, `Perspective`, `Opacity`), one-click color grades & motion templates, inline dialog subtitle bar editing (`Pojok Info` pattern: pixel avatar left + speaker pill directly under avatar + clean white text with zero fat white stroke), and offline `<input type="file">` asset replacement.
4. **Single Overwrite Output + Auto-Git:**
   - Always overwrite `output/render_final.mp4` (never pile up `v1/v2/v3` multi-GB MP4 drafts).
   - Maintain `.git/` with binary-safe `.gitignore` and create a structured `git commit` (`feat:` / `fix:` / `chore:`) after every verified iteration.
