# HTML-First Project Preview Workflow (Zero-Server Double-Click Studio)

Treat **1 standalone interactive HTML file + 1 JSON project manifest (tracked in `git`)** as the editable project file (like After Effects `.aep` or Premiere `.prproj`). Anyone can simply **double-click `Preview_Project.html` (`file://`) — ZERO local server required** — to preview, tweak, and approve before rendering **1 single final MP4**.

## Folder Contract

```text
<project>/
  Preview_Project.html        # Double-click Premiere/AE-style preview (works on file://!)
  Assets/
    VlogPipeline/
      .git/                   # Lightweight text diffs across revisions (no bloated MP4 drafts)
      project.json            # Full timeline, cuts, grades, stabilizer flags, audio/SFX cues
      subtitles.json          # Proofread speaker-colored subtitles
      overlay.html            # 1:1 Playwright render overlay matching Preview_Project.html
      avatars/                # Pure-code speaker pixel/SVG portraits (zero AI image gen)
      audio/                  # Relative BGM files so file:// plays without CORS errors
      sfx/                    # Relative SFX WAVs so file:// previews every cue natively
      prebaked/               # Optional pre-rendered motion cards/outro (relative paths)
      build_final.py          # Renders ONE final MP4 after user approves HTML preview
  Final_Output.mp4            # Single approved final render (no v1/v2/v3 multi-GB clutter)
```

## Core Rules (Zero-Server First!)

1. **Must Work via Double-Click (`file://`) — Never Require a Server:**
   - **Never** rely solely on `fetch('/api/...')` or absolute `/virtual-mount/` paths — browsers block `fetch` on `file://` and show `failed to fetch`.
   - Use **relative paths only** for every video, avatar, BGM, SFX, and prebaked card (copy small external BGM/SFX into `Assets/VlogPipeline/{audio,sfx}/`).
   - **Embed the initial JSON inline** inside `<script id="embedded-project" type="application/json">...</script>` (safely escaping `</` as `<\/`).
   - Detect `location.protocol === 'file:'`: skip `fetch`, load `#embedded-project` (merging any saved `localStorage` draft), and make **Save** persist to `localStorage` + download updated `project.json`!
   - Optional local HTTP server (`preview_server.py` with HTTP `Range` support) may be provided as a **bonus** for direct disk auto-save, never as a hard requirement.
2. **Premiere Pro / AE-Style Usability:**
   - Include a 4-pane dark layout: **Effects & Color Grade** (live CSS filter preview + stabilizer metadata flag), **16:9 Program Monitor** (real video + live overlays + safe margins), **Audio Mixer** (`Dialog`/`BGM`/`SFX` sliders + preview buttons + live subtitle/trim editor), and **Multi-Track Scrollable Timeline** (`V2 Overlays`, `V1 Video`, `A1 Dialog`, `A2 BGM`, `A3 SFX`) with ruler, draggable playhead, zoom, Undo/Redo, and `Space`/`J`/`K`/`L`/`←`/`→` shortcuts.
3. **Clean Speaker-Colored Subtitle Bar (`Pojok Info` Dialog Pattern):**
   - Rounded dark-navy dialog bar with crisp speaker-colored border: **pixel/vector speaker avatar on the LEFT + compact speaker name pill DIRECTLY UNDER the avatar**, and **clean crisp white text on the RIGHT** with colored keyword highlights (zero fat white stroke, zero sharp rectangular box, zero wasted vertical space above text).
4. **One Single Final Render After Approval:**
   - Iterate edits strictly in HTML/JSON + `git diff`. Render **1 final MP4** only after the preview looks and sounds right.
