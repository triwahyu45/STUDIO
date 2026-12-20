"""Offline unit tests for STUDIO wavefront_math.py."""
from __future__ import annotations

from contextlib import redirect_stdout
import importlib.util
import io
import json
import math
from pathlib import Path
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "wavefront_math.py"
spec = importlib.util.spec_from_file_location("wavefront_math", SCRIPT)
assert spec and spec.loader
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


class WavefrontMathTests(unittest.TestCase):
    def test_idle_and_windup_phases(self) -> None:
        idle = mod.wavefront_state(t=0.05, distance=4.0, t_strike=0.4, windup_s=0.2)
        self.assertEqual(idle["phase"], "idle")
        self.assertEqual(idle["anticipation"], 0.0)
        wu = mod.wavefront_state(t=0.30, distance=4.0, t_strike=0.4, windup_s=0.2)
        self.assertEqual(wu["phase"], "windup")
        self.assertLess(wu["anticipation"], 0.0)

    def test_exact_three_frame_hitstop(self) -> None:
        track = mod.generate_track(duration=1.5, fps=30.0, distance=6.0, t_strike=0.4, speed=8.0, windup_s=0.2, hit_stop_frames=3, echo_gap=1.6)
        hitstops = [f for f in track["frames"] if f["phase"] == "hitstop"]
        self.assertEqual(len(hitstops), 3)
        for f in hitstops:
            self.assertEqual(f["radius"], 0.0)
            self.assertEqual(f["impact_flash"], 1.0)

    def test_monotonic_radius_and_echo_lags_lead(self) -> None:
        track = mod.generate_track(duration=2.0, fps=30.0, distance=4.0, t_strike=0.3, speed=8.0, windup_s=0.2, hit_stop_frames=3, echo_gap=2.0)
        waves = [f for f in track["frames"] if f["phase"] == "wave"]
        radii = [f["radius"] for f in waves]
        self.assertEqual(radii, sorted(radii))
        peak_lead = max(waves, key=lambda f: f["lead_energy"])
        peak_echo = max(waves, key=lambda f: f["echo_energy"])
        self.assertLess(peak_lead["t"], peak_echo["t"])

    def test_prop_reaction_settles_without_nan(self) -> None:
        late = mod.wavefront_state(t=5.0, distance=4.0, t_strike=0.3, speed=8.0, fps=30.0)
        self.assertFalse(any(math.isnan(v) or math.isinf(v) for v in late.values() if isinstance(v, (int, float))))
        self.assertGreater(late["world_reveal"], 0.99)
        self.assertLess(abs(late["prop_impulse"]), 0.01)

    def test_cli_json_export(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            code = mod.main(["--duration", "1.5", "--fps", "30", "--strike", "0.4", "--distance", "6.0", "--json"])
        self.assertEqual(code, 0)
        data = json.loads(buf.getvalue())
        self.assertEqual(data["total_frames"], 45)
        self.assertEqual(len(data["frames"]), 45)


if __name__ == "__main__":
    unittest.main()
