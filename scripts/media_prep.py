#!/usr/bin/env python3
"""
media_prep.py — Zero-token local media inspector, forensic dissector,
TikTok HD 60fps anti-burik exporter, and A/B visual parity comparator for STUDIO.

Zero external Python dependencies (Python 3.10+ stdlib + local ffmpeg/ffprobe).
Always returns compact JSON so AI agents verify numbers before loading images.
"""

from __future__ import annotations

import argparse
import json
import re
import struct
import subprocess
import sys
from pathlib import Path
from typing import Any


def _run(cmd: list[str], timeout: int = 300) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )


def inspect_mp4_atoms(path: Path) -> tuple[list[str], bool]:
    atoms: list[str] = []
    size = path.stat().st_size
    offset = 0
    with path.open("rb") as fh:
        while offset + 8 <= size:
            fh.seek(offset)
            hdr = fh.read(16)
            if len(hdr) < 8:
                break
            box_size, box_type_b = struct.unpack(">I4s", hdr[:8])
            box_type = box_type_b.decode("ascii", errors="replace")
            if box_size == 1 and len(hdr) == 16:
                box_size = struct.unpack(">Q", hdr[8:16])[0]
            elif box_size == 0:
                box_size = size - offset
            atoms.append(box_type)
            if box_size < 8:
                break
            offset += box_size
    fast_start = "moov" in atoms and "mdat" in atoms and atoms.index("moov") < atoms.index("mdat")
    return atoms, fast_start


def measure_loudness(path: Path) -> dict[str, float | None]:
    res = _run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(path),
            "-af",
            "ebur128=peak=true:framelog=quiet",
            "-f",
            "null",
            "-",
        ],
        timeout=120,
    )
    text = res.stderr or ""
    lufs_m = re.findall(r"I:\s*(-?[0-9.]+)\s*LUFS", text)
    peak_m = re.findall(r"Peak:\s*(-?[0-9.]+)\s*dBFS", text)
    return {
        "integrated_lufs": float(lufs_m[-1]) if lufs_m else None,
        "true_peak_db": float(peak_m[-1]) if peak_m else None,
    }


def detect_scene_cuts(path: Path, threshold: float = 0.28, min_gap: float = 0.45) -> list[float]:
    res = _run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(path),
            "-vf",
            f"select='gt(scene,{threshold})',showinfo",
            "-f",
            "null",
            "-",
        ],
        timeout=180,
    )
    cuts: list[float] = []
    for m in re.finditer(r"pts_time:([0-9.]+)", res.stderr or ""):
        ts = round(float(m.group(1)), 3)
        if not cuts or ts - cuts[-1] > min_gap:
            cuts.append(ts)
    return cuts


def probe_media(path: Path, with_loudness: bool = False, with_cuts: bool = False) -> dict[str, Any]:
    if not path.is_file():
        raise FileNotFoundError(f"Input file not found: {path}")

    res = _run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_format",
            "-show_streams",
            "-of",
            "json",
            str(path),
        ],
        timeout=30,
    )
    if res.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {(res.stderr or res.stdout).strip()[:300]}")

    meta = json.loads(res.stdout or "{}")
    streams = meta.get("streams") or []
    fmt = meta.get("format") or {}
    v = next((s for s in streams if s.get("codec_type") == "video"), None)
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)

    size_bytes = path.stat().st_size
    size_mb = round(size_bytes / 1048576.0, 2)
    atoms, fast_start = ([], False)
    if path.suffix.lower() in {".mp4", ".mov", ".m4v"}:
        atoms, fast_start = inspect_mp4_atoms(path)

    fps_val = 0.0
    if v:
        rate = str(v.get("avg_frame_rate") or v.get("r_frame_rate") or "0/1")
        num, _, den = rate.partition("/")
        try:
            fps_val = round(float(num) / max(float(den or 1), 1.0), 3)
        except ValueError:
            fps_val = 0.0

    out: dict[str, Any] = {
        "file": str(path),
        "size_mb": size_mb,
        "under_72mb": size_mb < 72.0,
        "duration_s": round(float(fmt.get("duration") or 0.0), 3),
        "fast_start_ok": fast_start,
        "atoms": atoms,
        "video": (
            {
                "resolution": f"{v.get('width')}x{v.get('height')}",
                "sar": v.get("sample_aspect_ratio"),
                "fps": fps_val,
                "codec": f"{v.get('codec_name')} {v.get('profile') or ''} L{round((v.get('level') or 0) / 10, 1)}".strip(),
                "color": f"{v.get('color_space')}/{v.get('color_transfer')}/{v.get('color_primaries')} ({v.get('color_range')})",
            }
            if v
            else None
        ),
        "audio": (
            {
                "codec": a.get("codec_name"),
                "sample_rate": a.get("sample_rate"),
                "channels": a.get("channels"),
            }
            if a
            else None
        ),
    }

    if with_loudness and a:
        out["loudness"] = measure_loudness(path)
    if with_cuts and v:
        out["scene_cuts_s"] = detect_scene_cuts(path)
    return out


