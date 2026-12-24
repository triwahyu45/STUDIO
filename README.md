# STUDIO — Local AI Video Director & Production Suite

![STUDIO preview](social-preview.jpg)

AI Agent Skill for **Antigravity**, **Claude Code**, and **OpenAI Codex**. End-to-end local video production: talking-head auto-editor (20 presets + depth-text), 24+ 2D/2.5D motion graphics, 19+ procedural 3D Three.js styles, multi-provider TTS, BGM ducking, and 9:16 vertical kinematics.

---

## Real Output Showcase (100% Local Code-to-MP4, 60fps)

| *The Cure* — 3D Curved OLED VS Code MV | *Arduino `delay()` vs `millis()`* — 9:16 Explainer | *LKS 2026 Fase C1* — Engineering Explainer |
| :---: | :---: | :---: |
| ![The Cure VS Code MV](https://raw.githubusercontent.com/triwahyu45/ARSENAL/main/assets/showcase/showcase_the_cure.jpg) | ![Arduino Delay vs Millis](https://raw.githubusercontent.com/triwahyu45/ARSENAL/main/assets/showcase/showcase_delay_millis.jpg) | ![LKS 2026 Fase C1](https://raw.githubusercontent.com/triwahyu45/ARSENAL/main/assets/showcase/showcase_lks_c1.jpg) |

---

## Quick Install (Claude Code / Codex / Antigravity)

Clone this skill into your agent's global or project skills directory:

| Agent | Global Install Path | Project-Local Path |
| :--- | :--- | :--- |
| **Antigravity** | Global Antigravity skills dir | `.agents/skills/STUDIO` |
| **Claude Code** | `~/.claude/skills/STUDIO` | `.claude/skills/STUDIO` |
| **OpenAI Codex** | `~/.codex/skills/STUDIO` | `.agents/skills/STUDIO` |

```bash
# Example (Antigravity / Claude Code / Codex — pick your path):
git clone https://github.com/triwahyu45/STUDIO.git ~/.claude/skills/STUDIO
```

---

## Requirements & Dependencies (For Agents)

- **Runtime / Tools**: **Python 3.10+**, **FFmpeg**, **Node.js 18+** (for Remotion/Three.js), **faster-whisper** (local STT), **Playwright** (optional IG/web reference capture)
- **MCP Servers**: Optional: `kura` (3D asset vault + 8 external repos), `ffmpeg-skill` / `kinocut` (timeline/cut helpers); pair with `SONIC` (`earshot`, `edge-tts-mcp`) for audio
- **Related Skills**: Pairs with [`KURA`](https://github.com/triwahyu45/KURA) (3D asset vault), [`DIRECTOR`](https://github.com/triwahyu45/DIRECTOR), [`SAMURAI`](https://github.com/triwahyu45/SAMURAI), [`SONIC`](https://github.com/triwahyu45/SONIC) (audio/TTS/SFX), & [`ATELIER`](https://github.com/triwahyu45/ATELIER) (Blender PBR)
- **API Keys / Secrets**: None for local mode (`faster-whisper`, `FFmpeg`, Three.js/Remotion).

```json
{
  "mcpServers": {
    "edge-tts-mcp": {
      "command": "uvx",
      "args": ["--with", "mcp[cli]<2", "--from", "edge-tts-mcp==0.1.1", "edge_tts_mcp"]
    }
  }
}
```

---

## Included Files

- `SKILL.md` — Router, non-negotiable production rules, & Self-Audit Gate
- `scripts/analyze_footage.py` — Silence & viral clip scoring analyzer
- `scripts/media_prep.py` — Media probe, TikTok/Reels/Shorts/YouTube HD exporter, contact-sheet dissector, & SSIM A/B comparator
- `scripts/fetch_web_mv_assets.py` — Project-agnostic 100% pure-web MV asset fetcher (iTunes/Spotify artwork, stitched light street map tiles, official 512px app icons, offline Google Fonts `.woff2`, & SHA-256 `manifest.json` verifier)
- `references/` — `motion-physics-engine.md`, `motionsmith-agency-craft.md`, `dark-grid-ui-explainer.md`, `editorial-data-reel.md`, `talking-head-presets.md`, `mograph-24-styles.md`, `motion3d-19-styles.md`, `video-director-pipeline.md`, `rea-video-forensics.md`, `3d-kinematics-engine.md`, `vertical-9-16-recipes.md`, `remotion-and-story-shorts.md`, `open-source-video-stack.md`, `motlab-canvas-engine.md`, `ae-kinetic-mv-rig.md`, `mobile-os-replication-kit.md`, `ascii-glyph-cinema.md`, `ae-pr-to-web-translation.md`, `zelva-2d-world-3d-camera.md`, `web-2d-puppet-rig.md`

## When to Trigger / Search Keywords

`studio`, `talking-head edit`, `reels`, `tiktok`, `youtube shorts`, `explainer video`, `remotion`, `tts`, `audio ducking`, `cut dead air`, `rea-video`, `VIDEO.md`, `shot breakdown`, `mobile os mv`, `pure-web asset fetcher`, `web 2d puppet`, `smart bone`, `webcodecs mp4`, `moho web`, `dark-grid-ui`, `editorial data reel`, `waffle chart`, `pixel mascot`

## Optional Support (Global & Indonesia)

All ARSENAL skills are **100% free & open source (MIT License)**. If this skill saved you time or helped your project, any optional tip genuinely helps keep it maintained and free for everyone!

| Platform | Best For | Payment Methods |
| :--- | :--- | :--- |
| **Direct QRIS** | **Indonesia · 0% Fee (Scan below)** | All m-Banking & E-Wallets (GoPay · DANA · OVO · ShopeePay) |
| [**SociaBuzz TRIBE**](https://sociabuzz.com/triwahyu45/tribe) | **Global / International** | PayPal · Visa · Mastercard · Amex · UnionPay · Apple Pay · Google Pay |
| [**Trakteer**](https://trakteer.id/triwahyu45) | **Indonesia** | QRIS · GoPay · DANA · OVO · Bank Transfer |
| [**Saweria**](https://saweria.co/triwahyu45) | **Indonesia** | QRIS · GoPay · DANA · OVO · ShopeePay · Virtual Account |

<p align="center">
  <img src="https://raw.githubusercontent.com/triwahyu45/ARSENAL/main/docs/assets/qris-detronics.png" width="220" alt="Direct QRIS DETRONICS ID - ELECTRONICS NMID ID1026581652942" /><br />
  <sub><b>DETRONICS ID - ELECTRONICS</b> · NMID: <code>ID1026581652942</code> · <a href="https://raw.githubusercontent.com/triwahyu45/ARSENAL/main/docs/assets/qris-detronics.png">Download QRIS</a></sub>
</p>

More skills, live demos & audio: [**ARSENAL Launcher**](https://triwahyu45.github.io/ARSENAL/#support-hub) · [**GitHub Hub**](https://github.com/triwahyu45/ARSENAL)
