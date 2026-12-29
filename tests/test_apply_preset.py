#!/usr/bin/env python3
"""Tests for STUDIO standalone preset engine (scripts/apply_preset.py)."""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
SCRIPT = SKILL_ROOT / "scripts" / "apply_preset.py"


def run_cli(*args: str, script: Path = SCRIPT) -> tuple[int, dict]:
    res = subprocess.run([sys.executable, "-B", str(script), *args], capture_output=True, text=True)
    assert res.stdout.strip(), f"empty stdout (rc={res.returncode}, stderr={res.stderr})"
    return res.returncode, json.loads(res.stdout.strip().splitlines()[-1])


class TestApplyPreset(unittest.TestCase):
    def test_list_and_show(self) -> None:
        rc, data = run_cli("--list")
        self.assertEqual(rc, 0)
        self.assertTrue(any(p["id"] == "kinetic@1" for p in data["presets"]))
        rc2, schema = run_cli("--preset", "kinetic@1", "--show")
        self.assertEqual(rc2, 0)
        self.assertEqual(sorted(schema["params"].keys()), ["accent", "title"])

    def test_rejects_unknown_knob_and_bad_values(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            rc, data = run_cli("--preset", "kinetic@1", "--set", "bogus=1", "--out", td)
            self.assertEqual(rc, 2)
            self.assertIn("unknown knob", data["err"])

            rc2, data2 = run_cli("--preset", "kinetic@1", "--set", "accent=red", "--out", td)
            self.assertEqual(rc2, 2)
            self.assertIn("#RRGGBB", data2["err"])

            rc3, _ = run_cli("--preset", "missing@9", "--out", td)
            self.assertEqual(rc3, 3)

    def test_both_knobs_visibly_change_output_html(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            rc1, d1 = run_cli("--preset", "kinetic@1", "--out", str(base / "default"))
            self.assertEqual(rc1, 0)
            rc2, d2 = run_cli(
                "--preset", "kinetic@1",
                "--set", "title=ORBIT LAUNCH",
                "--set", "accent=#00e5ff",
                "--out", str(base / "custom"),
            )
            self.assertEqual(rc2, 0)
            self.assertNotEqual(d1["sha"], d2["sha"])

            html_default = (base / "default" / "index.html").read_text(encoding="utf-8")
            html_custom = (base / "custom" / "index.html").read_text(encoding="utf-8")
            self.assertIn("SHIP", html_default)
            self.assertIn("#e84b36", html_default)
            self.assertIn("ORBIT", html_custom)
            self.assertIn("LAUNCH", html_custom)
            self.assertNotIn("SHIP", html_custom)
            self.assertIn("#00e5ff", html_custom)
            self.assertIn("0, 229, 255", html_custom)
            self.assertNotIn("#e84b36", html_custom)

    def test_html_escapes_title_input(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            rc, _ = run_cli("--preset", "kinetic@1", "--set", "title=<script>alert(1)</script>", "--out", td)
            self.assertEqual(rc, 0)
            txt = (Path(td) / "index.html").read_text(encoding="utf-8")
            self.assertNotIn("<script>alert(1)</script>", txt)
            self.assertIn("&lt;SCRIPT&gt;", txt)

    def test_standalone_extracted_copy_works_offline(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            isolated = Path(td) / "studio_standalone"
            (isolated / "scripts").mkdir(parents=True)
            shutil.copy2(SCRIPT, isolated / "scripts" / "apply_preset.py")
            shutil.copytree(SKILL_ROOT / "assets" / "presets", isolated / "assets" / "presets")
            out_dir = Path(td) / "build"
            rc, data = run_cli(
                "--preset", "kinetic@1",
                "--set", "title=HELLO WORLD",
                "--set", "accent=#22c55e",
                "--out", str(out_dir),
                script=isolated / "scripts" / "apply_preset.py",
            )
            self.assertEqual(rc, 0)
            self.assertTrue(data["ok"])
            self.assertTrue((out_dir / "effective_config.json").is_file())

    def test_real_preview_pixels_differ_when_knobs_change(self) -> None:
        try:
            import playwright  # noqa: F401
        except ImportError:
            self.skipTest("playwright not installed")
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            rc1, _ = run_cli("--preset", "kinetic@1", "--preview", "--out", str(base / "a"))
            rc2, _ = run_cli(
                "--preset", "kinetic@1",
                "--set", "title=ORBIT LAUNCH",
                "--set", "accent=#00e5ff",
                "--preview",
                "--out", str(base / "b"),
            )
            self.assertEqual(rc1, 0)
            self.assertEqual(rc2, 0)
            ha = hashlib.sha256((base / "a" / "preview.png").read_bytes()).hexdigest()
            hb = hashlib.sha256((base / "b" / "preview.png").read_bytes()).hexdigest()
            self.assertNotEqual(ha, hb, "preview PNG must visibly change when knobs change")

    def test_data_stat_preset_and_int_validation(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            rc_bad, _ = run_cli("--preset", "data-stat@1", "--set", "percent=150", "--out", td)
            self.assertEqual(rc_bad, 2)
            out_dir = Path(td) / "stat"
            rc, _ = run_cli(
                "--preset", "data-stat@1",
                "--set", "label=STORY STRUCTURE",
                "--set", "value=93.2%",
                "--set", "percent=93",
                "--set", "caption=Verified on 61,608 parallel stories.",
                "--set", "accent=#f59e0b",
                "--out", str(out_dir),
            )
            self.assertEqual(rc, 0)
            txt = (out_dir / "index.html").read_text(encoding="utf-8")
            self.assertIn("93.2%", txt)
            self.assertIn("width:93%", txt)
            self.assertIn("#f59e0b", txt)
            self.assertIn("245, 158, 11", txt)


if __name__ == "__main__":
    unittest.main()
