# CAD / 3D Devlog Reels Pipeline (`<59s`, Low-Lag, Fact-Audited)

Blueprint for turning verified parametric CAD revisions into crisp vertical (`9:16`, `1080x1920`, `30 fps`, strictly `<= 59.0s`) Three.js devlog reels without lag, hardcoded callout guesses, or fake hardware proof.

## Reusable Templates (`templates/cad_3d_devlog/`)

- [`render_webgl_resumable.py`](../templates/cad_3d_devlog/render_webgl_resumable.py) — low-impact headless Playwright WebGL renderer (`MAX_WORKERS=2`, `BELOW_NORMAL_PRIORITY_CLASS`, FFmpeg `-threads 4`, frame-0 preflight, `--resume` prioritized **before** `--full`, `--preview` contact sheet, BT.601→BT.709 encode, optional NTFS hardlink).
- [`proj_callout_snippet.js`](../templates/cad_3d_devlog/proj_callout_snippet.js) — drop-in Three.js `projToSafe(obj, camera, opts)` 3D-to-SVG projection with edge clamping and dark-halo `<text>` styling (`paint-order: stroke`).
- [`trim_vo_gaps.py`](../templates/cad_3d_devlog/trim_vo_gaps.py) — removes dead silence gaps (`> 0.30s` → `0.16s` with `15ms` cosine fades) from a WAV track **without `atempo`**, while shifting `faster-whisper` word timestamps 1:1 to stay under `59.0s`.

## Workflow Checklist

1. **Ground CAD assets first:** Re-export `.glb` meshes from the verified CAD/STEP **after** passing pin-access, floating-fastener, and watertight STL checks (see `FORGE`).
2. **Real mating pairs (zero fake explode):** When proving bolt/nut upgrades, bundle the cap/plate, mating bracket/boss, and the exact fastener/nut objects in their true assembly coordinates. Never substitute unrelated bolts or artificial gaps that look "floating".
3. **Dynamic 3D callouts (never hardcoded pixels):** Attach callout circles/lines to the actual target child mesh via `projToSafe(...)`. Clamp text X inside the safe viewport margins and apply a dark outline halo so labels stay legible over bright/dark geometry on phones.
4. **Natural `<59s` VO trim:** Prefer trimming silence gaps (`trim_vo_gaps.py`) over time-stretching (`atempo`) so speech cadence stays natural. Re-align caption cuts, mood stops, and SFX cues directly from the shifted word JSON.
5. **Low-lag resumable render:** Always run `--preview` first (~10–15s) and inspect every macro callout visually before launching `--full`. Check `--resume` **before** `--full` in CLI parsing so passing `--full --resume` never wipes cached frames.
6. **Seamless loop design (default for Reels/Shorts devlogs):** Unless the user explicitly asks for a hard cut ending, morph the final `1.5–2.5s` (camera pose, mood color, mesh/wireframe state, audio crossfade, and closing VO line) back into frame `0` so replays feel continuous — and export a `6s` `tail 3s + head 3s` `seam_check.mp4` clip to verify before uploading.
7. **Final encoded proof:** Probe duration (`<= 59.0s`), H.264/AAC, `bt709`, `faststart`, and `-14 LUFS` via `scripts/media_prep.py probe --loudness`. Extract full-res frames of critical macro scenes directly from the encoded MP4 and inspect visually before committing.

## Verified Pitfalls

- **`if "--full"` before `elif "--resume"`:** Wipes cached `frame_*.jpg` when both flags are passed together. Always evaluate `if "--resume" in sys.argv:` first.
- **Hardcoded SVG coordinates for rotated/asymmetric parts:** Shifts circles off-target across side-by-side pedestals. Always compute world `Box3` center and project through the active camera (including `setViewOffset`).
- **Missing halo stroke on yellow/teal SVG text:** Thin colored text disappears on downscaled phone thumbnails. Always set `stroke="#050910" stroke-width="5" paint-order="stroke"`.
- **Material emissive crash on FEA meshes:** Guard `if ('emissive' in mat)` when cloning materials from GLBs containing vertex-colored `MeshBasicMaterial`.
- **Hard-cut ending jumping back to frame 0 on replay:** Leaving the final frame in a contrasting color/camera/wireframe state makes social loops feel jarring. Always plan the closing visual + VO cadence to bridge back to `t=0` and inspect a `6s` tail+head seam clip before publishing.
