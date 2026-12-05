#!/usr/bin/env python3
"""
Pure-Web Mobile OS MV Asset Fetcher (Project-Agnostic CLI)
==========================================================
Fetches genuine public web assets for code-driven Mobile OS / Kinetic MV builds:
- High-res official album covers (iTunes Search API) & artist portraits (Spotify oEmbed)
- Stitched real light street map tiles (Google Maps tiles or OpenStreetMap)
- Official 512x512 HD app icons (iTunes Lookup, Google Play, Wikimedia Commons)
- Offline deterministic Google Fonts `.woff2` files + local `fonts.css`
- Procedural Pillow PNG creator emblem fallback
- Cryptographic SHA-256 provenance `manifest.json` with binary/PIL validation

POLICY:
- Zero reference-video crops or `ref_assets/` copies.
- Strict HTTPS domain allowlist (no arbitrary URL fetches, no shell execution).
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

UA_BROWSER = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)
UA_WIKI = "PureWebMVAssetFetcher/1.0 (local-video-tool)"

# Strict HTTPS host allowlist to prevent SSRF or non-public downloads
ALLOWED_EXACT_HOSTS = {
    "itunes.apple.com",
    "open.spotify.com",
    "i.scdn.co",
    "play.google.com",
    "play-lh.googleusercontent.com",
    "commons.wikimedia.org",
    "upload.wikimedia.org",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "mt0.google.com",
    "mt1.google.com",
    "mt2.google.com",
    "mt3.google.com",
    "tile.openstreetmap.org",
}
ALLOWED_SUFFIX_HOSTS = (".mzstatic.com", ".googleusercontent.com")

# Curated cross-platform official app icon catalog
ITUNES_ICON_CATALOG: dict[str, tuple[str | None, str]] = {
    "instagram": ("com.burbn.instagram", "Instagram"),
    "tiktok": ("com.zhiliaoapp.musically", "TikTok"),
    "spotify": ("com.spotify.client", "Spotify"),
    "whatsapp": ("net.whatsapp.WhatsApp", "WhatsApp"),
    "discord": ("com.hammerandchisel.discord", "Discord"),
    "x": ("com.atebits.Tweetie2", "X"),
    "youtube": ("com.google.ios.youtube", "YouTube"),
    "chrome": ("com.google.chrome.ios", "Google Chrome"),
    "telegram": ("ph.telegra.Telegraph", "Telegram"),
    "apple_music": ("com.apple.Music", "Apple Music"),
    "mobilelegends": (None, "Mobile Legends: Bang Bang"),
}

PLAY_ICON_CATALOG: dict[str, tuple[str, str]] = {
    "google_maps": ("com.google.android.apps.maps", "Google Maps"),
    "google_calendar": ("com.google.android.calendar", "Google Calendar"),
    "albums": ("com.google.android.apps.photosgo", "Gallery (Albums)"),
    "messages": ("com.google.android.apps.messaging", "Google Messages"),
    "phone": ("com.google.android.dialer", "Google Phone"),
    "gmail": ("com.google.android.gm", "Gmail"),
}

WIKI_ICON_CATALOG: dict[str, tuple[str, tuple[int, int, int, int], float, str]] = {
    "play_store": ("File:Google_Play_2022_icon.svg", (255, 255, 255, 255), 0.16, "Google Play Store"),
    "settings": ("File:Grey_Settings_Icon_1.svg", (242, 244, 248, 255), 0.14, "Android Settings"),
}

DEFAULT_FONTS = "Inter:400,500,600,700;Roboto:400,500,700;Plus Jakarta Sans:400,500,600,700"
DEFAULT_ICONS = [
    "instagram", "tiktok", "spotify", "whatsapp", "discord", "x", "youtube",
    "chrome", "google_maps", "google_calendar", "albums", "messages", "phone",
    "play_store", "settings",
]


def _require_pillow():
    try:
        from PIL import Image, ImageOps
        return Image, ImageOps
    except ImportError as exc:
        raise RuntimeError("Pillow is required for image verification/stitching: pip install pillow") from exc


def validate_url(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https":
        raise ValueError(f"Blocked non-HTTPS URL: {url}")
    host = (parsed.hostname or "").lower()
    if host in ALLOWED_EXACT_HOSTS or any(host.endswith(suf) for suf in ALLOWED_SUFFIX_HOSTS):
        return url
    raise ValueError(f"Blocked host outside allowlist: {host}")


def fetch_bytes(url: str, ua: str = UA_BROWSER, retries: int = 3, timeout: int = 20) -> bytes:
    safe_url = validate_url(url)
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(safe_url, headers={"User-Agent": ua})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                final_url = resp.geturl()
                validate_url(final_url)
                data = resp.read()
                if not data:
                    raise RuntimeError("Empty HTTP response body")
                return data
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(0.7 * attempt)
    raise RuntimeError(f"Failed to fetch {safe_url}: {last_err}")


def fetch_json(url: str, ua: str = UA_BROWSER) -> dict[str, Any]:
    return json.loads(fetch_bytes(url, ua=ua).decode("utf-8", errors="replace"))


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def ensure_not_html(raw: bytes, label: str) -> None:
    head = raw[:256].lstrip().lower()
    if head.startswith(b"<!doctype") or head.startswith(b"<html") or b"<title>" in head:
        raise ValueError(f"{label}: downloaded HTML error page instead of binary asset")


def open_verified_image(raw: bytes, label: str, min_dim: int = 128):
    Image, _ = _require_pillow()
    ensure_not_html(raw, label)
    im = Image.open(io.BytesIO(raw))
    im.load()
    if im.width < min_dim or im.height < min_dim:
        raise ValueError(f"{label}: image too small {im.size} (< {min_dim}px)")
    return im


def record_image_entry(
    out_dir: Path, path: Path, source_url: str, source_kind: str, extra: dict[str, Any] | None = None
) -> dict[str, Any]:
    Image, _ = _require_pillow()
    with Image.open(path) as im:
        w, h = im.size
        mode = im.mode
    entry: dict[str, Any] = {
        "path": path.relative_to(out_dir).as_posix(),
        "source_url": source_url,
        "source_kind": source_kind,
        "width": w,
        "height": h,
        "mode": mode,
        "bytes": path.stat().st_size,
        "sha256": sha256_file(path),
    }
    if extra:
        entry.update(extra)
    return entry


def pad_to_square_rgba(im, size: int = 512, pad_ratio: float = 0.14, bg_rgba=(255, 255, 255, 255)):
    Image, _ = _require_pillow()
    im_rgba = im.convert("RGBA")
    inner = int(round(size * (1.0 - 2.0 * pad_ratio)))
    im_rgba.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), bg_rgba)
    ox = (size - im_rgba.width) // 2
    oy = (size - im_rgba.height) // 2
    canvas.alpha_composite(im_rgba, (ox, oy))
    return canvas


def make_square_avatar(im, out_path: Path, size: int = 512) -> None:
    Image, _ = _require_pillow()
    w, h = im.size
    crop_side = int(round(min(w, h) * 0.72))
    cx = int(round(w * 0.48))
    cy = int(round(h * 0.42))
    x0 = max(0, min(w - crop_side, cx - crop_side // 2))
    y0 = max(0, min(h - crop_side, cy - crop_side // 2))
    cropped = (
        im.crop((x0, y0, x0 + crop_side, y0 + crop_side))
        .resize((size, size), Image.Resampling.LANCZOS)
        .convert("RGBA")
    )
    cropped.save(out_path, format="PNG", optimize=True)


def make_creator_badge(out_dir: Path, initials: str) -> dict[str, Any]:
    Image, _ = _require_pillow()
    from PIL import ImageDraw, ImageFont

    clean_text = "".join(ch for ch in initials if ch.isalnum()).upper()[:2] or "MV"
    badge_path = out_dir / "avatar_creator.png"
    canvas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    draw.ellipse((0, 0, 511, 511), fill=(34, 12, 16, 255))
    draw.ellipse((32, 32, 479, 479), outline=(224, 72, 86, 180), width=10)
    try:
        font = ImageFont.load_default(size=180)
    except TypeError:
        font = ImageFont.load_default()
    bbox = draw.textbbox((0, 0), clean_text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text(((512 - tw) / 2 - bbox[0], (512 - th) / 2 - bbox[1]), clean_text, fill=(255, 255, 255, 255), font=font)
    canvas.save(badge_path, format="PNG", optimize=True)
    return record_image_entry(
        out_dir, badge_path, "procedural-pillow", "procedural-pillow", {"initials": clean_text}
    )


def fetch_media_assets(
    out_dir: Path,
    artist: str | None,
    track: str | None,
    album: str | None,
    spotify_artist_id: str | None,
    creator_initials: str | None,
) -> dict[str, Any]:
    media: dict[str, Any] = {}
    avatar_source_im = None
    avatar_source_url = ""
    avatar_source_kind = ""

    if spotify_artist_id:
        if not re.fullmatch(r"[A-Za-z0-9]{22}", spotify_artist_id):
            raise ValueError("Invalid --spotify-artist-id (expected 22 alphanumeric characters)")
        oembed = fetch_json(
            "https://open.spotify.com/oembed?url="
            + urllib.parse.quote(f"https://open.spotify.com/artist/{spotify_artist_id}")
        )
        thumb_url = oembed["thumbnail_url"]
        m_hash = re.search(r"ab676161[0-9a-f]{8}([0-9a-f]{24})", thumb_url)
        portrait_url = (
            f"https://i.scdn.co/image/ab6761610000e5eb{m_hash.group(1)}" if m_hash else thumb_url
        )
        raw = fetch_bytes(portrait_url)
        im_portrait = open_verified_image(raw, "album_art.jpg", min_dim=320).convert("RGB")
        art_path = out_dir / "album_art.jpg"
        im_portrait.save(art_path, format="JPEG", quality=95, subsampling=0)
        media["album_art"] = record_image_entry(out_dir, art_path, portrait_url, "spotify-oembed")
        avatar_source_im = im_portrait
        avatar_source_url = portrait_url
        avatar_source_kind = "spotify-oembed-crop"

    if artist or track:
        query = " ".join(p for p in (artist, track) if p).strip()
        it_data = fetch_json(
            "https://itunes.apple.com/search?term="
            + urllib.parse.quote(query)
            + "&entity=song&limit=10"
        )
        results = it_data.get("results") or []
        chosen = None
        if album:
            want = album.strip().lower()
            for item in results:
                if (item.get("collectionName") or "").strip().lower() == want:
                    chosen = item
                    break
        if chosen is None and results:
            chosen = results[0]
        if not chosen or not chosen.get("artworkUrl100"):
            raise RuntimeError(f"No iTunes album artwork found for query: {query!r}")
        art_url = chosen["artworkUrl100"].replace("100x100bb", "1400x1400bb")
        cover_raw = fetch_bytes(art_url)
        im_cover = open_verified_image(cover_raw, "album_art_cover.jpg", min_dim=600).convert("RGB")
        cover_path = out_dir / "album_art_cover.jpg"
        im_cover.save(cover_path, format="JPEG", quality=95, subsampling=0)
        media["album_art_cover"] = record_image_entry(
            out_dir,
            cover_path,
            art_url,
            "itunes-api",
            {
                "artist": chosen.get("artistName", ""),
                "track": chosen.get("trackName", ""),
                "album": chosen.get("collectionName", ""),
            },
        )
        if avatar_source_im is None:
            avatar_source_im = im_cover
            avatar_source_url = art_url
            avatar_source_kind = "itunes-api-crop"

    if avatar_source_im is not None:
        avatar_path = out_dir / "avatar_artist.png"
        make_square_avatar(avatar_source_im, avatar_path, size=512)
        media["avatar_artist"] = record_image_entry(
            out_dir, avatar_path, avatar_source_url, avatar_source_kind
        )

    if creator_initials:
        media["avatar_creator"] = make_creator_badge(out_dir, creator_initials)

    return media


def latlon_to_tile(lat: float, lon: float, zoom: int) -> tuple[int, int]:
    lat_r = math.radians(lat)
    n = 2.0**zoom
    xt = int((lon + 180.0) / 360.0 * n)
    yt = int((1.0 - math.asinh(math.tan(lat_r)) / math.pi) / 2.0 * n)
    return xt, yt


def fetch_map_tiles(
    out_dir: Path, lat: float, lon: float, zoom: int, grid: int, provider: str
) -> dict[str, Any]:
    Image, _ = _require_pillow()
    if grid < 1 or grid > 8:
        raise ValueError("--map-grid must be between 1 and 8")
    if zoom < 1 or zoom > 19:
        raise ValueError("--map-zoom must be between 1 and 19")

    cx, cy = latlon_to_tile(lat, lon, zoom)
    start_x = cx - grid // 2
    start_y = cy - grid // 2
    tile_px = 512 if provider == "google" else 256
    stitched = Image.new("RGB", (grid * tile_px, grid * tile_px), (242, 243, 245))
    tile_urls: list[str] = []
    hosts = ["mt0.google.com", "mt1.google.com", "mt2.google.com", "mt3.google.com"]

    idx = 0
    for row in range(grid):
        for col in range(grid):
            tx = start_x + col
            ty = start_y + row
            if provider == "google":
                host = hosts[idx % len(hosts)]
                url = f"https://{host}/vt/lyrs=m&hl=en&scale=2&x={tx}&y={ty}&z={zoom}"
                ua = UA_BROWSER
            else:
                url = f"https://tile.openstreetmap.org/{zoom}/{tx}/{ty}.png"
                ua = UA_WIKI
            idx += 1
            raw = fetch_bytes(url, ua=ua)
            tile_im = open_verified_image(raw, f"tile_{tx}_{ty}", min_dim=256).convert("RGB")
            if tile_im.size != (tile_px, tile_px):
                tile_im = tile_im.resize((tile_px, tile_px), Image.Resampling.LANCZOS)
            stitched.paste(tile_im, (col * tile_px, row * tile_px))
            tile_urls.append(url)

    map_path = out_dir / "map_light.png"
    stitched.save(map_path, format="PNG", optimize=True)
    summary_url = tile_urls[0] if tile_urls else ""
    entry = record_image_entry(
        out_dir,
        map_path,
        summary_url,
        f"{provider}-maps-tiles",
        {
            "center_lat": lat,
            "center_lon": lon,
            "zoom": zoom,
            "grid": f"{grid}x{grid}",
            "tile_count": len(tile_urls),
            "tile_urls": tile_urls,
        },
    )
    return {"map_light": entry}


def lookup_itunes_icon(bundle_id: str | None, search_term: str) -> tuple[str, str]:
    if bundle_id:
        data = fetch_json(
            f"https://itunes.apple.com/lookup?bundleId={urllib.parse.quote(bundle_id)}"
        )
        results = data.get("results") or []
        if results and results[0].get("artworkUrl512"):
            return results[0]["artworkUrl512"], results[0].get("trackName", search_term)
    data = fetch_json(
        f"https://itunes.apple.com/search?term={urllib.parse.quote(search_term)}&entity=software&limit=3"
    )
    results = data.get("results") or []
    if not results or not results[0].get("artworkUrl512"):
        raise RuntimeError(f"No iTunes icon found for {bundle_id or search_term}")
    return results[0]["artworkUrl512"], results[0].get("trackName", search_term)


def lookup_google_play_icon(package_id: str) -> str:
    page_url = f"https://play.google.com/store/apps/details?id={urllib.parse.quote(package_id)}&hl=en"
    html = fetch_bytes(page_url).decode("utf-8", errors="replace")
    m = re.search(r'<meta property="og:image" content="([^"]+)"', html)
    if not m:
        raise RuntimeError(f"Could not locate og:image on Google Play for {package_id}")
    return re.sub(r"=[a-zA-Z0-9_-]+$", "=s512", m.group(1))


def lookup_wikimedia_png(file_title: str, width: int = 960) -> str:
    api_url = (
        "https://commons.wikimedia.org/w/api.php?action=query"
        f"&titles={urllib.parse.quote(file_title)}"
        f"&prop=imageinfo&iiprop=url&iiurlwidth={width}&format=json"
    )
    data = fetch_json(api_url, ua=UA_WIKI)
    pages = data.get("query", {}).get("pages", {})
    for page in pages.values():
        infos = page.get("imageinfo") or []
        if infos:
            u = infos[0].get("thumburl") or infos[0].get("url")
            if u:
                return u
    raise RuntimeError(f"Wikimedia image not found for {file_title}")


def fetch_app_icons(out_dir: Path, slugs: list[str]) -> dict[str, Any]:
    Image, _ = _require_pillow()
    icons_dir = out_dir / "icons"
    icons_dir.mkdir(parents=True, exist_ok=True)
    icons_manifest: dict[str, Any] = {}

    for slug in slugs:
        if slug in ITUNES_ICON_CATALOG:
            bundle_id, term = ITUNES_ICON_CATALOG[slug]
            url, app_name = lookup_itunes_icon(bundle_id, term)
            raw = fetch_bytes(url)
            im = open_verified_image(raw, f"icon:{slug}", min_dim=256).convert("RGBA")
            if im.size != (512, 512):
                im = im.resize((512, 512), Image.Resampling.LANCZOS)
            out_path = icons_dir / f"{slug}.png"
            im.save(out_path, format="PNG", optimize=True)
            icons_manifest[slug] = record_image_entry(
                out_dir, out_path, url, "itunes-api", {"app_name": app_name}
            )
        elif slug in PLAY_ICON_CATALOG:
            pkg, app_name = PLAY_ICON_CATALOG[slug]
            url = lookup_google_play_icon(pkg)
            raw = fetch_bytes(url)
            im = open_verified_image(raw, f"icon:{slug}", min_dim=256).convert("RGBA")
            if im.size != (512, 512):
                im = im.resize((512, 512), Image.Resampling.LANCZOS)
            out_path = icons_dir / f"{slug}.png"
            im.save(out_path, format="PNG", optimize=True)
            icons_manifest[slug] = record_image_entry(
                out_dir, out_path, url, "google-play-cdn", {"package_id": pkg, "app_name": app_name}
            )
        elif slug in WIKI_ICON_CATALOG:
            title, bg, pad, app_name = WIKI_ICON_CATALOG[slug]
            url = lookup_wikimedia_png(title, width=960)
            raw = fetch_bytes(url, ua=UA_WIKI)
            im = open_verified_image(raw, f"icon:{slug}", min_dim=256)
            im_sq = pad_to_square_rgba(im, size=512, pad_ratio=pad, bg_rgba=bg)
            out_path = icons_dir / f"{slug}.png"
            im_sq.save(out_path, format="PNG", optimize=True)
            icons_manifest[slug] = record_image_entry(
                out_dir, out_path, url, "wikimedia-commons", {"wikimedia_title": title, "app_name": app_name}
            )
        else:
            raise ValueError(f"Unknown icon slug '{slug}'. Run --list-icons to inspect supported slugs.")

    return icons_manifest


def parse_font_spec(spec: str) -> list[tuple[str, str, list[int]]]:
    parsed: list[tuple[str, str, list[int]]] = []
    for chunk in spec.split(";"):
        chunk = chunk.strip()
        if not chunk:
            continue
        if ":" in chunk:
            family, w_part = chunk.split(":", 1)
            weights = [int(w.strip()) for w in w_part.split(",") if w.strip()]
        else:
            family, weights = chunk, [400, 600, 700]
        family = family.strip()
        slug = re.sub(r"[^a-z0-9]+", "-", family.lower()).strip("-")
        parsed.append((family, slug, weights))
    return parsed


def fetch_web_fonts(out_dir: Path, font_spec: str) -> dict[str, Any]:
    fonts_dir = out_dir / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    fonts_manifest: dict[str, Any] = {}
    css_lines: list[str] = [
        "/* Offline deterministic Google Fonts bundle generated by fetch_web_mv_assets.py */"
    ]

    for family, slug, weights in parse_font_spec(font_spec):
        fam_param = urllib.parse.quote_plus(family)
        for wght in weights:
            css_url = f"https://fonts.googleapis.com/css2?family={fam_param}:wght@{wght}&display=swap"
            css_text = fetch_bytes(css_url).decode("utf-8", errors="replace")
            matches = re.findall(
                r"/\*\s*latin\s*\*/\s*@font-face\s*\{[^}]*url\(([^)]+)\)", css_text
            )
            if not matches:
                raise RuntimeError(f"Could not find latin woff2 URL for {family} {wght}")
            woff_url = matches[0].strip().strip("'\"")
            woff_bytes = fetch_bytes(woff_url)
            if woff_bytes[:4] != b"wOF2":
                raise ValueError(f"Font {family} {wght} is not valid woff2")
            fname = f"{slug}-{wght}.woff2"
            out_path = fonts_dir / fname
            out_path.write_bytes(woff_bytes)
            key = f"{slug}-{wght}"
            fonts_manifest[key] = {
                "path": out_path.relative_to(out_dir).as_posix(),
                "family": family,
                "weight": wght,
                "source_url": woff_url,
                "css_source_url": css_url,
                "source_kind": "google-fonts",
                "format": "woff2",
                "bytes": len(woff_bytes),
                "sha256": sha256_file(out_path),
            }
            css_lines.append(
                f"@font-face {{\n"
                f"  font-family: '{family}';\n"
                f"  font-style: normal;\n"
                f"  font-weight: {wght};\n"
                f"  font-display: block;\n"
                f"  src: url('./{fname}') format('woff2');\n"
                f"}}"
            )

    css_path = fonts_dir / "fonts.css"
    css_path.write_text("\n\n".join(css_lines) + "\n", encoding="utf-8")
    fonts_manifest["fonts_css"] = {
        "path": css_path.relative_to(out_dir).as_posix(),
        "source_url": "generated-from-google-fonts",
        "source_kind": "google-fonts-css",
        "bytes": css_path.stat().st_size,
        "sha256": sha256_file(css_path),
    }
    return fonts_manifest


def verify_manifest(out_dir: Path, manifest_path: Path) -> dict[str, Any]:
    Image, _ = _require_pillow()
    if not manifest_path.is_file():
        raise FileNotFoundError(f"Manifest not found: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    checked_imgs = 0
    checked_svgs = 0
    checked_fonts = 0

    for section in ("media", "maps", "icons"):
        for _, item in (manifest.get(section) or {}).items():
            p = out_dir / item["path"]
            if not p.is_file() or p.stat().st_size == 0:
                raise AssertionError(f"Missing or empty asset: {p}")
            if item.get("sha256") and sha256_file(p) != item["sha256"]:
                raise AssertionError(f"SHA-256 mismatch: {p}")
            src = str(item.get("source_url", ""))
            if not (src.startswith("https://") or src in ("procedural-svg", "procedural-pillow")):
                raise AssertionError(f"Non-web source URL: {src}")
            if "ref_assets" in src or "reference.mp4" in src:
                raise AssertionError(f"Forbidden reference crop source: {src}")
            if item.get("mode") == "SVG":
                if "viewBox" not in p.read_text(encoding="utf-8", errors="replace"):
                    raise AssertionError(f"Invalid SVG asset: {p}")
                checked_svgs += 1
            else:
                with Image.open(p) as im:
                    im.load()
                    if im.width < 128 or im.height < 128:
                        raise AssertionError(f"Image too small: {p} {im.size}")
                    if im.mode not in ("RGB", "RGBA"):
                        raise AssertionError(f"Unexpected image mode: {p} {im.mode}")
                checked_imgs += 1

    for _, item in (manifest.get("fonts") or {}).items():
        p = out_dir / item["path"]
        if not p.is_file() or p.stat().st_size == 0:
            raise AssertionError(f"Missing font file: {p}")
        if item.get("sha256") and sha256_file(p) != item["sha256"]:
            raise AssertionError(f"SHA-256 mismatch: {p}")
        if item.get("format") == "woff2":
            if p.read_bytes()[:4] != b"wOF2":
                raise AssertionError(f"Invalid woff2 header: {p}")
            checked_fonts += 1

    return {
        "status": "PASS",
        "images": checked_imgs,
        "svgs": checked_svgs,
        "woff2_fonts": checked_fonts,
        "zero_ref_crops_verified": True,
        "manifest": str(manifest_path),
    }


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Fetch 100% pure-web assets (art, maps, official icons, Google Fonts) + SHA-256 manifest for Mobile OS MVs."
    )
    p.add_argument("--out", type=Path, default=Path("assets/web_assets"), help="Output directory (default: assets/web_assets)")
    p.add_argument("--artist", default="", help="Artist name for iTunes 1400x1400 artwork search")
    p.add_argument("--track", default="", help="Track title for iTunes 1400x1400 artwork search")
    p.add_argument("--album", default="", help="Optional exact album name filter for iTunes search")
    p.add_argument("--spotify-artist-id", default="", help="Optional 22-char Spotify artist ID for 640x640 oEmbed portrait")
    p.add_argument("--creator-initials", default="", help="Optional 1-2 char initials to generate procedural PNG creator emblem")
    p.add_argument("--map-lat", type=float, default=None, help="Center latitude for stitched light street map")
    p.add_argument("--map-lon", type=float, default=None, help="Center longitude for stitched light street map")
    p.add_argument("--map-zoom", type=int, default=17, help="Map tile zoom level (default: 17)")
    p.add_argument("--map-grid", type=int, default=4, help="Map tile grid size NxN (default: 4 -> 2048x2048 at scale=2)")
    p.add_argument("--map-provider", choices=("google", "osm"), default="google", help="Map tile provider (default: google)")
    p.add_argument(
        "--icons",
        default="none",
        help="Comma-separated icon slugs, 'default', 'all', or 'none' (default: none)",
    )
    p.add_argument(
        "--fonts",
        default="none",
        help=f"Semicolon-separated 'Family:w1,w2' Google Fonts spec, 'default', or 'none' (default: none; default={DEFAULT_FONTS!r})",
    )
    p.add_argument("--list-icons", action="store_true", help="Print supported icon slugs as JSON and exit")
    p.add_argument("--verify-only", action="store_true", help="Verify an existing manifest.json in --out without downloading")
    p.add_argument("--json", action="store_true", help="Print compact JSON summary only")
    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.list_icons:
        catalog = {
            "itunes": sorted(ITUNES_ICON_CATALOG.keys()),
            "google_play": sorted(PLAY_ICON_CATALOG.keys()),
            "wikimedia": sorted(WIKI_ICON_CATALOG.keys()),
            "default_preset": DEFAULT_ICONS,
        }
        print(json.dumps(catalog, indent=2))
        return 0

    out_dir: Path = args.out.resolve()
    manifest_path = out_dir / "manifest.json"

    if args.verify_only:
        summary = verify_manifest(out_dir, manifest_path)
        print(json.dumps(summary))
        return 0

    out_dir.mkdir(parents=True, exist_ok=True)
    media: dict[str, Any] = {}
    maps: dict[str, Any] = {}
    icons: dict[str, Any] = {}
    fonts: dict[str, Any] = {}

    if args.artist or args.track or args.spotify_artist_id or args.creator_initials:
        media = fetch_media_assets(
            out_dir,
            artist=args.artist or None,
            track=args.track or None,
            album=args.album or None,
            spotify_artist_id=args.spotify_artist_id or None,
            creator_initials=args.creator_initials or None,
        )

    if args.map_lat is not None and args.map_lon is not None:
        maps = fetch_map_tiles(out_dir, args.map_lat, args.map_lon, args.map_zoom, args.map_grid, args.map_provider)

    icons_arg = args.icons.strip().lower()
    if icons_arg and icons_arg != "none":
        if icons_arg == "default":
            slugs = list(DEFAULT_ICONS)
        elif icons_arg == "all":
            slugs = sorted({*ITUNES_ICON_CATALOG, *PLAY_ICON_CATALOG, *WIKI_ICON_CATALOG})
        else:
            slugs = [s.strip() for s in icons_arg.split(",") if s.strip()]
        icons = fetch_app_icons(out_dir, slugs)

    fonts_arg = args.fonts.strip()
    if fonts_arg and fonts_arg.lower() != "none":
        spec = DEFAULT_FONTS if fonts_arg.lower() == "default" else fonts_arg
        fonts = fetch_web_fonts(out_dir, spec)

    manifest: dict[str, Any] = {
        "schema_version": 1,
        "policy": "100% pure-web fetched internet assets & procedural badges only - zero reference-video crops",
        "zero_ref_crops_verified": True,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "generator": "scripts/fetch_web_mv_assets.py",
        "media": media,
        "maps": maps,
        "icons": icons,
        "fonts": fonts,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    summary = verify_manifest(out_dir, manifest_path)
    if args.json:
        print(json.dumps(summary))
    else:
        print(
            f"VERIFIED PASS: {summary['images']} images, {summary['svgs']} svgs, "
            f"{summary['woff2_fonts']} woff2 fonts -> {manifest_path}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
