#!/usr/bin/env python3
"""Standalone stdlib preset engine for STUDIO (no external CLI or PATH required).

Exit codes:
  0  ok
  2  invalid input / unknown or malformed knob
  3  missing preset / template / preview dependency
  4  execution error
  5  QA check failed (unfilled placeholder or invalid output)
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
from pathlib import Path
from typing import Any

SKILL_ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = SKILL_ROOT / "assets" / "presets" / "catalog.json"
HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
PLACEHOLDER_RE = re.compile(r"\{\{[A-Z0-9_]+\}\}")


def emit(payload: dict[str, Any], code: int = 0) -> int:
    """Print one compact UTF-8 JSON object without silently truncating errors."""
    print(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
    return code


def load_catalog() -> dict[str, Any]:
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))


def resolve_preset(preset_id: str) -> tuple[Path, dict[str, Any]]:
    cat = load_catalog()
    for entry in cat.get("presets", []):
        if entry.get("id") == preset_id:
            pdir = (SKILL_ROOT / entry["path"]).resolve()
            if SKILL_ROOT.resolve() not in pdir.parents:
                raise ValueError(f"preset path escapes skill root: {entry['path']}")
            manifest_path = pdir / "manifest.json"
            if not manifest_path.is_file():
                raise FileNotFoundError(f"missing manifest for {preset_id}")
            return pdir, json.loads(manifest_path.read_text(encoding="utf-8"))
    raise FileNotFoundError(f"unknown preset: {preset_id}")


def parse_delta(sets: list[str], delta_file: str | None) -> dict[str, Any]:
    delta: dict[str, Any] = {}
    if delta_file:
        raw = json.loads(Path(delta_file).read_text(encoding="utf-8"))
        if not isinstance(raw, dict):
            raise ValueError("delta file must contain a JSON object")
        delta.update(raw)
    for item in sets:
        if "=" not in item:
            raise ValueError(f"invalid --set {item!r}; expected key=value")
        k, v = item.split("=", 1)
        k = k.strip()
        if not k:
            raise ValueError(f"empty key in --set {item!r}")
        delta[k] = v
    return delta


def validate_and_merge(manifest: dict[str, Any], delta: dict[str, Any]) -> dict[str, Any]:
    schema = manifest.get("params", {})
    unknown = sorted(set(delta.keys()) - set(schema.keys()))
    if unknown:
        raise ValueError(
            f"unknown knob(s): {', '.join(unknown)}; allowed: {', '.join(sorted(schema.keys()))}"
        )
    effective: dict[str, Any] = {}
    for key, spec in schema.items():
        val = delta.get(key, spec["default"])
        ptype = spec.get("type")
        if ptype == "string":
            if not isinstance(val, str):
                raise ValueError(f"{key} must be string")
            s = val.strip()
            if len(s) < int(spec.get("min_length", 0)) or len(s) > int(spec.get("max_length", 10_000)):
                raise ValueError(
                    f"{key} length must be {spec.get('min_length', 0)}..{spec.get('max_length', 10_000)}"
                )
            effective[key] = s
        elif ptype == "int":
            try:
                ival = int(val) if not isinstance(val, bool) else None
            except (TypeError, ValueError):
                ival = None
            if ival is None:
                raise ValueError(f"{key} must be int (got {val!r})")
            lo, hi = int(spec.get("min", -10**9)), int(spec.get("max", 10**9))
            if ival < lo or ival > hi:
                raise ValueError(f"{key} must be in range {lo}..{hi}")
            effective[key] = ival
        elif ptype == "hex_color":
            if not isinstance(val, str) or not HEX_RE.fullmatch(val.strip()):
                raise ValueError(f"{key} must be #RRGGBB (got {val!r})")
            effective[key] = val.strip().lower()
        else:
            raise ValueError(f"unsupported param type in manifest: {ptype}")
    return effective


def split_two_lines(title: str) -> tuple[str, str]:
    words = title.split()
    if len(words) <= 1:
        return title.upper(), ""
    mid = max(1, len(words) // 2)
    return " ".join(words[:mid]).upper(), " ".join(words[mid:]).upper()


def render_html(template_text: str, effective: dict[str, Any]) -> str:
    repl: dict[str, str] = {}
    if "title" in effective:
        l1, l2 = split_two_lines(str(effective["title"]))
        repl["{{TITLE_PLAIN}}"] = html.escape(str(effective["title"]), quote=True)
        repl["{{TITLE_LINE1}}"] = html.escape(l1, quote=True)
        repl["{{TITLE_LINE2}}"] = html.escape(l2, quote=True)
    if "accent" in effective:
        accent = str(effective["accent"])
        repl["{{ACCENT_HEX}}"] = accent
        repl["{{ACCENT_RGB}}"] = f"{int(accent[1:3], 16)}, {int(accent[3:5], 16)}, {int(accent[5:7], 16)}"
    for k, v in effective.items():
        if k not in {"title", "accent"}:
            repl[f"{{{{{k.upper()}}}}}"] = html.escape(str(v), quote=True)
    out = template_text
    for k, v in repl.items():
        out = out.replace(k, v)
    return out


def capture_preview(html_path: Path, png_path: Path, manifest: dict[str, Any]) -> None:
    try:
        from playwright.sync_api import sync_playwright  # type: ignore
    except ImportError as exc:
        raise FileNotFoundError("playwright is not installed for --preview") from exc
    vp = manifest.get("viewport", {"width": 1080, "height": 1920})
    t_s = float(manifest.get("preview_time_s", 1.2))
    url = html_path.resolve().as_uri() + "?capture=1"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            page = browser.new_page(viewport={"width": int(vp["width"]), "height": int(vp["height"])}, device_scale_factor=1)
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(url, wait_until="load")
            page.evaluate(f"window.renderFrame && window.renderFrame({t_s})")
            page.screenshot(path=str(png_path))
            if errors:
                raise RuntimeError(f"console/page errors during preview: {'; '.join(errors)}")
        finally:
            browser.close()


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Apply a pinned STUDIO preset via validated JSON knobs.")
    ap.add_argument("--list", action="store_true", help="List available presets from catalog.json.")
    ap.add_argument("--preset", help="Pinned preset ID (e.g. kinetic@1).")
    ap.add_argument("--show", action="store_true", help="Show parameter schema for --preset.")
    ap.add_argument("--set", dest="sets", action="append", default=[], help="Override knob key=value (repeatable).")
    ap.add_argument("--delta", help="Path to JSON file containing knob overrides.")
    ap.add_argument("--out", help="Output directory for generated files.")
    ap.add_argument("--preview", action="store_true", help="Capture headless PNG proof via Playwright.")
    args = ap.parse_args(argv)

    if args.list:
        cat = load_catalog()
        return emit({"v": 1, "ok": True, "presets": cat.get("presets", [])}, 0)

    if not args.preset:
        return emit({"v": 1, "ok": False, "err": "pass --list or --preset <id>"}, 2)

    try:
        pdir, manifest = resolve_preset(args.preset)
    except FileNotFoundError as exc:
        return emit({"v": 1, "ok": False, "err": str(exc)}, 3)
    except ValueError as exc:
        return emit({"v": 1, "ok": False, "err": str(exc)}, 2)

    if args.show:
        return emit({"v": 1, "ok": True, "id": manifest["id"], "params": manifest["params"]}, 0)

    if not args.out:
        return emit({"v": 1, "ok": False, "err": "--out <dir> is required to apply preset"}, 2)

    try:
        delta = parse_delta(args.sets, args.delta)
        effective = validate_and_merge(manifest, delta)
    except (ValueError, OSError, json.JSONDecodeError) as exc:
        return emit({"v": 1, "ok": False, "err": str(exc)}, 2)

    tmpl_path = pdir / manifest["template"]
    if not tmpl_path.is_file():
        return emit({"v": 1, "ok": False, "err": f"missing template: {tmpl_path.name}"}, 3)

    rendered = render_html(tmpl_path.read_text(encoding="utf-8"), effective)
    leftover = sorted(set(PLACEHOLDER_RE.findall(rendered)))
    if leftover:
        return emit({"v": 1, "ok": False, "err": f"unfilled placeholder(s): {', '.join(leftover)}"}, 5)

    out_dir = Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    html_out = out_dir / manifest.get("output", "index.html")
    html_out.write_text(rendered, encoding="utf-8")

    cfg = {
        "preset": manifest["id"],
        "effective": effective,
        "html_sha256": hashlib.sha256(rendered.encode("utf-8")).hexdigest()[:16],
    }
    (out_dir / "effective_config.json").write_text(json.dumps(cfg, indent=2) + "\n", encoding="utf-8")

    payload: dict[str, Any] = {
        "v": 1,
        "ok": True,
        "preset": manifest["id"],
        "out": str(html_out),
        "sha": cfg["html_sha256"],
    }

    if args.preview:
        png_out = out_dir / "preview.png"
        try:
            capture_preview(html_out, png_out, manifest)
            payload["preview"] = str(png_out)
        except FileNotFoundError as exc:
            return emit({"v": 1, "ok": False, "err": str(exc)}, 3)
        except Exception as exc:
            log_path = out_dir / "preview_error.log"
            log_path.write_text(f"{type(exc).__name__}: {exc}\n", encoding="utf-8")
            return emit({"v": 1, "ok": False, "err": str(exc)[:200], "log": str(log_path)}, 4)

    return emit(payload, 0)


if __name__ == "__main__":
    raise SystemExit(main())
