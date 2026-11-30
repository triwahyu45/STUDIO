import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))

from media_prep import ab_compare, dissect_reference, export_platform, export_tiktok_hd, probe_media  # noqa: E402


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        d = Path(tmp)
        src = d / "sample.mp4"
        tt = d / "sample_tiktok.mp4"
        audit_dir = d / "ref_audit"
        ab_out = d / "ab.jpg"

        # Generate synthetic 1-second 360x640 video + sine audio via FFmpeg lavfi
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "testsrc2=size=360x640:rate=30:duration=1",
                "-f",
                "lavfi",
                "-i",
                "sine=frequency=440:duration=1",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                str(src),
            ],
            check=True,
        )

        p = probe_media(src, with_loudness=True, with_cuts=True)
        assert p["video"]["resolution"] == "360x640", p
        assert p["loudness"]["integrated_lufs"] is not None, p

        res_tt = export_tiktok_hd(src, tt, preset="ultrafast", crf=23)
        assert res_tt["video"]["resolution"] == "1080x1920", res_tt
        assert res_tt["video"]["fps"] == 60.0, res_tt
        assert res_tt["fast_start_ok"] is True, res_tt
        assert res_tt["under_72mb"] is True, res_tt

        yt_out = d / "sample_yt.mp4"
        res_yt = export_platform(src, yt_out, platform="yt-1080", preset="ultrafast", crf=23)
        assert res_yt["video"]["resolution"] == "1920x1080" and res_yt["video"]["fps"] == 60.0, res_yt
        assert res_yt["fast_start_ok"] is True, res_yt

        dis = dissect_reference(src, audit_dir, max_scenes=3)
        assert dis["contact_sheet"] and Path(dis["contact_sheet"]).is_file(), dis
        assert len(dis["keyframes"]) >= 2, dis

        ab = ab_compare(Path(dis["keyframes"][0]), Path(dis["keyframes"][0]), ab_out, height=320)
        assert Path(ab["output"]).is_file() and ab["ssim"] == 1.0, ab

        print(
            f"ALL STUDIO MEDIA_PREP TESTS PASSED! "
            f"(tiktok={res_tt['video']['resolution']}@{res_tt['video']['fps']}fps, "
            f"fastStart={res_tt['fast_start_ok']}, ssim={ab['ssim']})"
        )


if __name__ == "__main__":
    main()