PLATFORM_PRESETS: dict[str, dict[str, Any]] = {
    "tiktok": {
        "width": 1080,
        "height": 1920,
        "fps": 60,
        "level": "4.2",
        "maxrate": "15M",
        "bufsize": "24M",
        "gop": 120,
        "audio_bitrate": "256k",
        "max_mb": 72.0,
    },
    "reels": {
        "width": 1080,
        "height": 1920,
        "fps": 60,
        "level": "4.2",
        "maxrate": "10M",
        "bufsize": "18M",
        "gop": 120,
        "audio_bitrate": "192k",
        "max_mb": 100.0,
    },
    "shorts": {
        "width": 1080,
        "height": 1920,
        "fps": 60,
        "level": "4.2",
        "maxrate": "15M",
        "bufsize": "24M",
        "gop": 30,
        "audio_bitrate": "256k",
        "max_mb": 500.0,
    },
    "yt-1080": {
        "width": 1920,
        "height": 1080,
        "fps": 60,
        "level": "4.2",
        "maxrate": "15M",
        "bufsize": "24M",
        "gop": 30,
        "audio_bitrate": "320k",
        "max_mb": 4096.0,
    },
    "yt-1440": {
        "width": 2560,
        "height": 1440,
        "fps": 60,
        "level": "5.1",
        "maxrate": "28M",
        "bufsize": "42M",
        "gop": 30,
        "audio_bitrate": "320k",
        "max_mb": 8192.0,
    },
    "yt-4k": {
        "width": 3840,
        "height": 2160,
        "fps": 60,
        "level": "5.2",
        "maxrate": "65M",
        "bufsize": "96M",
        "gop": 30,
        "audio_bitrate": "320k",
        "max_mb": 16384.0,
    },
}


