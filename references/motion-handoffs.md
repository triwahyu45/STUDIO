# Motion handoffs

Start with two real compositions and one persistent detail selected in DIRECTOR. Work at delivery fps and aspect ratio. Keep project overrides such as Instagram 30 fps CFR.

1. **Lock the point of interest.** Choose an anchor in each source coordinate system. At time t, place each layer at the shared screen target minus its transformed local anchor. Apply scale and rotation before computing that offset. Align both layers at the swap. An example is the dot on a lyric becoming a playhead marker.
2. **Choose a transition by purpose.** For a before/after edit, reveal the result behind the moving tool with a feathered mask. For a wider context, open a seam at the anchor to expose neighboring content. For type becoming imagery, use the letter alpha as the transfer field and retain legibility until the last word has been read. Use focus changes only when the depth order is clear.
3. **Keep temporal coherence.** Precompute a normalized arrival-time map over the cropped mask. At every subframe evaluate smoothstep around the local arrival time. Hold the noise seed and spatial order fixed. Composite in premultiplied alpha and test the edge over black and white. Keep one timeline for sound, camera and layer swaps.
4. **Prove the cut.** Render only the two adjacent shots. Inspect the midpoint and the frames immediately around the swap. For a stationary anchor, flag an unexplained shift above one delivery pixel. For a moving anchor compare against its expected path. Watch muted at phone size, then with sound. Check the decoded export for halos, duplicate frames, clipping and drifting accents.

Optional local toolkit from [Cinetic v3, MIT](https://github.com/Leonxlnx/cinetic/tree/ba59853731b5c1a8053fcdc979120f62921ce040/skills/cinetic-studio). Use the installed sibling folder `cinetic-studio` and its `references/effects.md` and `references/type-and-vfx.md`. Run in the active project output directory. Use fresh names and keep test plates out of deliverables.

```powershell
$configRoot = Join-Path (Join-Path $HOME '.gemini') 'config'
$python = Join-Path (Join-Path $configRoot 'skill-envs') 'cinetic-studio/Scripts/python.exe'
$scripts = Join-Path (Join-Path $configRoot 'skills') 'cinetic-studio/scripts'
& $python -B (Join-Path $scripts 'fx_preview.py') --sheet operations.png
& $python -B (Join-Path $scripts 'fx_preview.py') --case transfer --movie transfer.mp4 --width 640
```
