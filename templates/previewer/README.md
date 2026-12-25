# Offline HTML Project Previewer Template (`STUDIO`)

Copy this folder into a new video project before editing — **never regenerate the previewer from scratch**.

## Files

- `index.html` — 100% offline `file:///` NLE previewer shell (zero server, zero CDN, embedded `#embedded-project-state` JSON + `localStorage` draft overlay, inline SVG demo sequence included).
- `previewer.css` — Dark 4-pane NLE layout and `Pojok Info` dialog bar styles (loaded via relative `<link>` on `file:///`).
- `previewer.js` — Playback, dynamic track `z-index` layering, 3D transforms, drag-and-drop, offline file replace, and state sync logic (loaded via relative `<script>` on `file:///`).
- `overlay_render.html` — Matching `1920x1080` transparent Playwright overlay renderer (`window.__STATE__` + `window.setTime(t)`).
- `state-schema.json` — JSON Schema contract for `project-state.json`.

## Quick Start

1. Copy `templates/previewer/` files into your project (e.g. `Preview_Project.html` at project root, `Assets/Pipeline/overlay_render.html`, `Assets/Pipeline/project-state.json`).
2. Initialize Git once (`git init`) and add a binary-safe `.gitignore` ignoring `*.mp4`, `*.mov`, `*.mkv`, `*.wav`, `*.mp3`, `proxies/`, `frames/`, `node_modules/`, and `.env*`.
3. Keep all media paths **relative** (`Video/...`, `Assets/...`). For browser-unfriendly codecs (HEVC) or large files (`>200 MB`), create 720p H.264 proxies and point `clip.previewSrc` to the proxy while keeping `clip.src` pointing to the full-res original.
4. Edit tracks, subtitles, 3D transforms, effects, and overlays in `Preview_Project.html`. Use **Save Project** to persist to `localStorage` and download updated `project-state.json`; re-embed into `#embedded-project-state` (escaping `</` as `<\/`) for standalone double-click sharing.
5. Render **one single overwrite output** (`output/render_final.mp4` — never pile up `v1/v2/v3` multi-GB drafts) and create a structured `git commit` (`feat:` / `fix:` / `chore:`) after every verified iteration.