def export_platform(
    input_path: Path,
    output_path: Path,
    platform: str = "tiktok",
    preset: str = "slow",
    crf: int = 15,
    sharpen: bool = True,
) -> dict[str, Any]:
    spec = PLATFORM_PRESETS[platform]
    info = probe_media(input_path)
    v = info.get("video") or {}
    in_fps = float(v.get("fps") or 60.0)
    target_fps = int(spec["fps"])
    high_fps = in_fps >= 100.0 and target_fps == 60
    w, h = int(spec["width"]), int(spec["height"])

    vf_parts: list[str] = []
    if high_fps:
        vf_parts.extend(["tmix=frames=2:weights='2 1'", "select='not(mod(n,2))'", "setpts=N/60/TB"])
    vf_parts.extend(
        [
            f"scale={w}:{h}:flags=lanczos:force_original_aspect_ratio=decrease",
            f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:black",
            "setsar=1:1",
        ]
    )
    if sharpen:
        vf_parts.append("unsharp=3:3:0.32:3:3:0.0")
    vf_parts.extend(
        [
            "format=yuv420p",
            "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv",
        ]
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "warning",
        "-i",
        str(input_path),
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-vf",
        ",".join(vf_parts),
        "-r",
        str(target_fps),
        "-fps_mode",
        "cfr",
        "-c:v",
        "libx264",
        "-preset",
        preset,
        "-crf",
        str(crf),
        "-maxrate",
        spec["maxrate"],
        "-bufsize",
        spec["bufsize"],
        "-profile:v",
        "high",
        "-level:v",
        spec["level"],
        "-g",
        str(spec["gop"]),
        "-keyint_min",
        str(spec["gop"]),
        "-sc_threshold",
        "0",
        "-bf",
        "2",
        "-x264-params",
        "aq-mode=3:aq-strength=1.1:deblock=-1,-1:psy-rd=1.05,0.10:colorprim=bt709:transfer=bt709:colormatrix=bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-colorspace",
        "bt709",
        "-color_range",
        "tv",
        "-c:a",
        "aac",
        "-b:a",
        spec["audio_bitrate"],
        "-ar",
        "48000",
        "-ac",
        "2",
        "-movflags",
        "+faststart",
        "-brand",
        "isom",
        str(output_path),
    ]
    enc = _run(cmd, timeout=600)
    if enc.returncode != 0:
        raise RuntimeError(f"FFmpeg {platform} export failed: {(enc.stderr or enc.stdout).strip()[:400]}")
    res = probe_media(output_path, with_loudness=bool(info.get("audio")))
    res["platform"] = platform
    res["within_platform_cap"] = res["size_mb"] <= float(spec["max_mb"])
    return res


def export_tiktok_hd(
    input_path: Path,
    output_path: Path,
    preset: str = "slow",
    crf: int = 15,
    sharpen: bool = True,
) -> dict[str, Any]:
    return export_platform(input_path, output_path, platform="tiktok", preset=preset, crf=crf, sharpen=sharpen)


