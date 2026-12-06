#!/usr/bin/env python3
"""
Pixel-Diff, Optical-Flow & Red-Cyan Anaglyph Audit Tool.

Compares a candidate video/frame-dir against a reference video/frame-dir and
generates:
  - Red-Cyan Anaglyph contact sheets (R=REF, C=OURS, White=pixel-locked)
  - 2x4 Zoomed 3D & transition anaglyph audit sheet
  - JSON report with global & per-shot SSIM, PSNR, MAE(T/M/B), EdgeIoU,
    PixFlowCos (Farneback), MagRatio, mean_jerk, max_jerk, static, frozen_vs_ref.

Usage:
  python pixel_anaglyph_audit.py --ref reference.mp4 --cand candidate.mp4 --out-dir ./parity --gate
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from skimage.metrics import structural_similarity as ssim


def load_frames_from_video(path: Path, max_frames: int = 0, target_size: Optional[Tuple[int, int]] = None) -> List[np.ndarray]:
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise FileNotFoundError(f"Cannot open video: {path}")
    frames: List[np.ndarray] = []
    while True:
        if max_frames > 0 and len(frames) >= max_frames:
            break
        ok, frame = cap.read()
        if not ok:
            break
        if target_size is not None and (frame.shape[1], frame.shape[0]) != target_size:
            frame = cv2.resize(frame, target_size, interpolation=cv2.INTER_AREA)
        frames.append(frame)
    cap.release()
    if not frames:
        raise RuntimeError(f"Video {path} yielded 0 frames")
    return frames


def load_frames_from_dir(path: Path, max_frames: int = 0, target_size: Optional[Tuple[int, int]] = None) -> List[np.ndarray]:
    if not path.is_dir():
        raise FileNotFoundError(f"Directory not found: {path}")
    files = sorted([p for p in path.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg")])
    if not files:
        raise RuntimeError(f"Directory {path} has no PNG/JPG images")
    if max_frames > 0:
        files = files[:max_frames]
    frames: List[np.ndarray] = []
    for fp in files:
        im = cv2.imread(str(fp), cv2.IMREAD_COLOR)
        if im is None:
            continue
        if target_size is not None and (im.shape[1], im.shape[0]) != target_size:
            im = cv2.resize(im, target_size, interpolation=cv2.INTER_AREA)
        frames.append(im)
    if not frames:
        raise RuntimeError(f"Directory {path} yielded 0 readable frames")
    return frames


def make_anaglyph(ref_bgr: np.ndarray, cand_bgr: np.ndarray) -> np.ndarray:
    """R=REF, C(G+B)=OURS -> White/Neutral when pixel-locked."""
    rg = cv2.cvtColor(ref_bgr, cv2.COLOR_BGR2GRAY)
    cg = cv2.cvtColor(cand_bgr, cv2.COLOR_BGR2GRAY)
    return cv2.merge([cg, cg, rg])


def compute_edge_iou(ref_gray_540: np.ndarray, cand_gray_540: np.ndarray) -> float:
    e_ref = cv2.Canny(ref_gray_540, 60, 160)
    e_cand = cv2.Canny(cand_gray_540, 60, 160)
    kern = np.ones((5, 5), dtype=np.uint8)
    d_ref = cv2.dilate(e_ref, kern) > 0
    d_cand = cv2.dilate(e_cand, kern) > 0
    inter = int(np.sum(d_ref & d_cand))
    union = int(np.sum(d_ref | d_cand))
    if union == 0:
        return 1.0
    return float(inter / union)


def compute_pixflow_metrics(
    ref_g0: np.ndarray, ref_g1: np.ndarray,
    cand_g0: np.ndarray, cand_g1: np.ndarray,
) -> Tuple[float, float, bool]:
    """Compute pixel-wise Farneback optical flow directional cosine & magnitude ratio."""
    f_ref = cv2.calcOpticalFlowFarneback(ref_g0, ref_g1, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    f_cand = cv2.calcOpticalFlowFarneback(cand_g0, cand_g1, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    mr = np.hypot(f_ref[..., 0], f_ref[..., 1])
    mc = np.hypot(f_cand[..., 0], f_cand[..., 1])

    mean_mr = float(np.mean(mr))
    mean_mc = float(np.mean(mc))
    mag_ratio = mean_mc / max(mean_mr, 1e-4)

    mask = (mr >= 0.40) | (mc >= 0.40)
    if int(np.sum(mask)) < 24:
        return 1.0, 1.0 if (mean_mr < 0.15 and mean_mc < 0.15) else mag_ratio, False

    rx, ry = f_ref[..., 0][mask], f_ref[..., 1][mask]
    cx, cy = f_cand[..., 0][mask], f_cand[..., 1][mask]
    dot = rx * cx + ry * cy
    denom = np.sqrt(rx * rx + ry * ry) * np.sqrt(cx * cx + cy * cy) + 1e-6
    cos_px = dot / denom
    w = mr[mask] + mc[mask]
    wsum = float(np.sum(w))
    if wsum <= 1e-6:
        return 1.0, mag_ratio, False
    return float(np.sum(cos_px * w) / wsum), mag_ratio, True


def parse_cuts(shots_arg: Optional[str], n_frames: int) -> List[int]:
    if not shots_arg:
        step = max(1, n_frames // 8)
        cuts = list(range(0, n_frames, step))
        if cuts[-1] != n_frames:
            cuts.append(n_frames)
        return cuts

    p = Path(shots_arg)
    if p.exists() and p.is_file():
        data = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(data, list) and all(isinstance(x, int) for x in data):
            cuts = sorted(set(data))
        else:
            raise ValueError(f"Expected JSON list of cut frame integers in {p}")
    else:
        cuts = sorted(set(int(x.strip()) for x in shots_arg.split(",") if x.strip()))

    if cuts[0] != 0:
        cuts.insert(0, 0)
    if cuts[-1] < n_frames:
        cuts.append(n_frames)
    return cuts


def shot_for_frame(f: int, cuts: List[int]) -> int:
    for i in range(len(cuts) - 1):
        if cuts[i] <= f < cuts[i + 1]:
            return i
    return max(0, len(cuts) - 2)


def render_anaglyph_grid(
    items: List[Tuple[int, int]],
    ref_frames: List[np.ndarray],
    cand_frames: List[np.ndarray],
    edge_ious: List[float],
    ssims_270: List[float],
    out_path: Path,
    cols: int = 4,
    tile_sz: int = 440,
) -> None:
    hdr_h = 30
    pad = 4
    cell_w = tile_sz
    cell_h = tile_sz + hdr_h
    rows = max(1, (len(items) + cols - 1) // cols)
    canvas = np.full((rows * (cell_h + pad) + pad, cols * (cell_w + pad) + pad, 3), 14, dtype=np.uint8)

    for idx, (si, fidx) in enumerate(items):
        r, c = divmod(idx, cols)
        x0 = pad + c * (cell_w + pad)
        y0 = pad + r * (cell_h + pad)
        ana = make_anaglyph(ref_frames[fidx], cand_frames[fidx])
        tile = cv2.resize(ana, (tile_sz, tile_sz), interpolation=cv2.INTER_AREA)
        canvas[y0:y0 + hdr_h, x0:x0 + cell_w] = (18, 18, 22)
        canvas[y0 + hdr_h:y0 + hdr_h + tile_sz, x0:x0 + cell_w] = tile
        e_iou = edge_ious[fidx]
        sv = ssims_270[fidx]
        lbl = f"s{si:02d} f{fidx:03d} | EIoU={e_iou:.2f} SSIM={sv:.2f} (R=ref C=ours)"
        col = (80, 235, 120) if e_iou >= 0.45 else ((0, 210, 255) if e_iou >= 0.25 else (60, 80, 255))
        cv2.putText(canvas, lbl, (x0 + 8, y0 + 21), cv2.FONT_HERSHEY_SIMPLEX, 0.45, col, 1, cv2.LINE_AA)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), canvas, [cv2.IMWRITE_JPEG_QUALITY, 92])


def render_zoom_audit_sheet(
    zoom_items: List[Tuple[int, int, str]],
    ref_frames: List[np.ndarray],
    cand_frames: List[np.ndarray],
    edge_ious: List[float],
    ssims_270: List[float],
    out_path: Path,
) -> None:
    cols = 4
    rows = max(1, (len(zoom_items) + cols - 1) // cols)
    tile_w, tile_h = 520, 520
    hdr_h, pad = 34, 6
    canvas = np.full((rows * (tile_h + hdr_h + pad) + pad, cols * (tile_w + pad) + pad, 3), 12, dtype=np.uint8)
    fh, fw = ref_frames[0].shape[:2]

    for idx, (si, fidx, desc) in enumerate(zoom_items):
        r, c = divmod(idx, cols)
        x0 = pad + c * (tile_w + pad)
        y0 = pad + r * (tile_h + hdr_h + pad)
        ana_full = make_anaglyph(ref_frames[fidx], cand_frames[fidx])
        tile = cv2.resize(ana_full, (tile_w, tile_h), interpolation=cv2.INTER_AREA)

        cx, cy = fw // 2, fh // 2
        crop = ana_full[max(0, cy - 90):min(fh, cy + 90), max(0, cx - 90):min(fw, cx + 90)]
        inset = cv2.resize(crop, (170, 170), interpolation=cv2.INTER_NEAREST)
        tile[tile_h - 176:tile_h - 6, tile_w - 176:tile_w - 6] = inset
        cv2.rectangle(tile, (tile_w - 176, tile_h - 176), (tile_w - 6, tile_h - 6), (255, 255, 255), 1)

        canvas[y0:y0 + hdr_h, x0:x0 + tile_w] = (18, 18, 24)
        canvas[y0 + hdr_h:y0 + hdr_h + tile_h, x0:x0 + tile_w] = tile
        e_iou = edge_ious[fidx]
        sv = ssims_270[fidx]
        lbl = f"{desc} | s{si:02d} f{fidx:03d} EIoU={e_iou:.2f} S={sv:.2f}"
        col = (80, 235, 120) if e_iou >= 0.45 else ((0, 210, 255) if e_iou >= 0.25 else (60, 80, 255))
        cv2.putText(canvas, lbl, (x0 + 8, y0 + 23), cv2.FONT_HERSHEY_SIMPLEX, 0.48, col, 1, cv2.LINE_AA)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), canvas, [cv2.IMWRITE_JPEG_QUALITY, 92])


def run_audit(
    cand_frames: List[np.ndarray],
    ref_frames: List[np.ndarray],
    cuts: List[int],
    zoom_frames: Optional[List[int]],
    out_dir: Path,
    source_label: str,
) -> Dict[str, Any]:
    t0 = time.perf_counter()
    n = min(len(cand_frames), len(ref_frames))
    cuts = [c for c in cuts if c < n] + [n]
    if cuts[0] != 0:
        cuts.insert(0, 0)

    ssims_270: List[float] = []
    ssims_180: List[float] = []
    psnrs: List[float] = []
    mae_t, mae_m, mae_b = [], [], []
    edge_ious: List[float] = []
    ref_g180, cand_g180 = [], []
    ref_g270, cand_g270 = [], []

    for i in range(n):
        c_bgr, r_bgr = cand_frames[i], ref_frames[i]
        c_270 = cv2.resize(c_bgr, (270, 270), interpolation=cv2.INTER_AREA)
        r_270 = cv2.resize(r_bgr, (270, 270), interpolation=cv2.INTER_AREA)
        cand_g270.append(cv2.cvtColor(c_270, cv2.COLOR_BGR2GRAY))
        ref_g270.append(cv2.cvtColor(r_270, cv2.COLOR_BGR2GRAY))

        c_180g = cv2.cvtColor(cv2.resize(c_bgr, (180, 180), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        r_180g = cv2.cvtColor(cv2.resize(r_bgr, (180, 180), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        cand_g180.append(c_180g)
        ref_g180.append(r_180g)

        ssims_270.append(float(ssim(r_270, c_270, channel_axis=2, data_range=255)))
        ssims_180.append(float(ssim(r_180g, c_180g, data_range=255)))

        diff_270 = c_270.astype(np.float32) - r_270.astype(np.float32)
        mse = float(np.mean(diff_270 * diff_270))
        psnrs.append(float(10.0 * np.log10((255.0 * 255.0) / max(mse, 1e-6))))

        abs_d = np.abs(diff_270)
        mae_t.append(float(np.mean(abs_d[:90])))
        mae_m.append(float(np.mean(abs_d[90:180])))
        mae_b.append(float(np.mean(abs_d[180:])))

        c_540g = cv2.cvtColor(cv2.resize(c_bgr, (540, 540), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        r_540g = cv2.cvtColor(cv2.resize(r_bgr, (540, 540), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        edge_ious.append(compute_edge_iou(r_540g, c_540g))

    cand_diffs = np.zeros(max(1, n - 1), dtype=np.float32)
    ref_diffs = np.zeros(max(1, n - 1), dtype=np.float32)
    pix_flow_cos = np.ones(max(1, n - 1), dtype=np.float32)
    mag_ratios = np.ones(max(1, n - 1), dtype=np.float32)
    flow_active = np.zeros(max(1, n - 1), dtype=bool)

    for i in range(n - 1):
        cand_diffs[i] = float(np.mean(np.abs(cand_g180[i + 1].astype(np.float32) - cand_g180[i].astype(np.float32))))
        ref_diffs[i] = float(np.mean(np.abs(ref_g180[i + 1].astype(np.float32) - ref_g180[i].astype(np.float32))))
        cos_v, mr_v, active = compute_pixflow_metrics(ref_g270[i], ref_g270[i + 1], cand_g270[i], cand_g270[i + 1])
        pix_flow_cos[i] = cos_v
        mag_ratios[i] = mr_v
        flow_active[i] = active

    cand_jerks = np.abs(np.diff(cand_diffs)) if len(cand_diffs) > 1 else np.array([0.0])
    ref_jerks = np.abs(np.diff(ref_diffs)) if len(ref_diffs) > 1 else np.array([0.0])
    frozen_vs_ref = int(np.sum((ref_diffs >= 1.00) & (cand_diffs < 0.50)))
    cand_static = int(np.sum(cand_diffs < 0.50))
    ref_static = int(np.sum(ref_diffs < 0.50))

    per_shot: Dict[str, Dict[str, Any]] = {}
    rep_items: List[Tuple[int, int]] = []
    for si in range(len(cuts) - 1):
        a, b = cuts[si], min(n, cuts[si + 1])
        if b <= a:
            continue
        key = f"s{si:02d}"
        rep_items.append((si, a))
        if b - a > 4:
            rep_items.append((si, (a + b) // 2))
        d_a, d_b = a, max(a, b - 1)
        act_sl = flow_active[d_a:d_b]
        cos_sl = pix_flow_cos[d_a:d_b][act_sl] if np.any(act_sl) else pix_flow_cos[d_a:d_b]
        mag_sl = mag_ratios[d_a:d_b][act_sl] if np.any(act_sl) else mag_ratios[d_a:d_b]
        j_a, j_b = a, max(a, min(len(cand_jerks), b - 2))
        cj = cand_jerks[j_a:j_b] if j_b > j_a else np.array([0.0])
        rj = ref_jerks[j_a:j_b] if j_b > j_a else np.array([0.0])
        per_shot[key] = {
            "range": [a, b - 1],
            "ssim_270": round(float(np.mean(ssims_270[a:b])), 4),
            "ssim_180": round(float(np.mean(ssims_180[a:b])), 4),
            "psnr": round(float(np.mean(psnrs[a:b])), 2),
            "mae_tmb": [
                round(float(np.mean(mae_t[a:b])), 2),
                round(float(np.mean(mae_m[a:b])), 2),
                round(float(np.mean(mae_b[a:b])), 2),
            ],
            "edge_iou": round(float(np.mean(edge_ious[a:b])), 4),
            "pix_flow_cos": round(float(np.mean(cos_sl)) if len(cos_sl) else 1.0, 4),
            "mag_ratio": round(float(np.median(mag_sl)) if len(mag_sl) else 1.0, 3),
            "mean_jerk": round(float(np.mean(cj)), 2),
            "ref_jerk": round(float(np.mean(rj)), 2),
            "static": int(np.sum(cand_diffs[d_a:d_b] < 0.50)),
        }

    mid = len(rep_items) // 2
    p1_path = out_dir / "anaglyph_part1.jpg"
    p2_path = out_dir / "anaglyph_part2.jpg"
    zoom_path = out_dir / "anaglyph_3d_zoom.jpg"
    render_anaglyph_grid(rep_items[:max(1, mid)], ref_frames, cand_frames, edge_ious, ssims_270, p1_path)
    if rep_items[mid:]:
        render_anaglyph_grid(rep_items[mid:], ref_frames, cand_frames, edge_ious, ssims_270, p2_path)

    if zoom_frames:
        z_indices = [max(0, min(n - 1, f)) for f in zoom_frames]
    else:
        worst_idx = np.argsort(np.array(edge_ious))[:8]
        z_indices = sorted(int(i) for i in worst_idx)
    zoom_items = [(shot_for_frame(f, cuts), f, "Audit") for f in z_indices]
    render_zoom_audit_sheet(zoom_items, ref_frames, cand_frames, edge_ious, ssims_270, zoom_path)

    global_cos = float(np.mean(pix_flow_cos[flow_active])) if np.any(flow_active) else 1.0
    global_mag_ratio = float(np.median(mag_ratios[flow_active])) if np.any(flow_active) else 1.0
    max_j_idx = int(np.argmax(cand_jerks))

    report: Dict[str, Any] = {
        "source": source_label,
        "frames": n,
        "elapsed_sec": round(time.perf_counter() - t0, 2),
        "ssim_270": round(float(np.mean(ssims_270)), 4),
        "ssim_180": round(float(np.mean(ssims_180)), 4),
        "psnr": round(float(np.mean(psnrs)), 2),
        "mae_tmb": [
            round(float(np.mean(mae_t)), 2),
            round(float(np.mean(mae_m)), 2),
            round(float(np.mean(mae_b)), 2),
        ],
        "edge_iou": round(float(np.mean(edge_ious)), 4),
        "pix_flow_cos": round(global_cos, 4),
        "mag_ratio": round(global_mag_ratio, 3),
        "mean_jerk": round(float(np.mean(cand_jerks)), 2),
        "ref_mean_jerk": round(float(np.mean(ref_jerks)), 2),
        "max_jerk": round(float(cand_jerks[max_j_idx]), 2),
        "max_jerk_frame": max_j_idx + 2,
        "static": cand_static,
        "ref_static": ref_static,
        "frozen_vs_ref": frozen_vs_ref,
        "per_shot": per_shot,
        "sheets": {
            "anaglyph_part1": str(p1_path),
            "anaglyph_part2": str(p2_path) if rep_items[mid:] else None,
            "anaglyph_3d_zoom": str(zoom_path),
        },
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "pixel_audit_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


def check_gate(report: Dict[str, Any], args: argparse.Namespace) -> List[str]:
    failures: List[str] = []
    if report["edge_iou"] < args.min_edge_iou:
        failures.append(f"Global EdgeIoU {report['edge_iou']:.4f} < {args.min_edge_iou}")
    if report["pix_flow_cos"] < args.min_flow_cos:
        failures.append(f"Global PixFlowCos {report['pix_flow_cos']:+.4f} < {args.min_flow_cos:+.2f}")
    if report["ssim_180"] < args.min_ssim180:
        failures.append(f"SSIM(180) {report['ssim_180']:.4f} < {args.min_ssim180}")
    if report["ssim_270"] < args.min_ssim270:
        failures.append(f"SSIM(270) {report['ssim_270']:.4f} < {args.min_ssim270}")
    if report["mean_jerk"] > args.max_mean_jerk:
        failures.append(f"mean_jerk {report['mean_jerk']:.2f} > {args.max_mean_jerk}")
    if report["max_jerk"] > args.max_jerk:
        failures.append(f"max_jerk {report['max_jerk']:.2f} > {args.max_jerk}")
    if report["static"] > args.max_static:
        failures.append(f"static {report['static']} > {args.max_static}")
    if report["frozen_vs_ref"] > args.max_frozen:
        failures.append(f"frozen_vs_ref {report['frozen_vs_ref']} > {args.max_frozen}")
    return failures


def main() -> int:
    ap = argparse.ArgumentParser(description="Pixel-Diff, Optical-Flow & Red-Cyan Anaglyph Audit")
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--cand", type=str, help="Candidate MP4 path")
    src.add_argument("--cand-dir", type=str, help="Candidate frame directory")
    ap.add_argument("--ref", required=True, type=str, help="Reference MP4 or frame directory")
    ap.add_argument("--shots", type=str, default=None, help="Comma-separated cut frames or JSON list of cut ints")
    ap.add_argument("--zoom-frames", type=str, default=None, help="Comma-separated frame indices for 2x4 zoom sheet")
    ap.add_argument("--out", "--out-dir", dest="out_dir", type=str, default="pixel_audit_out", help="Output directory")
    ap.add_argument("--max-frames", type=int, default=0, help="Max frames to evaluate (0 = all)")
    ap.add_argument("--gate", action="store_true", help="Exit non-zero if quality gates fail")
    ap.add_argument("--min-edge-iou", type=float, default=0.24, help="Gate min global EdgeIoU (default: 0.24)")
    ap.add_argument("--min-flow-cos", type=float, default=0.48, help="Gate min global PixFlowCos (default: 0.48)")
    ap.add_argument("--min-ssim180", type=float, default=0.50, help="Gate min SSIM(180) (default: 0.50)")
    ap.add_argument("--min-ssim270", type=float, default=0.55, help="Gate min SSIM(270) (default: 0.55)")
    ap.add_argument("--max-mean-jerk", type=float, default=3.30, help="Gate max mean_jerk (default: 3.30)")
    ap.add_argument("--max-jerk", type=float, default=45.0, help="Gate max max_jerk (default: 45.0)")
    ap.add_argument("--max-static", type=int, default=36, help="Gate max static frames (default: 36)")
    ap.add_argument("--max-frozen", type=int, default=3, help="Gate max frozen_vs_ref frames (default: 3)")
    ap.add_argument("--json", action="store_true", help="Print compact JSON summary")
    args = ap.parse_args()

    ref_p = Path(args.ref)
    ref_frames = load_frames_from_dir(ref_p, args.max_frames) if ref_p.is_dir() else load_frames_from_video(ref_p, args.max_frames)
    target_sz = (ref_frames[0].shape[1], ref_frames[0].shape[0])

    if args.cand:
        cand_p = Path(args.cand)
        cand_frames = load_frames_from_video(cand_p, args.max_frames, target_size=target_sz)
    else:
        cand_p = Path(args.cand_dir)
        cand_frames = load_frames_from_dir(cand_p, args.max_frames, target_size=target_sz)

    n = min(len(ref_frames), len(cand_frames))
    cuts = parse_cuts(args.shots, n)
    zoom_frames = [int(x.strip()) for x in args.zoom_frames.split(",") if x.strip()] if args.zoom_frames else None

    report = run_audit(cand_frames, ref_frames, cuts, zoom_frames, Path(args.out_dir), cand_p.name)

    if args.json:
        print(json.dumps({k: v for k, v in report.items() if k != "per_shot"}))
    else:
        print(
            f"=== PIXEL AUDIT ({report['source']}) in {report['elapsed_sec']:.1f}s ===\n"
            f"GLOBAL: SSIM270={report['ssim_270']:.4f} SSIM180={report['ssim_180']:.4f} "
            f"PSNR={report['psnr']:.2f}dB MAE(T/M/B)={report['mae_tmb']}\n"
            f"PIXEL : EdgeIoU={report['edge_iou']:.4f} PixFlowCos={report['pix_flow_cos']:+.4f} "
            f"MagRatio={report['mag_ratio']:.3f}x\n"
            f"MOTION: mean_jerk={report['mean_jerk']:.2f} (ref {report['ref_mean_jerk']:.2f}) "
            f"max_jerk={report['max_jerk']:.2f}@f{report['max_jerk_frame']:03d} "
            f"static={report['static']} (ref {report['ref_static']}) frozen={report['frozen_vs_ref']}"
        )

    if args.gate:
        failures = check_gate(report, args)
        if failures:
            print("GATE FAILURES:")
            for f in failures:
                print("  -", f)
            return 1
        print("GATE: ALL TARGETS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
