"""Original NumPy + Pillow procedural pixel-art loop starter (Bayer 4x4 dithering + spiral galaxy + water).

Zero AI image generators, zero external assets. Renders on a crisp 180x320 pixel grid and
upscales 4x via NEAREST to 720x1280 for razor-sharp retro pixels + subtle highlighted code band.

Usage:
    python -B pixel_dither_loop_starter.py --stills   # save 2 preview PNGs (fast QA)
    python -B pixel_dither_loop_starter.py            # render 4s 30fps H.264 MP4
"""
import os
from pathlib import Path
import subprocess
import sys
import time
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PW, PH = 180, 320
SCALE = 4
OUT = Path(__file__).resolve().parent
FPS = 30
FRAMES = 120

BAYER_4 = (
    np.array(
        [
            [0, 8, 2, 10],
            [12, 4, 14, 6],
            [3, 11, 1, 9],
            [15, 7, 13, 5],
        ],
        dtype=np.float32,
    )
    + 0.5
) / 16.0 - 0.5

# Cohesive 8-color sunset-to-cosmos palette (zero rainbow clutter).
SKY_PALETTE = np.array(
    [
        [14, 14, 34],
        [32, 27, 68],
        [68, 42, 96],
        [124, 64, 106],
        [190, 104, 88],
        [236, 158, 92],
        [250, 214, 128],
        [255, 246, 210],
    ],
    dtype=np.uint8,
)

COSMOS_PALETTE = np.array(
    [
        [8, 10, 28],
        [18, 26, 62],
        [28, 62, 122],
        [44, 118, 178],
        [98, 188, 224],
        [186, 238, 246],
        [244, 252, 255],
    ],
    dtype=np.uint8,
)

CODE_LINES = [
    "def spiral(n, arm, rng):",
    "    r = 0.25 + 0.75 * rng.random(n) ** 0.9",
    "    ang = arm * np.pi - 2.4 * np.log(r + 0.14)",
    "    ang += rng.normal(0, 0.34, n)",
    "    return r * np.cos(ang), r * np.sin(ang), r",
]


