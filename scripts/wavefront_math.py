#!/usr/bin/env python3
"""wavefront_math.py — Pure deterministic acoustic wave-front animation cues.

Models: idle -> anticipation wind-up -> 3-frame hit-stop freeze -> expanding
leading glowing crest + trailing echo ring + staggered prop impulse reaction.
Python 3.10+ stdlib only. Zero external deps, zero telemetry, zero network.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any


def wavefront_state(
    t: float,
    distance: float,
    t_strike: float = 0.4,
    speed: float = 8.0,
    fps: float = 30.0,
    hit_stop_frames: int = 3,
    windup_s: float = 0.22,
    echo_gap: float = 1.6,
    lead_width: float = 0.45,
    echo_width: float = 0.90,
    echo_gain: float = 0.35,
    prop_decay: float = 3.2,
    prop_freq: float = 2.6,
    reveal_rate: float = 2.4,
) -> dict[str, Any]:
    """Compute exact wave-front animation state at song/video time t."""
    if speed <= 0 or fps <= 0 or lead_width <= 0 or echo_width <= 0:
        raise ValueError("speed, fps, lead_width, and echo_width must be positive.")
    d = max(0.0, float(distance))
    hit_stop_s = max(0, int(hit_stop_frames)) / float(fps)
    t_windup = t_strike - max(0.0, float(windup_s))
    t_release = t_strike + hit_stop_s

    if t < t_windup:
        return {
            "t": round(t, 5),
            "phase": "idle",
            "radius": 0.0,
            "echo_radius": 0.0,
            "anticipation": 0.0,
            "impact_flash": 0.0,
            "lead_energy": 0.0,
            "echo_energy": 0.0,
            "world_reveal": 0.0,
            "prop_impulse": 0.0,
        }

    if t < t_strike:
        u = (t - t_windup) / max(1e-6, t_strike - t_windup)
        # Smooth cubic ease-in compression toward impact (-1 at peak wind-up).
        anticipation = -(u * u)
        return {
            "t": round(t, 5),
            "phase": "windup",
            "radius": 0.0,
            "echo_radius": 0.0,
            "anticipation": round(anticipation, 5),
            "impact_flash": 0.0,
            "lead_energy": 0.0,
            "echo_energy": 0.0,
            "world_reveal": 0.0,
            "prop_impulse": 0.0,
        }

    if t < t_release:
        return {
            "t": round(t, 5),
            "phase": "hitstop",
            "radius": 0.0,
            "echo_radius": 0.0,
            "anticipation": -1.0,
            "impact_flash": 1.0,
            "lead_energy": round(math.exp(-((d / lead_width) ** 2)), 5),
            "echo_energy": 0.0,
            "world_reveal": 0.0,
            "prop_impulse": 0.0,
        }

    wave_t = t - t_release
    radius = wave_t * speed
    echo_radius = max(0.0, radius - echo_gap) if radius > echo_gap else 0.0

    lead_energy = math.exp(-(((d - radius) / lead_width) ** 2))
    echo_energy = (
        echo_gain * math.exp(-(((d - (radius - echo_gap)) / echo_width) ** 2))
        if radius > echo_gap
        else 0.0
    )

    t_hit = t_release + d / speed
    if t >= t_hit:
        tau = t - t_hit
        world_reveal = 1.0 - math.exp(-reveal_rate * tau)
        prop_impulse = math.exp(-prop_decay * tau) * math.sin(2.0 * math.pi * prop_freq * tau)
    else:
        world_reveal = 0.0
        prop_impulse = 0.0

    impact_flash = math.exp(-12.0 * wave_t)
    return {
        "t": round(t, 5),
        "phase": "wave",
        "radius": round(radius, 5),
        "echo_radius": round(echo_radius, 5),
        "anticipation": 0.0,
        "impact_flash": round(impact_flash, 5),
        "lead_energy": round(lead_energy, 5),
        "echo_energy": round(echo_energy, 5),
        "world_reveal": round(world_reveal, 5),
        "prop_impulse": round(prop_impulse, 5),
    }


def generate_track(
    duration: float,
    fps: float,
    distance: float,
    t_strike: float,
    speed: float,
    windup_s: float,
    hit_stop_frames: int,
    echo_gap: float,
) -> dict[str, Any]:
    total_frames = max(1, int(round(duration * fps)))
    frames = []
    for i in range(total_frames):
        t = i / fps
        st = wavefront_state(
            t=t,
            distance=distance,
            t_strike=t_strike,
            speed=speed,
            fps=fps,
            hit_stop_frames=hit_stop_frames,
            windup_s=windup_s,
            echo_gap=echo_gap,
        )
        st["frame"] = i
        frames.append(st)
    return {
        "schema": "arsenal-studio-wavefront-v1",
        "duration_s": duration,
        "fps": fps,
        "total_frames": total_frames,
        "distance": distance,
        "t_strike": t_strike,
        "speed": speed,
        "windup_s": windup_s,
        "hit_stop_frames": hit_stop_frames,
        "echo_gap": echo_gap,
        "frames": frames,
    }


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Export deterministic acoustic wave-front animation cues (JSON).")
    p.add_argument("--duration", type=float, default=1.5)
    p.add_argument("--fps", type=float, default=30.0)
    p.add_argument("--strike", type=float, default=0.4)
    p.add_argument("--speed", type=float, default=8.0)
    p.add_argument("--distance", type=float, default=6.0)
    p.add_argument("--windup", type=float, default=0.22)
    p.add_argument("--hit-stop-frames", type=int, default=3)
    p.add_argument("--echo-gap", type=float, default=1.6)
    p.add_argument("--out", default="")
    p.add_argument("--json", action="store_true")
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.duration <= 0 or args.fps <= 0 or args.speed <= 0:
        print("ERROR: --duration, --fps, and --speed must be positive.", file=sys.stderr)
        return 1
    track = generate_track(
        duration=args.duration,
        fps=args.fps,
        distance=args.distance,
        t_strike=args.strike,
        speed=args.speed,
        windup_s=args.windup,
        hit_stop_frames=args.hit_stop_frames,
        echo_gap=args.echo_gap,
    )
    if args.out:
        out_p = Path(args.out)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(json.dumps(track, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {track['total_frames']} wavefront frames -> {out_p}")
        return 0
    if args.json:
        print(json.dumps(track, indent=2))
        return 0
    hitstops = sum(1 for f in track["frames"] if f["phase"] == "hitstop")
    waves = sum(1 for f in track["frames"] if f["phase"] == "wave")
    peak_lead = max(track["frames"], key=lambda f: f["lead_energy"])
    print(f"Wavefront: {track['total_frames']} frames @ {args.fps}fps | hitstop={hitstops} | wave={waves} | peak_lead={peak_lead['t']}s (f{peak_lead['frame']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
