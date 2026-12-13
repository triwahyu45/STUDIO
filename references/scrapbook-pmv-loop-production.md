# Archival Scrapbook / Kinetic Desk PMV Loop Production (1080×1920 @ 60fps)

Playbook for seamless-looping 9:16 archival desk/scrapbook PMVs rendered deterministically via Playwright + FFmpeg (`tmix` RSMB + `h264_nvenc` / `libx264`).

---

## 1. Dead-Ends, Pitfalls & Verified Fixes

| Failed Attempt | Root Cause | Verified Fix |
| :--- | :--- | :--- |
| CSS `preserve-3d` + `rotateX`/`rotateY` cards | Chromium painter's-order Z-popping & clipping during camera pans | Use 5 flat GPU 2D `translate3d` layers (`D_BG=0.96`, `D_MAIN=1.00`, `D_STK=1.03`) + single root `rotate()`/`scale()` (0 `preserve-3d`). |
| Short `0.22s` whips, yo-yo zoom pullbacks, or beat-shake | Violent velocity spikes & reverse zooming hurt eye comfort on handheld phones | Velvety `1.02–1.12s` direct slides (`cubic-bezier(0.38, 0.0, 0.12, 1.0)`), calm inhale (`1.03 → 1.09`), and continuous dual-sine sway. |
| Subtle `scaleY(...)` / rotation breeze on `.quote-card` | Chromium subpixel vertical text shimmer/stretch on serif quote typography | Remove `scaleY(...)` completely from paper breeze; lock text-bearing `.quote-card` at `amp = 0.0` while Polaroids sway with pure `rotate()` (`transform-origin: 50% 0%`). |
| Stale cached JSON cutout dims or shared mutable filenames | Rebuilt cutouts get overwritten or rendered at wrong aspect ratio | Always read live on-disk `(w, h)` via `Image.open` at build time, assert rendered AR error `< 1.0%`, use versioned filenames on asset swaps, and visually verify a frame extracted from the final MP4. |
| Buried line art (`z` behind cards) & unguarded watermarks | Sparse single-instance QA misses occluded background doodles and watermark-behind-lyric collisions | Run an occupancy-map pass across ALL resting stations (`s=1.03` & `1.09`), require `>= 85%` unobstructed area for every placed line art (`LINEART_OCCLUDED_COUNT == 0`), and check watermarks against cards, stickers, **and** `#layer-3-lyrics`. |
| Unaligned `whisper`/LRCLIB lyrics & guessed backup vocals | Drift between lyric reference timing and trimmed loop WAV + buried reverb harmony | Align every word directly against the trimmed `loop_audio.wav` (`±50ms`), isolate reverb backing vocals with `torchaudio.pipelines.HDEMUCS_HIGH_MUSDB_PLUS` + `MMS_FA` CTC log-likelihood (`<= 40ms` peak lock), and lock clip pause frames via highest Laplacian sharpness (no blurry frames, no boomerangs). |
| Late-only IG safe-zone check + WMP seek hiccup | Bottom quotes clipped by IG Reels caption bar (`y > 1645px`) in middle scenes; player seek pause mimics audio click | Enforce `screen_y_max <= 1645px` across **ALL** stations (`P1..PN`), align loop boundaries on exact bar beats with equal-power `cos/sin` pre-roll crossfade (`0.00ms` AAC silence), and export a `6s` (`tail 3s + head 3s`) zero-seek seam clip for direct listening. |
