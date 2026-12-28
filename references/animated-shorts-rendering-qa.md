# Animated Shorts Local Rendering, Cache & Visual QA Playbook

Battle-tested engineering fixes and hardware guardrails for local animated 2D/2.5D/3D video pipelines (clean-room synthesis of real production bugs & fixes).

---

## 1. High-Impact Rendering & Export Bugs (Fix Up Front)
| Symptom / Bug | Root Cause | Verified Fix |
| :--- | :--- | :--- |
| Windows hang: `"Frame 0 never showed in a capture"` | OS display scaling (`125%`, `150%`, `175%`) breaks capture bounds | Force `deviceScaleFactor: 1` / DPI-aware capture viewport before frame 0 |
| `9:16` export sounds quieter than master mix | Double audio pass / re-encoding mix through intermediate wrapper | Encode final AAC **once directly** from the master mix |
| Captions drift up to `~3 s` off spoken words | Numbers/currency expand differently in TTS vs character-ratio timing | Align captions strictly to **spoken-word timestamps** (`faster-whisper` / TTS marks) |
| Silent shot drops dialogue speed or halts build | Gap solver assumes consecutive spoken lines touch | Preserve full silent-beat durations between tight cues |
| One late SFX mutes the entire soundtrack | SFX timestamp placed past video duration corrupts filter graph | Clamp/drop SFX beyond `total_duration` before muxing |
| Two identical SFX at the same frame lose one | Deduplicator keys by `(sound_id, frame)` | Allow duplicate simultaneous hits (add gentle gain headroom) |
| Whip pan flagged as 4–6 scene cuts | Optical/pixel diff counts fast camera sweeps as cuts | Merge rapid motion blur frames into **one** shot event |
| Windows `EPERM` writing `project.json` | Antivirus or cloud sync temporarily locks open JSON | Write temp file + short backoff retry on atomic rename |
| Slow PC aborts render at `90 s` | Hard wall-clock timeout kills active CPU/iGPU frames | Reset watchdog on **frame progress**, not total elapsed time |
| Colors shift across players | Missing color tags / BT.601→BT.709 mismatch | Tag `bt709` + `yuv420p` + `-movflags +faststart` consistently |

---

## 2. Incremental Cache & Preview Ergonomics
- **Dirty-Flag Export Rebuild:** hash scripts, audio, rigs, and scene configs; rebuild only changed shots and keep old clip visible under an `"Updating…"` overlay during preview edits.
- **Half-Size GPU Preview Clips:** play pre-encoded half-res proxy clips instead of forcing live WebGL/Blender rendering when editing chat/timeline.
- **Line-Level Voice Cache:** re-record **only new or reworded lines**; keep unchanged line audio and match loudness to neighbors.
- **Rollback-Safe Big Rewrites:** keep last-known-good build artifact; if an automated rewrite fails mid-way, restore the working snapshot instead of leaving broken state.
- **Lean Exports & Archives:** exclude regenerable cache/preview clips (and keep undo history off by default) when bundling portable project backups.

---

## 3. 3D Rigging, Framing & Anti-Flicker Hygiene
- **Grounding & IK:** keep feet planted with IK (short-legged rigs must not sink); enforce natural elbow-down bends and arm range limits so limbs never clip torsos or other actors.
- **Parent Inheritance:** hats, glasses, bags, wrist accessories, and carried props inherit the owning joint/vehicle transform — zero floating props.
- **POV Close-Up Closure:** close sleeve cuffs around wrists so close-ups never expose hollow openings, dark discs, or flipped gripping hands.
- **Zero Z-Fighting:** offset flat decals, cards, posters, and signs cleanly from walls/tables (`polygonOffset` or epsilon gap); keep ground planes free of striped flicker.
- **Smooth Cylinders & Alive Idle:** fix UV/normal seams on cups, poles, and wheels; add subtle idle breathing/weight-shift and gentle camera drift so shots never look frozen.
- **Readable 3D Text Gate:** check every in-world sign/caption for clipping, occlusion, blur, or too-small pixel height before export.

---

## 4. Hardware Render Benchmark Tiers (60s Stylized Short Reference)
Minimum baseline: **`8 GB RAM`** (close browsers during 3D export), **`5 GB` free disk**, GPU/iGPU for 3D looks (flat 2D runs CPU-only; Apple silicon `M1+` on macOS).
- **Blazing (`< 5 min`):** fast desktop GPU/CPU.
- **Fast (`5–15 min`):** modern midrange laptop/GPU.
- **Smooth (`15–45 min`):** comfortable for 1 Short/day on integrated graphics.
- **Slow (`45–120 min`):** run solo with browser closed.
- **Overnight (`> 2 hr`):** batch-queue before sleep; prefer 2D/low-poly looks over heavy Paper Diorama 3D (typically `~1.4×` slower than standard heavy 3D, while flat ink scenes take roughly `~1/3` the time).

*Always inspect first-3-frame proofs (`--stills`) before kicking off full multi-minute renders.*
