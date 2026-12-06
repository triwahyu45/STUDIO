#!/usr/bin/env python3
"""
Homography + Chromium CSS-3D Forward-Projection Pose Solver.

Uses OpenCV (SIFT + findHomography RANSAC, anchor + adjacent chaining fallback)
and SciPy (least_squares in exact Chromium CSS perspective(P) convention:
translate3d(tx,ty,tz) rotateX(rx) rotateY(ry) rotateZ(rz) scale(s)).

Outputs:
  - motion_data.js (window.MOTION_DATA = { ... }) or pure JSON (--json-only)
  - pose_solver_report.json

Usage:
  python homography_css3d_solver.py --ref reference.mp4 --shots s00:0:20:10:full3d,s01:21:55:30:2d_rot_scale --perspective 1200 --out motion_data.js --verify
"""
from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.optimize import least_squares
from scipy.signal import savgol_filter


# =====================================================================
# 1. Exact Chromium CSS-3D Forward Projection
# =====================================================================

def css_rot_x(deg: float) -> np.ndarray:
    r = math.radians(deg)
    c, s = math.cos(r), math.sin(r)
    return np.array([[1.0, 0.0, 0.0], [0.0, c, -s], [0.0, s, c]], dtype=np.float64)


def css_rot_y(deg: float) -> np.ndarray:
    r = math.radians(deg)
    c, s = math.cos(r), math.sin(r)
    return np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]], dtype=np.float64)