def quantize_bayer(field: np.ndarray, palette: np.ndarray, strength: float = 0.85) -> np.ndarray:
    """Map [0, 1] scalar field to RGB using tiled 4x4 ordered Bayer dithering."""
    h, w = field.shape
    tile = np.tile(BAYER_4, (h // 4 + 1, w // 4 + 1))[:h, :w]
    levels = len(palette) - 1
    idx = np.clip(np.round(field * levels + tile * strength), 0, levels).astype(np.int32)
    return palette[idx]


def load_mono(size: int = 20):
    candidates = [
        Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts/consola.ttf",
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
        Path("/System/Library/Fonts/Menlo.ttc"),
    ]
    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


CODE_FONT = load_mono(20)


def make_galaxy_particles(count: int = 2400, seed: int = 42):
    rng = np.random.default_rng(seed)
    arms = rng.integers(0, 2, size=count)
    r = 0.08 + 0.92 * rng.random(count) ** 0.88
    ang = arms * np.pi - 2.9 * np.log(r + 0.14) + rng.normal(0.0, 0.16, count)
    z = rng.normal(0.0, 1.0, count) * (0.025 + 0.055 * r)
    return r, ang, z


R_P, ANG_P, Z_P = make_galaxy_particles()
STAR_RNG = np.random.default_rng(7)
STARS_X = STAR_RNG.integers(0, PW, size=70)
STARS_Y = STAR_RNG.integers(0, int(PH * 0.62), size=70)
YY, XX = np.mgrid[0:PH, 0:PW].astype(np.float32)


def render_frame(i: int) -> Image.Image:
    t = i / FPS
    horizon = int(PH * 0.62)

    # 1. Dithered sunset-to-space background gradient + glowing core sun/spiral
    gy = np.clip(1.0 - YY / max(horizon, 1), 0.0, 1.0)
    dx = (XX - PW * 0.5) / (PW * 0.42)
    dy = (YY - horizon * 0.56) / (PH * 0.24)
    glow = np.exp(-(dx * dx + dy * dy) * 2.2)
    sky_field = np.clip((1.0 - gy) * 0.68 + glow * 0.62, 0.0, 1.0)
    if i < FRAMES // 2:
        canvas = quantize_bayer(sky_field, SKY_PALETTE, strength=0.92)
    else:
        canvas = quantize_bayer(np.clip(glow * 0.95 + (1.0 - gy) * 0.12, 0.0, 1.0), COSMOS_PALETTE, strength=0.9)

    # Twinkling stars in upper sky
    for sx, sy in zip(STARS_X, STARS_Y):
        if (sx + sy + i // 6) % 5 != 0:
            canvas[sy, sx] = [245, 248, 255]

    # 2. Logarithmic spiral particle galaxy (cosmos scene only for crisp sunset contrast)
    if i >= FRAMES // 2:
        spin = t * 0.95
        gx = R_P * np.cos(ANG_P + spin)
        gy_p = R_P * np.sin(ANG_P + spin) * 0.56 + Z_P
        px = np.round(PW * 0.5 + gx * (PW * 0.44)).astype(np.int32)
        py = np.round(horizon * 0.48 + gy_p * (PH * 0.24)).astype(np.int32)
        valid = (px >= 0) & (px < PW) & (py >= 0) & (py < horizon)
        shade = np.clip((1.0 - R_P[valid]) * (len(COSMOS_PALETTE) - 1), 2, len(COSMOS_PALETTE) - 1).astype(np.int32)
        canvas[py[valid], px[valid]] = COSMOS_PALETTE[shade]

    # 3. Varied city skyline silhouette + mirror water reflection
    img_low = Image.fromarray(canvas)
    draw = ImageDraw.Draw(img_low)
    heights = [22, 34, 48, 28, 42, 18, 12, 8, 11, 16, 26, 44, 36, 52, 30, 24, 38]
    for idx_b, bh in enumerate(heights):
        b = idx_b * 11
        w = 9 + (idx_b % 3)
        draw.rectangle((b, horizon - bh, b + w, horizon), fill=(18, 20, 44))
        for wy in range(horizon - bh + 4, horizon - 3, 5):
            if ((idx_b + wy) % 3) != 0:
                draw.rectangle((b + 2, wy, b + 3, wy + 1), fill=(250, 214, 128))

    arr = np.asarray(img_low).copy()
    water_h = PH - horizon
    for r_off in range(water_h):
        src_y = max(0, horizon - 1 - int(r_off * 0.85))
        shift = int(round(1.6 * np.sin(r_off * 0.28 + t * 5.0)))
        row = np.roll(arr[src_y], shift, axis=0)
        darken = 0.68 - 0.36 * (r_off / max(water_h, 1))
        arr[horizon + r_off] = np.clip(row * darken, 0, 255).astype(np.uint8)

    # Upscale strictly with NEAREST for razor-sharp pixels.
    full = Image.fromarray(arr).resize((PW * SCALE, PH * SCALE), Image.Resampling.NEAREST)

    # 4. Subtle dark bottom code strip highlighting the active line
    overlay = Image.new("RGBA", full.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    band_top = int(full.height * 0.78)
    od.rectangle((0, band_top, full.width, full.height), fill=(8, 10, 22, 165))
    active_idx = (i // 24) % len(CODE_LINES)
    for li, line in enumerate(CODE_LINES):
        ly = band_top + 32 + li * 42
        if li == active_idx:
            od.rounded_rectangle((28, ly - 8, full.width - 28, ly + 28), radius=8, fill=(250, 214, 128, 52))
            od.text((44, ly), line, font=CODE_FONT, fill=(255, 244, 198, 248))
        else:
            od.text((44, ly), line, font=CODE_FONT, fill=(186, 202, 224, 120))
    return Image.alpha_composite(full.convert("RGBA"), overlay).convert("RGB")


if __name__ == "__main__":
    if "--stills" in sys.argv:
        render_frame(18).save(OUT / "pixel_sunset_still.png")
        render_frame(84).save(OUT / "pixel_cosmos_still.png")
        print("Saved pixel_sunset_still.png and pixel_cosmos_still.png")
        raise SystemExit(0)

    t0 = time.monotonic()
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostats", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{PW * SCALE}x{PH * SCALE}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(OUT / "pixel_dither_loop.mp4"),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for idx in range(FRAMES):
            proc.stdin.write(render_frame(idx).tobytes())
        proc.stdin.close()
        assert proc.wait() == 0
    print(f"Rendered {FRAMES} frames in {time.monotonic() - t0:.1f}s")