def dissect_reference(
    input_path: Path,
    out_dir: Path,
    cols: int = 4,
    rows: int = 3,
    max_scenes: int = 8,
    scene_thresh: float = 0.28,
) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    key_dir = out_dir / "keyframes"
    key_dir.mkdir(exist_ok=True)

    info = probe_media(input_path, with_loudness=True, with_cuts=True)
    duration = max(float(info.get("duration_s") or 1.0), 0.5)
    cuts = info.get("scene_cuts_s") or []

    # Contact sheet
    total_tiles = cols * rows
    sheet_fps = max(0.05, total_tiles / duration)
    sheet_path = out_dir / "contact_sheet.jpg"
    _run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(input_path),
            "-vf",
            f"fps={sheet_fps:.5f},scale=320:-2,tile={cols}x{rows}",
            "-frames:v",
            "1",
            "-q:v",
            "3",
            str(sheet_path),
        ],
        timeout=120,
    )

    # Sample timestamps per scene (or evenly spaced fallback)
    if len(cuts) >= 2:
        bounds = [0.0, *cuts, duration]
        samples = [round((bounds[i] + bounds[i + 1]) * 0.5, 3) for i in range(len(bounds) - 1)]
    else:
        count = min(max_scenes, max(3, int(round(duration / 3.0))))
        samples = [round(((i + 0.5) / count) * duration, 3) for i in range(count)]

    keyframes: list[str] = []
    for idx, ts in enumerate(samples[:max_scenes], 1):
        kf = key_dir / f"scene_{idx:02d}_t{ts:.2f}s.png"
        r = _run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-ss",
                str(ts),
                "-i",
                str(input_path),
                "-frames:v",
                "1",
                str(kf),
            ],
            timeout=30,
        )
        if r.returncode == 0 and kf.is_file():
            keyframes.append(str(kf))

    report = {
        "probe": info,
        "contact_sheet": str(sheet_path) if sheet_path.is_file() else None,
        "keyframes": keyframes,
    }
    (out_dir / "reference_probe.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return report


def ab_compare(ref_path: Path, gen_path: Path, out_path: Path, height: int = 960) -> dict[str, Any]:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    filt = (
        f"[0:v]scale=-2:{height},pad=iw+12:{height}:0:0:color=#222834[left];"
        f"[1:v]scale=-2:{height}[right];"
        "[left][right]hstack=inputs=2"
    )
    r = _run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(ref_path),
            "-i",
            str(gen_path),
            "-filter_complex",
            filt,
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(out_path),
        ],
        timeout=60,
    )
    if r.returncode != 0:
        raise RuntimeError(f"FFmpeg hstack failed: {(r.stderr or r.stdout).strip()[:300]}")

    # Compute numeric SSIM at matched height for objective numbers-before-eyes audit
    ssim_res = _run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(ref_path),
            "-i",
            str(gen_path),
            "-filter_complex",
            f"[0:v]scale=360:{height}[r];[1:v]scale=360:{height}[g];[r][g]ssim",
            "-f",
            "null",
            "-",
        ],
        timeout=60,
    )
    m = re.search(r"All:([0-9.]+)", ssim_res.stderr or "")
    return {
        "output": str(out_path),
        "ssim": round(float(m.group(1)), 4) if m else None,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="STUDIO local zero-token media prep & QA CLI.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_probe = sub.add_parser("probe", help="Compact JSON technical probe (+ optional loudness & scene cuts).")
    p_probe.add_argument("input")
    p_probe.add_argument("--loudness", action="store_true")
    p_probe.add_argument("--cuts", action="store_true")

    p_tt = sub.add_parser("tiktok", help="Export clean TikTok HD 60fps anti-burik MP4 + verified JSON.")
    p_tt.add_argument("input")
    p_tt.add_argument("output")
    p_tt.add_argument("--preset", default="slow")
    p_tt.add_argument("--crf", type=int, default=15)
    p_tt.add_argument("--no-sharpen", action="store_true")

    p_exp = sub.add_parser("export", help="Export platform-matched MP4 (tiktok|reels|shorts|yt-1080|yt-1440|yt-4k).")
    p_exp.add_argument("input")
    p_exp.add_argument("output")
    p_exp.add_argument("--platform", choices=sorted(PLATFORM_PRESETS.keys()), default="tiktok")
    p_exp.add_argument("--preset", default="slow")
    p_exp.add_argument("--crf", type=int, default=15)
    p_exp.add_argument("--no-sharpen", action="store_true")

    p_dis = sub.add_parser("dissect", help="One-shot reference video probe, contact sheet, and keyframes.")
    p_dis.add_argument("input")
    p_dis.add_argument("--outdir", default="./ref_audit")
    p_dis.add_argument("--max-scenes", type=int, default=8)

    p_ab = sub.add_parser("ab-compare", help="Stitch side-by-side [REF | GEN] parity sheet + SSIM score.")
    p_ab.add_argument("ref")
    p_ab.add_argument("gen")
    p_ab.add_argument("output")
    p_ab.add_argument("--height", type=int, default=960)

    args = parser.parse_args()
    if args.cmd == "probe":
        out = probe_media(Path(args.input), with_loudness=args.loudness, with_cuts=args.cuts)
    elif args.cmd == "tiktok":
        out = export_tiktok_hd(
            Path(args.input),
            Path(args.output),
            preset=args.preset,
            crf=args.crf,
            sharpen=not args.no_sharpen,
        )
    elif args.cmd == "export":
        out = export_platform(
            Path(args.input),
            Path(args.output),
            platform=args.platform,
            preset=args.preset,
            crf=args.crf,
            sharpen=not args.no_sharpen,
        )
    elif args.cmd == "dissect":
        out = dissect_reference(Path(args.input), Path(args.outdir), max_scenes=args.max_scenes)
    elif args.cmd == "ab-compare":
        out = ab_compare(Path(args.ref), Path(args.gen), Path(args.output), height=args.height)
    else:
        return 2

    print(json.dumps(out, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