def css_rot_z(deg: float) -> np.ndarray:
    r = math.radians(deg)
    c, s = math.cos(r), math.sin(r)
    return np.array([[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)


def project_css3d(
    pts_xy: np.ndarray,
    params: Tuple[float, float, float, float, float, float, float],
    persp: float = 1200.0,
    origin: Tuple[float, float] = (540.0, 540.0),
    persp_origin: Tuple[float, float] = (540.0, 540.0),
) -> np.ndarray:
    """
    Exact Chromium CSS forward projection for:
      perspective(persp) translate3d(tx,ty,tz) rotateX(rx) rotateY(ry) rotateZ(rz) scale(s)
    with transform-origin=origin and perspective-origin=persp_origin.
    """
    tx, ty, tz, rx, ry, rz, sc = params
    ox, oy = origin
    px, py = persp_origin

    dx = (pts_xy[:, 0] - ox) * sc
    dy = (pts_xy[:, 1] - oy) * sc
    pts3 = np.stack([dx, dy, np.zeros_like(dx)], axis=1)

    R = css_rot_x(rx) @ css_rot_y(ry) @ css_rot_z(rz)
    world = pts3 @ R.T
    world[:, 0] += ox + tx
    world[:, 1] += oy + ty
    world[:, 2] += tz

    w = np.maximum(1e-3, 1.0 - world[:, 2] / persp)
    u = px + (world[:, 0] - px) / w
    v = py + (world[:, 1] - py) / w
    return np.stack([u, v], axis=1)


def homography_from_css3d(
    params: Tuple[float, float, float, float, float, float, float],
    width: int = 1080,
    height: int = 1080,
    persp: float = 1200.0,
    origin: Optional[Tuple[float, float]] = None,
    persp_origin: Optional[Tuple[float, float]] = None,
) -> np.ndarray:
    """Compute exact 3x3 planar homography of z=0 plane under CSS 3D transform."""
    ox_oy = origin or (width * 0.5, height * 0.5)
    px_py = persp_origin or ox_oy
    src = np.array(
        [[0.0, 0.0], [float(width), 0.0], [float(width), float(height)], [0.0, float(height)]],
        dtype=np.float64,
    )
    dst = project_css3d(src, params, persp=persp, origin=ox_oy, persp_origin=px_py)
    H, _ = cv2.findHomography(src.astype(np.float32), dst.astype(np.float32), 0)
    return H


def decompose_css3d_from_corresp(
    pts_src: np.ndarray,
    pts_dst: np.ndarray,
    init_params: Tuple[float, float, float, float, float, float, float] = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0),
    persp: float = 1200.0,
    origin: Tuple[float, float] = (540.0, 540.0),
    persp_origin: Tuple[float, float] = (540.0, 540.0),
    mode: str = "full3d",
) -> Tuple[Tuple[float, float, float, float, float, float, float], float]:
    """
    Fit CSS 3D transform parameters to 2D point correspondences via SciPy least_squares.
    mode: 'full3d' (7-DOF), '2d_rot_scale' (tx,ty,rz,s), '2d_pan' (tx,ty).
    Returns (params_7tuple, rmse_px).
    """
    if len(pts_src) < 4:
        return init_params, 999.0

    if mode == "2d_pan":
        x0 = np.array([init_params[0], init_params[1]], dtype=np.float64)

        def res_fn(x):
            p = (x[0], x[1], 0.0, 0.0, 0.0, 0.0, 1.0)
            return (project_css3d(pts_src, p, persp, origin, persp_origin) - pts_dst).ravel()

        sol = least_squares(res_fn, x0, loss="soft_l1", f_scale=2.0, max_nfev=120)
        p_out = (float(sol.x[0]), float(sol.x[1]), 0.0, 0.0, 0.0, 0.0, 1.0)
    elif mode == "2d_rot_scale":
        x0 = np.array([init_params[0], init_params[1], init_params[5], init_params[6]], dtype=np.float64)
        lb = np.array([-2500.0, -2500.0, -180.0, 0.05])
        ub = np.array([2500.0, 2500.0, 180.0, 12.0])
        x0 = np.clip(x0, lb + 1e-4, ub - 1e-4)

        def res_fn(x):
            p = (x[0], x[1], 0.0, 0.0, 0.0, x[2], x[3])
            return (project_css3d(pts_src, p, persp, origin, persp_origin) - pts_dst).ravel()

        sol = least_squares(res_fn, x0, bounds=(lb, ub), loss="soft_l1", f_scale=2.0, max_nfev=160)
        p_out = (float(sol.x[0]), float(sol.x[1]), 0.0, 0.0, 0.0, float(sol.x[2]), float(sol.x[3]))
    else:
        x0 = np.array(init_params, dtype=np.float64)
        lb = np.array([-2500.0, -2500.0, -900.0, -75.0, -75.0, -180.0, 0.05])
        ub = np.array([2500.0, 2500.0, 900.0, 75.0, 75.0, 180.0, 12.0])
        x0 = np.clip(x0, lb + 1e-4, ub - 1e-4)

        def res_fn(x):
            return (project_css3d(pts_src, tuple(x), persp, origin, persp_origin) - pts_dst).ravel()

        sol = least_squares(res_fn, x0, bounds=(lb, ub), loss="soft_l1", f_scale=2.0, max_nfev=220)
        p_out = tuple(float(v) for v in sol.x)  # type: ignore

    pred = project_css3d(pts_src, p_out, persp, origin, persp_origin)
    err = np.sqrt(np.mean(np.sum((pred - pts_dst) ** 2, axis=1)))
    return p_out, float(err)


# =====================================================================
# 2. OpenCV SIFT + RANSAC Homography Tracker (Anchor + Adjacent Fallback)
# =====================================================================

_SIFT = cv2.SIFT_create(nfeatures=1400, contrastThreshold=0.03, edgeThreshold=12)
_BF = cv2.BFMatcher(cv2.NORM_L2)


def extract_sift(gray: np.ndarray, mask: Optional[np.ndarray] = None):
    return _SIFT.detectAndCompute(gray, mask)


def match_homography(
    kp1, desc1, kp2, desc2, min_inliers: int = 12
) -> Tuple[Optional[np.ndarray], Optional[np.ndarray], Optional[np.ndarray], int]:
    if desc1 is None or desc2 is None or len(kp1) < min_inliers or len(kp2) < min_inliers:
        return None, None, None, 0
    raw = _BF.knnMatch(desc1, desc2, k=2)
    good = []
    for pair in raw:
        if len(pair) == 2 and pair[0].distance < 0.75 * pair[1].distance:
            good.append(pair[0])
    if len(good) < min_inliers:
        return None, None, None, 0

    src_pts = np.float64([kp1[m.queryIdx].pt for m in good])
    dst_pts = np.float64([kp2[m.trainIdx].pt for m in good])
    H, inl_mask = cv2.findHomography(src_pts, dst_pts, cv2.RANSAC, 3.0)
    if H is None or inl_mask is None:
        return None, None, None, 0
    inl = inl_mask.ravel().astype(bool)
    n_inl = int(np.sum(inl))
    if n_inl < min_inliers:
        return None, None, None, 0
    det = float(np.linalg.det(H[:2, :2]))
    if not (0.04 <= det <= 25.0):
        return None, None, None, 0
    return H, src_pts[inl], dst_pts[inl], n_inl


def solve_planar_sequence(
    grays: List[np.ndarray],
    f_start: int,
    f_end: int,
    f_anchor: int,
    mask: Optional[np.ndarray] = None,
    persp: float = 1200.0,
    origin: Optional[Tuple[float, float]] = None,
    persp_origin: Optional[Tuple[float, float]] = None,
    mode: str = "full3d",
    smooth_win: int = 5,
    crisp_frames: Tuple[int, ...] = (),
    max_reproj_err: float = 2.0,
) -> Dict[str, Any]:
    """
    Solve CSS-3D parameters for frames [f_start..f_end] relative to f_anchor.
    Uses direct anchor matching first, then adjacent chaining fallback,
    then PCHIP interpolation for any motion-blurred gaps.
    """
    h, w = grays[0].shape[:2]
    ox_oy = origin or (w * 0.5, h * 0.5)
    px_py = persp_origin or (w * 0.5, h * 0.5)

    feats: Dict[int, Tuple] = {}
    for f in range(f_start, f_end + 1):
        feats[f] = extract_sift(grays[f], mask)

    kp_a, desc_a = feats[f_anchor]
    H_map: Dict[int, np.ndarray] = {f_anchor: np.eye(3, dtype=np.float64)}
    pts_map: Dict[int, Tuple[np.ndarray, np.ndarray]] = {}
    status: Dict[int, str] = {f_anchor: "anchor"}

    # Pass 1: Direct anchor match
    for f in range(f_start, f_end + 1):
        if f == f_anchor:
            continue
        kp_f, desc_f = feats[f]
        H, ps, pd, n_inl = match_homography(kp_a, desc_a, kp_f, desc_f, min_inliers=12)
        if H is not None and ps is not None and pd is not None:
            H_map[f] = H
            pts_map[f] = (ps, pd)
            status[f] = f"anchor({n_inl})"

    # Pass 2: Adjacent chaining forward and backward from f_anchor
    gx, gy = np.meshgrid(
        np.linspace(w * 0.16, w * 0.84, 6),
        np.linspace(h * 0.16, h * 0.84, 6),
    )
    grid_src = np.stack([gx.ravel(), gy.ravel()], axis=1)

    for direction in (1, -1):
        rng = range(f_anchor + direction, f_end + 1 if direction > 0 else f_start - 1, direction)
        for f in rng:
            if f in H_map:
                continue
            f_prev = f - direction
            if f_prev not in H_map:
                continue
            kp_p, desc_p = feats[f_prev]
            kp_f, desc_f = feats[f]
            H_step, _, _, n_inl = match_homography(kp_p, desc_p, kp_f, desc_f, min_inliers=10)
            if H_step is not None:
                H_tot = H_step @ H_map[f_prev]
                det = float(np.linalg.det(H_tot[:2, :2]))
                if 0.04 <= det <= 25.0:
                    H_map[f] = H_tot
                    grid_dst = cv2.perspectiveTransform(grid_src.reshape(-1, 1, 2), H_tot).reshape(-1, 2)
                    pts_map[f] = (grid_src, grid_dst)
                    status[f] = f"chain({n_inl})"

    # Fit CSS-3D params for all solved frames
    raw_params: Dict[int, Tuple[float, ...]] = {f_anchor: (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0)}
    errs: Dict[int, float] = {f_anchor: 0.0}

    order = sorted(H_map.keys(), key=lambda x: abs(x - f_anchor))
    for f in order:
        if f == f_anchor:
            continue
        ps, pd = pts_map[f]
        nearest = min(raw_params.keys(), key=lambda k: abs(k - f))
        init_p = raw_params[nearest]
        p_fit, err_px = decompose_css3d_from_corresp(
            ps, pd, init_params=init_p, persp=persp, origin=ox_oy, persp_origin=px_py, mode=mode
        )
        if err_px > max_reproj_err:
            p_fit2, err_px2 = decompose_css3d_from_corresp(
                ps, pd, init_params=(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0),
                persp=persp, origin=ox_oy, persp_origin=px_py, mode=mode,
            )
            if err_px2 < err_px:
                p_fit, err_px = p_fit2, err_px2
        if err_px > max_reproj_err and len(ps) >= 12:
            pred = project_css3d(ps, p_fit, persp, ox_oy, px_py)
            pt_errs = np.sqrt(np.sum((pred - pd) ** 2, axis=1))
            keep_n = max(8, int(len(ps) * 0.65))
            keep_idx = np.argsort(pt_errs)[:keep_n]
            p_trim, err_trim = decompose_css3d_from_corresp(
                ps[keep_idx], pd[keep_idx], init_params=p_fit,
                persp=persp, origin=ox_oy, persp_origin=px_py, mode=mode,
            )
            if err_trim < err_px:
                p_fit, err_px = p_trim, err_trim
        if err_px <= max_reproj_err:
            raw_params[f] = p_fit
            errs[f] = err_px
        else:
            status[f] = f"blur_interp({err_px:.2f}px)"

    solved_fs = sorted(raw_params.keys())
    all_fs = list(range(f_start, f_end + 1))
    arr = np.zeros((len(all_fs), 7), dtype=np.float64)
    if len(solved_fs) >= 2:
        for dim in range(7):
            vals = np.array([raw_params[f][dim] for f in solved_fs], dtype=np.float64)
            interp = PchipInterpolator(np.array(solved_fs, dtype=np.float64), vals, extrapolate=True)
            arr[:, dim] = interp(np.array(all_fs, dtype=np.float64))
    else:
        for idx in range(len(all_fs)):
            arr[idx] = raw_params[solved_fs[0]]

    if smooth_win >= 5 and len(all_fs) >= smooth_win:
        sm = arr.copy()
        for dim in range(7):
            sm[:, dim] = savgol_filter(arr[:, dim], window_length=smooth_win, polyorder=2, mode="interp")
        for cf in set(crisp_frames) | {f_anchor}:
            if f_start <= cf <= f_end and cf in raw_params:
                sm[cf - f_start] = raw_params[cf]
        arr = sm

    non_blur_errs = [errs[f] for f in solved_fs if f != f_anchor and errs[f] < 50.0]
    max_err = max(non_blur_errs) if non_blur_errs else 0.0
    mean_err = float(np.mean(non_blur_errs)) if non_blur_errs else 0.0

    tracks = {
        "tx": [[int(f), round(float(arr[i, 0]), 2)] for i, f in enumerate(all_fs)],
        "ty": [[int(f), round(float(arr[i, 1]), 2)] for i, f in enumerate(all_fs)],
        "tz": [[int(f), round(float(arr[i, 2]), 2)] for i, f in enumerate(all_fs)],
        "rx": [[int(f), round(float(arr[i, 3]), 3)] for i, f in enumerate(all_fs)],
        "ry": [[int(f), round(float(arr[i, 4]), 3)] for i, f in enumerate(all_fs)],
        "rz": [[int(f), round(float(arr[i, 5]), 3)] for i, f in enumerate(all_fs)],
        "s":  [[int(f), round(float(arr[i, 6]), 4)] for i, f in enumerate(all_fs)],
    }

    return {
        "range": [f_start, f_end],
        "anchor": f_anchor,
        "origin": list(ox_oy),
        "persp": persp,
        "solved_count": len(solved_fs),
        "total_count": len(all_fs),
        "blur_interpolated": [f for f in all_fs if f not in solved_fs],
        "mean_reproj_err_px": round(mean_err, 3),
        "max_reproj_err_px": round(max_err, 3),
        "tracks": tracks,
    }


# =====================================================================
# 3. Optional 3D Card-Tumble Pose Fitting (Generalized Silhouette/Edge)
# =====================================================================

def build_rounded_tile(icon_path: Optional[Path], size: int, radius_ratio: float = 0.255) -> Tuple[np.ndarray, np.ndarray]:
    """Build a rounded tile (#FFFFFF ground) + optional sprite image."""
    tile = np.full((size, size, 3), 255, dtype=np.uint8)
    mask = np.zeros((size, size), dtype=np.uint8)
    rad = int(round(size * radius_ratio))
    cv2.rectangle(mask, (rad, 0), (size - rad, size), 255, -1)
    cv2.rectangle(mask, (0, rad), (size, size - rad), 255, -1)
    for cx, cy in ((rad, rad), (size - rad, rad), (rad, size - rad), (size - rad, size - rad)):
        cv2.circle(mask, (cx, cy), rad, 255, -1)

    if icon_path is not None and icon_path.exists():
        ic = cv2.imread(str(icon_path), cv2.IMREAD_UNCHANGED)
        if ic is not None:
            ic_rs = cv2.resize(ic, (size, size), interpolation=cv2.INTER_AREA)
            if ic_rs.ndim == 3 and ic_rs.shape[2] == 4:
                a = ic_rs[:, :, 3:4].astype(np.float32) / 255.0
                tile = np.clip(ic_rs[:, :, :3].astype(np.float32) * a + tile.astype(np.float32) * (1.0 - a), 0, 255).astype(np.uint8)
            else:
                tile = ic_rs[:, :, :3]
    return tile, (mask.astype(np.float32) / 255.0)


def fit_3d_card_pose(
    ref_frame: np.ndarray,
    spec: Dict[str, Any],
    icons_dir: Optional[Path] = None,
    persp: float = 1100.0,
) -> Dict[str, Any]:
    """
    Fit 3D card pose (cx, cy, z, rx, ry, rz) against a reference frame using
    CSS perspective(persp) forward projection + silhouette/luminance alignment.
    """
    fh, fw = ref_frame.shape[:2]
    s = float(spec["s"])
    icon_file = spec.get("file", "")
    icon_p = (icons_dir / icon_file) if (icons_dir and icon_file) else None
    tile_bgr, tile_alpha = build_rounded_tile(icon_p, int(s))
    tile_gray = cv2.cvtColor(tile_bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0

    cx0, cy0 = float(spec["init_cx"]), float(spec["init_cy"])
    pad = int(s * 0.95)
    x0, y0 = max(0, int(cx0 - pad)), max(0, int(cy0 - pad))
    x1, y1 = min(fw, int(cx0 + pad)), min(fh, int(cy0 + pad))
    ref_roi = ref_frame[y0:y1, x0:x1]
    ref_roi_g = cv2.cvtColor(ref_roi, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
    ref_sil = (ref_roi_g > 0.12).astype(np.float32)

    local_corners = np.array([[0.0, 0.0], [s, 0.0], [s, s], [0.0, s]], dtype=np.float32)
    is_dark_tile = bool(spec.get("dark_tile", False))
    persp_origin = (fw * 0.5, fh * 0.5)

    def eval_pose(vec: np.ndarray) -> np.ndarray:
        cx, cy, z, rx, ry, rz = vec
        tx, ty = cx - s * 0.5, cy - s * 0.5
        src_shifted = local_corners + np.array([tx, ty], dtype=np.float32)
        dst_pts = project_css3d(
            src_shifted, (0.0, 0.0, z, rx, ry, rz, 1.0),
            persp=persp, origin=(cx, cy), persp_origin=persp_origin,
        ).astype(np.float32)
        dst_roi = dst_pts - np.array([x0, y0], dtype=np.float32)
        M = cv2.getPerspectiveTransform(local_corners, dst_roi)
        rw, rh = x1 - x0, y1 - y0
        warped_a = cv2.warpPerspective(tile_alpha, M, (rw, rh), flags=cv2.INTER_LINEAR)
        warped_g = cv2.warpPerspective(tile_gray, M, (rw, rh), flags=cv2.INTER_LINEAR)
        if is_dark_tile:
            vis_tile = warped_a * warped_g
            res_int = (vis_tile - ref_roi_g).ravel() * 1.5
            res_sil = ((vis_tile > 0.15).astype(np.float32) - ref_sil).ravel() * 0.6
            return np.concatenate([res_int, res_sil])
        res_sil = (warped_a - ref_sil).ravel() * 1.4
        res_int = (warped_a * (warped_g - ref_roi_g)).ravel() * 0.7
        return np.concatenate([res_sil, res_int])

    rx0, ry0, rz0 = float(spec.get("init_rx", 0.0)), float(spec.get("init_ry", 0.0)), float(spec.get("init_rz", 0.0))
    candidates = [
        np.array([cx0, cy0, 0.0, rx0, ry0, rz0], dtype=np.float64),
        np.array([cx0, cy0, 0.0, 180.0 - rx0, -ry0, rz0], dtype=np.float64),
    ]
    lb = np.array([cx0 - 60, cy0 - 60, -80.0, -179.0, -75.0, -180.0])
    ub = np.array([cx0 + 60, cy0 + 60, 80.0, 179.0, 75.0, 180.0])

    best_sol = None
    best_cost = 1e18
    for init_v in candidates:
        init_v = np.clip(init_v, lb + 0.5, ub - 0.5)
        sol = least_squares(eval_pose, init_v, bounds=(lb, ub), diff_step=0.6, max_nfev=45)
        if sol.cost < best_cost:
            best_cost = float(sol.cost)
            best_sol = sol

    cx, cy, z, rx, ry, rz = [float(v) for v in best_sol.x]
    tx, ty = cx - s * 0.5, cy - s * 0.5
    src_shifted = local_corners + np.array([tx, ty], dtype=np.float32)
    dst_pts = project_css3d(
        src_shifted, (0.0, 0.0, z, rx, ry, rz, 1.0),
        persp=persp, origin=(cx, cy), persp_origin=persp_origin,
    ).astype(np.float32) - np.array([x0, y0], dtype=np.float32)
    M = cv2.getPerspectiveTransform(local_corners, dst_pts)
    warped_a_f = cv2.warpPerspective(tile_alpha, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
    if is_dark_tile:
        warped_g_f = cv2.warpPerspective(tile_gray, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
        warped_a = (warped_a_f * warped_g_f) > 0.14
    else:
        warped_a = warped_a_f > 0.35
    ref_b = ref_sil > 0.5
    union = int(np.sum(warped_a | ref_b))
    iou = float(np.sum(warped_a & ref_b) / max(union, 1))

    out = dict(spec)
    out.update({
        "cx": round(cx, 2),
        "cy": round(cy, 2),
        "z": round(z, 2),
        "rx": round(rx, 2),
        "ry": round(ry, 2),
        "rz": round(rz, 2),
        "sil_iou": round(iou, 3),
    })
    return out


# =====================================================================
# 4. Input Loading, Shot Parsing & Verification
# =====================================================================

def load_frames(ref_path: Path, width: int = 0, height: int = 0, max_frames: int = 0) -> Tuple[List[np.ndarray], float]:
    if ref_path.is_dir():
        files = sorted([p for p in ref_path.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg")])
        if not files:
            raise FileNotFoundError(f"No image frames found in directory: {ref_path}")
        if max_frames > 0:
            files = files[:max_frames]
        frames: List[np.ndarray] = []
        for fp in files:
            im = cv2.imread(str(fp), cv2.IMREAD_COLOR)
            if im is None:
                continue
            if width > 0 and height > 0 and (im.shape[1] != width or im.shape[0] != height):
                im = cv2.resize(im, (width, height), interpolation=cv2.INTER_AREA)
            frames.append(im)
        return frames, 24.0

    cap = cv2.VideoCapture(str(ref_path))
    if not cap.isOpened():
        raise FileNotFoundError(f"Cannot open reference video: {ref_path}")
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 24.0)
    frames = []
    while True:
        if max_frames > 0 and len(frames) >= max_frames:
            break
        ok, fr = cap.read()
        if not ok:
            break
        if width > 0 and height > 0 and (fr.shape[1] != width or fr.shape[0] != height):
            fr = cv2.resize(fr, (width, height), interpolation=cv2.INTER_AREA)
        frames.append(fr)
    cap.release()
    if not frames:
        raise RuntimeError(f"No frames read from {ref_path}")
    return frames, fps


def make_rect_mask(width: int, height: int, rect: Tuple[int, int, int, int]) -> np.ndarray:
    x0, y0, x1, y1 = rect
    m = np.zeros((height, width), dtype=np.uint8)
    m[max(0, y0):min(height, y1), max(0, x0):min(width, x1)] = 255
    return m


def parse_shots_arg(shots_arg: Optional[str], total_frames: int) -> List[Dict[str, Any]]:
    """
    Parse --shots from either a JSON file path or comma-separated specs:
      name:start:end:anchor[:mode]  or  start:end:anchor[:mode]
    If omitted, solves the entire clip as one shot anchored at frame 0.
    """
    if not shots_arg:
        return [{
            "name": "shot_00",
            "start": 0,
            "end": total_frames - 1,
            "anchor": 0,
            "mode": "full3d",
            "crisp_frames": [0],
        }]

    p = Path(shots_arg)
    if p.exists() and p.is_file():
        data = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(data, dict) and "shots" in data:
            return data["shots"]
        if isinstance(data, list):
            return data
        raise ValueError(f"Unsupported JSON shots schema in {p}")

    shots: List[Dict[str, Any]] = []
    for idx, token in enumerate(shots_arg.split(",")):
        parts = [t.strip() for t in token.split(":") if t.strip()]
        if len(parts) < 3:
            raise ValueError(f"Invalid shot spec '{token}'. Expected [name:]start:end:anchor[:mode]")
        if parts[0].isdigit():
            name = f"s{idx:02d}"
            start, end, anchor = int(parts[0]), int(parts[1]), int(parts[2])
            mode = parts[3] if len(parts) > 3 else "full3d"
        else:
            name = parts[0]
            start, end, anchor = int(parts[1]), int(parts[2]), int(parts[3])
            mode = parts[4] if len(parts) > 4 else "full3d"
        shots.append({
            "name": name,
            "start": max(0, start),
            "end": min(total_frames - 1, end),
            "anchor": max(0, min(total_frames - 1, anchor)),
            "mode": mode,
            "crisp_frames": [anchor],
        })
    return shots


def verify_motion_data(motion_data: Dict[str, Any], report: Dict[str, Any], max_err: float) -> List[str]:
    errors: List[str] = []

    def check_finite(obj: Any, path: str = "root") -> None:
        if isinstance(obj, float):
            if not math.isfinite(obj):
                errors.append(f"Non-finite float at {path}: {obj}")
        elif isinstance(obj, dict):
            for k, v in obj.items():
                check_finite(v, f"{path}.{k}")
        elif isinstance(obj, list):
            for idx, v in enumerate(obj):
                check_finite(v, f"{path}[{idx}]")

    check_finite(motion_data)

    for name, sec in report["planar_solves"].items():
        if sec["max_reproj_err_px"] > max_err:
            errors.append(f"{name}: max_reproj_err_px={sec['max_reproj_err_px']} > {max_err}")
    return errors


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Homography + Chromium CSS-3D Forward-Projection Pose Solver"
    )
    ap.add_argument("--ref", required=True, type=str, help="Reference MP4 video or frame directory")
    ap.add_argument(
        "--shots",
        type=str,
        default=None,
        help="Shot specs JSON file or comma-separated '[name:]start:end:anchor[:mode]' (default: whole clip)",
    )
    ap.add_argument("--perspective", type=float, default=1200.0, help="CSS perspective() in px (default: 1200)")
    ap.add_argument("--origin", type=str, default=None, help="Transform origin 'x,y' (default: frame center)")
    ap.add_argument("--width", type=int, default=0, help="Resize width (0 = native)")
    ap.add_argument("--height", type=int, default=0, help="Resize height (0 = native)")
    ap.add_argument("--max-frames", type=int, default=0, help="Max frames to read (0 = all)")
    ap.add_argument("--smooth-win", type=int, default=5, help="Savitzky-Golay smoothing window (default: 5)")
    ap.add_argument("--max-err", type=float, default=2.0, help="Max non-blur reprojection error px (default: 2.0)")
    ap.add_argument("--icons-spec", type=str, default=None, help="Optional JSON file with 3D card specs to fit")
    ap.add_argument("--icons-dir", type=str, default=None, help="Directory containing icon sprites for --icons-spec")
    ap.add_argument("--out", type=str, default="motion_data.js", help="Output JS/JSON file (default: motion_data.js)")
    ap.add_argument("--out-report", type=str, default="pose_solver_report.json", help="Output JSON report path")
    ap.add_argument("--json-only", action="store_true", help="Write pure JSON to --out instead of window.MOTION_DATA JS")
    ap.add_argument("--verify", action="store_true", help="Assert <= --max-err px reprojection error and 0 NaNs")
    args = ap.parse_args()

    t0 = time.perf_counter()
    frames_bgr, fps = load_frames(Path(args.ref), width=args.width, height=args.height, max_frames=args.max_frames)
    fh, fw = frames_bgr[0].shape[:2]
    grays = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames_bgr]

    if args.origin:
        ox, oy = [float(v.strip()) for v in args.origin.split(",")]
        default_origin = (ox, oy)
    else:
        default_origin = (fw * 0.5, fh * 0.5)

    shots = parse_shots_arg(args.shots, len(frames_bgr))
    planar_solves: Dict[str, Dict[str, Any]] = {}
    motion_shots: Dict[str, Any] = {}

    for sh in shots:
        name = sh["name"]
        mask = make_rect_mask(fw, fh, tuple(sh["mask"])) if sh.get("mask") else None
        sh_origin = tuple(sh["origin"]) if sh.get("origin") else default_origin
        sh_persp = float(sh.get("persp", args.perspective))
        res = solve_planar_sequence(
            grays,
            int(sh["start"]),
            int(sh["end"]),
            int(sh["anchor"]),
            mask=mask,
            persp=sh_persp,
            origin=sh_origin,
            persp_origin=(fw * 0.5, fh * 0.5),
            mode=sh.get("mode", "full3d"),
            smooth_win=int(sh.get("smooth_win", args.smooth_win)),
            crisp_frames=tuple(sh.get("crisp_frames", [int(sh["anchor"])])),
            max_reproj_err=args.max_err,
        )
        planar_solves[name] = res
        motion_shots[name] = {"tracks": res["tracks"], "anchor": int(sh["anchor"])}

    cards_solved: List[Dict[str, Any]] = []
    if args.icons_spec:
        spec_data = json.loads(Path(args.icons_spec).read_text(encoding="utf-8"))
        target_frame_idx = int(spec_data.get("frame", len(frames_bgr) - 1))
        card_persp = float(spec_data.get("persp", 1100.0))
        icons_dir = Path(args.icons_dir) if args.icons_dir else None
        ref_target = frames_bgr[max(0, min(len(frames_bgr) - 1, target_frame_idx))]
        for sp in spec_data.get("icons", []):
            cards_solved.append(fit_3d_card_pose(ref_target, sp, icons_dir=icons_dir, persp=card_persp))

    motion_data: Dict[str, Any] = {
        "meta": {
            "fps": round(fps, 3),
            "frames": len(frames_bgr),
            "width": fw,
            "height": fh,
            "persp": args.perspective,
            "convention": "translate3d(tx,ty,tz) rotateX(rx) rotateY(ry) rotateZ(rz) scale(s)",
        },
        "shots": motion_shots,
    }
    if cards_solved:
        motion_data["cards_3d"] = cards_solved

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if args.json_only:
        out_path.write_text(json.dumps(motion_data, indent=2), encoding="utf-8")
    else:
        js_text = (
            "/* Auto-generated by homography_css3d_solver.py (OpenCV SIFT + SciPy CSS-3D least_squares) */\n"
            "window.MOTION_DATA = " + json.dumps(motion_data, separators=(",", ":")) + ";\n"
        )
        out_path.write_text(js_text, encoding="utf-8")

    report = {
        "elapsed_sec": round(time.perf_counter() - t0, 2),
        "frames": len(frames_bgr),
        "resolution": [fw, fh],
        "planar_solves": {
            k: {kk: vv for kk, vv in v.items() if kk != "tracks"}
            for k, v in planar_solves.items()
        },
        "cards_3d_count": len(cards_solved),
    }

    out_rep = Path(args.out_report)
    out_rep.parent.mkdir(parents=True, exist_ok=True)
    out_rep.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"=== POSE SOLVER COMPLETE in {report['elapsed_sec']:.2f}s ({fw}x{fh}, {len(frames_bgr)}f) ===")
    for k, v in report["planar_solves"].items():
        print(
            f"  {k:12s} f{v['range'][0]:03d}-{v['range'][1]:03d} (anc={v['anchor']:03d}): "
            f"solved={v['solved_count']:2d}/{v['total_count']:2d} | "
            f"mean_err={v['mean_reproj_err_px']:.3f}px max_err={v['max_reproj_err_px']:.3f}px"
        )

    if args.verify:
        errs = verify_motion_data(motion_data, report, args.max_err)
        if errs:
            print("VERIFY FAILED:")
            for e in errs:
                print("  -", e)
            return 1
        print(f"VERIFY PASSED: all non-blur reprojection errors <= {args.max_err}px, 0 NaNs.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
