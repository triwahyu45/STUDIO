"""Reusable low-lag Playwright WebGL -> FFmpeg resumable renderer template (9:16 30 fps).

Key safeguards built in:
  - `--resume` is checked BEFORE `--full` so passing `--full --resume` never deletes cached frames.
  - `MAX_WORKERS=2`, Windows `BELOW_NORMAL_PRIORITY_CLASS`, FFmpeg `-threads 4` keep PC responsive.
  - Frame-0 preflight aborts immediately on any console error, page error, or HTTP >= 400.
  - Explicit BT.601 -> BT.709 color-matrix conversion (`pc -> tv`, `yuv420p`, `+faststart`).

Usage:
  python -B render_webgl_resumable.py --html Preview_Project.html --audio master.wav --out output.mp4 --frames 1728 --preview
  python -B render_webgl_resumable.py --html Preview_Project.html --audio master.wav --out output.mp4 --frames 1728 --full
  python -B render_webgl_resumable.py --html Preview_Project.html --audio master.wav --out output.mp4 --frames 1728 --resume
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import threading
import time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

BELOW_NORMAL = getattr(subprocess, "BELOW_NORMAL_PRIORITY_CLASS", 0)
DEFAULT_MAX_WORKERS = 2


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError):
            pass


@contextmanager
def serve_dir(root: Path, port: int = 0):
    class Srv(ThreadingHTTPServer):
        request_queue_size = 128

    with Srv(("127.0.0.1", port), partial(QuietHandler, directory=str(root))) as server:
        th = threading.Thread(target=server.serve_forever, daemon=True)
        th.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            th.join()


def render_shard(url: str, html_name: str, jobs: list[tuple[float, Path]], width: int, height: int) -> None:
    errors: list[str] = []
    outside: list[str] = []
    flags = [
        "--enable-webgl",
        "--disable-background-networking",
        "--disable-dev-shm-usage",
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
    ]
    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, args=flags)
        try:
            pg = br.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
            pg.route(
                "**/*",
                lambda r: r.continue_()
                if r.request.url.startswith((url + "/", "data:", "blob:"))
                else (outside.append(r.request.url), r.abort())[1],
            )
            pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
            pg.goto(f"{url}/{html_name}?render=1", wait_until="load", timeout=90000)
            pg.wait_for_function("window.__ready === true || Boolean(window.__loadError)", timeout=90000)
            load_err = pg.evaluate("window.__loadError")
            if load_err:
                raise RuntimeError(load_err)
            for idx, (t, path) in enumerate(jobs, 1):
                pg.evaluate("(time) => window.__setTime(time)", t)
                pg.screenshot(path=str(path), type="jpeg", quality=94, timeout=60000)
                if idx % 60 == 0:
                    print(f"PROGRESS: {idx}/{len(jobs)} frames done in shard", flush=True)
        finally:
            br.close()
    if errors or outside:
        raise RuntimeError(f"Browser errors={errors} outside={outside}")


def make_preview(args: argparse.Namespace) -> None:
    root = Path(args.html).resolve().parent
    html_name = Path(args.html).name
    dbg = root / "debug"
    dbg.mkdir(parents=True, exist_ok=True)
    dur = args.frames / args.fps
    times = [round(dur * (i + 0.5) / 12, 2) for i in range(12)]
    jobs = [(t, dbg / f"_pv_{i:02d}.jpg") for i, t in enumerate(times)]
    with serve_dir(root) as url:
        render_shard(url, html_name, jobs, args.width, args.height)
    tw, th = 320, int(320 * args.height / args.width)
    sheet = Image.new("RGB", (tw * 4, th * 3), (6, 10, 16))
    dr = ImageDraw.Draw(sheet)
    for i, (t, pth) in enumerate(jobs):
        im = Image.open(pth).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        x, y = (i % 4) * tw, (i // 4) * th
        sheet.paste(im, (x, y))
        dr.rectangle([x, y, x + 98, y + 26], fill=(0, 0, 0))
        dr.text((x + 6, y + 6), f"t={t:.1f}s", fill=(255, 255, 255))
        pth.unlink()
    out = dbg / "contact_sheet.jpg"
    sheet.save(out, quality=92)
    print(f"PREVIEW_OK: {out} (12 tiles, 0 console/404 errors)")


def make_full(args: argparse.Namespace, resume: bool) -> None:
    root = Path(args.html).resolve().parent
    html_name = Path(args.html).name
    frames_dir = root / "debug" / "frames_3d"
    frames_dir.mkdir(parents=True, exist_ok=True)
    if not resume:
        for old in frames_dir.glob("frame_*.jpg"):
            old.unlink()
    missing = [
        (i / args.fps, frames_dir / f"frame_{i:04d}.jpg")
        for i in range(args.frames)
        if not (frames_dir / f"frame_{i:04d}.jpg").exists()
        or (frames_dir / f"frame_{i:04d}.jpg").stat().st_size < 10000
    ]
    t0 = time.time()
    if missing:
        print(f"PROGRESS: Preflight frame 0... ({len(missing)}/{args.frames} frames to render)", flush=True)
        with serve_dir(root) as url:
            render_shard(url, html_name, [(0.0, frames_dir / "_preflight.jpg")], args.width, args.height)
            (frames_dir / "_preflight.jpg").unlink(missing_ok=True)
            n_w = min(args.workers, len(missing))
            print(f"PROGRESS: Rendering {len(missing)} frames ({n_w} gentle workers)...", flush=True)
            with ThreadPoolExecutor(max_workers=n_w) as pool:
                for fut in [pool.submit(render_shard, url, html_name, missing[k::n_w], args.width, args.height) for k in range(n_w)]:
                    fut.result()
    print(f"FRAMES_DONE: {args.frames} in {time.time() - t0:.1f}s", flush=True)

    out_mp4 = Path(args.out).resolve()
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostats", "-y",
        "-framerate", str(args.fps), "-i", str(frames_dir / "frame_%04d.jpg"),
        "-i", str(Path(args.audio).resolve()),
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", "scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p",
        "-threads", "4", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
        "-maxrate", "10M", "-bufsize", "20M", "-g", "60",
        "-r", str(args.fps), "-fps_mode", "cfr", "-frames:v", str(args.frames),
        "-color_range", "tv", "-colorspace", "bt709", "-color_trc", "bt709", "-color_primaries", "bt709",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movie_timescale", "48000", "-movflags", "+faststart",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True, creationflags=BELOW_NORMAL)
    print(f"FINAL_MP4_OK: {out_mp4} ({out_mp4.stat().st_size / (1024 * 1024):.2f} MB)", flush=True)


def main() -> None:
    p = argparse.ArgumentParser(description="Low-lag resumable Playwright WebGL renderer")
    p.add_argument("--html", required=True, help="Path to Preview_Project.html")
    p.add_argument("--audio", required=True, help="Path to mastered WAV track")
    p.add_argument("--out", required=True, help="Output MP4 path")
    p.add_argument("--frames", type=int, required=True, help="Total frame count")
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--width", type=int, default=1080)
    p.add_argument("--height", type=int, default=1920)
    p.add_argument("--workers", type=int, default=DEFAULT_MAX_WORKERS)
    p.add_argument("--preview", action="store_true")
    p.add_argument("--full", action="store_true")
    p.add_argument("--resume", action="store_true")
    args = p.parse_args()

    # CRITICAL: always check --resume BEFORE --full!
    if args.resume:
        make_full(args, resume=True)
    elif args.full:
        make_full(args, resume=False)
    else:
        make_preview(args)


if __name__ == "__main__":
    main()
