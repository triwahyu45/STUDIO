# Vlog Motion Recipes (100% Pure Code, Deterministic Playwright Ready)

Pure HTML/CSS/SVG/JS templates for `STUDIO` vlog motion graphics: no external images, no network fonts, no AI image generation. Every snippet is standalone and exposes `window.__setTime(t)` in seconds, so Playwright can render frame-exact stills or sequences by calling `window.__setTime(i / 30)` before each screenshot.

Capture pattern:

```python
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path("recipe.html").resolve()
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    page.goto(html.as_uri())
    page.wait_for_timeout(200)
    for i in range(90):
        page.evaluate(f"window.__setTime({i / 30:.6f})")
        page.screenshot(path=f"frames/{i:04d}.png")
    browser.close()
```

Machine-readable presets live in `presets/vlog_motion_presets.json`.

---

## 1. Easing & Timing Table

| Motion | CSS timing function | JS implementation | Overshoot | Duration | Use for |
|---|---|---|---:|---:|---|
| Pop-up | `cubic-bezier(0.2, 1.45, 0.45, 1)` | `spring(t, 320, 16, 1)` | 20.8% | 360ms | Telop pops, stickers, badges, keyword slams |
| Snappy slide | `cubic-bezier(0.16, 1, 0.3, 1)` | `spring(t, 420, 30, 1)` | 3.4% | 480ms | Lower-thirds, caption rows, panel entrances |
| Cinematic decel | `cubic-bezier(0.19, 1, 0.22, 1)` | `1 - Math.pow(1 - p, 5)` or `spring(t, 90, 26, 1)` | 0.0% | 900ms | Slow pushes, map settles, paper reveals, title fades |
| Soft float card | `cubic-bezier(0.22, 0.61, 0.36, 1)` | `spring(t, 180, 20, 1)` | 3.0% | 520ms | Travel/edu cards, gentle UI panels |
| Pin drop bounce | `cubic-bezier(0.2, 1.55, 0.4, 1)` | `spring(t, 360, 14, 1)` | 28.7% | 620ms | Map pin drop, stamps, markers |
| Counter settle | `cubic-bezier(0.16, 1, 0.3, 1)` | `spring(t, 240, 26, 1)` | 0.8% | 850ms | Money, time, progress numbers |
| 12fps doodle boil | `steps(1, end)` on `83ms` frame | quantize `tq = Math.floor(t * 12) / 12` | 0.0% | 83ms/frame | Hand-drawn line boil, pencil scribbles |

```javascript
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const seg = (t, start, dur) => clamp((t - start) / dur, 0, 1);
const spring = (t, stiffness, damping, mass = 1) => {
  if (t <= 0) return 0;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const env = Math.exp(-zeta * w0 * t);
    return 1 - env * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
};
```

CSS keyframes for non-Playwright or fallback use:

```css
@keyframes pop { from { opacity: 0; transform: scale(.55); } to { opacity: 1; transform: scale(1); } }
@keyframes slide { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
@keyframes decel { from { opacity: 0; transform: scale(1.06); } to { opacity: 1; transform: scale(1); } }
.pop { animation: pop .36s cubic-bezier(0.2, 1.45, 0.45, 1) both; }
.slide { animation: slide .48s cubic-bezier(0.16, 1, 0.3, 1) both; }
.decel { animation: decel .9s cubic-bezier(0.19, 1, 0.22, 1) both; }

/* True 12fps hand-drawn boil: 12 frames/sec = 83ms per step, hold between steps */
.boil {
  animation: doodle-boil 83ms steps(1, end) infinite;
  transform-origin: 50% 60%;
}
@keyframes doodle-boil {
  0%   { transform: rotate(-0.6deg) translate(0, 0); }
  33%  { transform: rotate(0.5deg) translate(0.8px, -0.6px); }
  66%  { transform: rotate(-0.3deg) translate(-0.5px, 0.5px); }
  100% { transform: rotate(0.6deg) translate(0.4px, 0.4px); }
}
```

SVG displacement filter for doodle boil (animate `seed` and small transforms only on 12fps steps):

```html
<svg width="0" height="0" aria-hidden="true">
  <filter id="doodleBoil" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="2" result="noise"/>
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</svg>
```

In deterministic mode: `const tq = Math.floor(t * 12) / 12;` then set `seed` from `[2, 5, 7, 11][Math.floor(tq * 12) % 4]` and set a tiny rotate/translate from the same integer step.

---

## 2. Typography & Lower-Third Hierarchy

Four complete tiers for 1920x1080 (all pure CSS, zero external font files required; stacks include safe fallbacks). Wrap any tier inside `.lower-third` for persistent lower-screen placement.

```css
.lower-third {
  position: absolute;
  left: 96px;
  bottom: 92px;
  max-width: 1180px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 20;
}
.tier-kicker {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font: 800 18px/1 ui-monospace, 'Cascadia Mono', Consolas, monospace;
  letter-spacing: .14em;
  text-transform: uppercase;
}

/* Tier 1: Variety Telop Bold Stroke */
.tier-variety {
  font-family: 'Arial Black', 'Segoe UI Black', Impact, system-ui, sans-serif;
  font-weight: 900;
  font-size: clamp(44px, 7vw, 96px);
  line-height: 1.02;
  letter-spacing: -0.02em;
  color: #ffffff;
  -webkit-text-stroke: 4px #151515;
  paint-order: stroke fill;
  text-shadow: 0 8px 0 #151515, 0 14px 24px rgba(0, 0, 0, 0.35);
  text-transform: uppercase;
}
.tier-variety .hl {
  color: #ffcf42;
  background: linear-gradient(transparent 58%, rgba(239, 85, 56, 0.92) 58%);
  padding: 0 8px;
}

/* Tier 2: Minimalist Clean Sans + Pill */
.tier-minimal {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: Inter, 'Segoe UI', system-ui, Arial, sans-serif;
  font-weight: 650;
  font-size: clamp(22px, 2.4vw, 34px);
  line-height: 1.2;
  color: #141414;
  background: #ffffff;
  border-radius: 999px;
  padding: 10px 24px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
}
.tier-minimal strong { font-weight: 800; color: #ef5538; }

/* Tier 3: Editorial Serif + Mono Meta */
.tier-editorial {
  padding-top: 14px;
  border-top: 2px solid rgba(247, 241, 227, 0.55);
  color: #f7f1e3;
}
.tier-editorial .title {
  font-family: Georgia, 'Times New Roman', serif;
  font-weight: 700;
  font-size: clamp(38px, 4.4vw, 64px);
  line-height: 0.98;
  letter-spacing: -0.015em;
}
.tier-editorial .meta {
  margin-top: 10px;
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-size: clamp(12px, 1vw, 15px);
  letter-spacing: .12em;
  text-transform: uppercase;
  color: #cfc6b4;
}

/* Tier 4: Cozy Hand-Lettered */
.tier-cozy {
  display: inline-block;
  font-family: 'Comic Sans MS', 'Segoe Print', 'Bradley Hand', cursive, system-ui;
  font-weight: 700;
  font-size: clamp(26px, 3.2vw, 44px);
  line-height: 1.15;
  color: #3b2a20;
  background: #fff7df;
  border: 3px solid #3b2a20;
  border-radius: 18px 24px 16px 26px;
  padding: 12px 26px;
  box-shadow: 4px 5px 0 #3b2a20;
  transform: rotate(-1.5deg);
}
.tier-cozy .accent { color: #ef5538; }
```

Hierarchy rule: one tier per beat. Use the variety tier only for single punch words, the minimal pill for calm captions, the editorial stack for map/essay labels, and the cozy tier inside 12fps doodle beats. Keep text inside the 9:16 safe zone when re-laying out vertically (`top >= 14%`, `bottom <= 78%`).

---

## 3. Five Copy-Pasteable Component Recipes

All five recipes are standalone `.html` documents (1920x1080), deterministic through `window.__setTime(t)`, and need zero external assets.

### Recipe 1 - Expressive Kinetic Telop / Caption

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #12132a; }
  .scene { width: 1920px; height: 1080px; display: grid; place-items: center; background: radial-gradient(circle at 50% 42%, #33306f 0%, #12132a 68%); font-family: 'Segoe UI', system-ui, Arial, sans-serif; }
  .telop-wrap { position: relative; isolation: isolate; text-align: center; padding: 0 120px; }
  .telop { position: relative; z-index: 0; font-family: 'Arial Black', 'Segoe UI Black', Impact, sans-serif; font-weight: 900; font-size: 118px; line-height: 1.02; color: #fff; letter-spacing: -0.02em; -webkit-text-stroke: 5px #141414; paint-order: stroke fill; text-shadow: 0 10px 0 #141414, 0 18px 30px rgba(0,0,0,.45); }
  .word { display: inline-block; margin: 0 14px 10px 0; transform-origin: 50% 70%; will-change: transform, opacity; }
  .word.hot { color: #ffcf42; }
  .highlight { position: absolute; left: 50%; bottom: 24px; height: 36px; width: 560px; margin-left: -280px; background: #ef5538; border-radius: 8px; transform-origin: 0 50%; z-index: -1; }
  .pill { display: inline-flex; align-items: center; gap: 12px; margin-top: 44px; padding: 14px 28px; border-radius: 999px; background: #fff; color: #172535; font-weight: 800; font-size: 30px; box-shadow: 0 10px 26px rgba(0,0,0,.32); }
  .dot { width: 14px; height: 14px; border-radius: 50%; background: #ef5538; }
</style>
</head>
<body>
<div class="scene">
  <div class="telop-wrap">
    <div class="telop" id="telop">
      <span class="word">WAIT,</span><span class="word">THIS</span><span class="word hot">CHANGED</span><span class="word">EVERYTHING.</span>
      <span class="highlight" id="highlight"></span>
    </div>
    <div class="pill" id="pill"><span class="dot"></span>ONE BEAT, ONE IDEA</div>
  </div>
</div>
<script>
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const seg = (t, start, dur) => clamp((t - start) / dur, 0, 1);
  const spring = (t, stiffness, damping, mass = 1) => {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const env = Math.exp(-zeta * w0 * t);
      return 1 - env * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  };
  const words = [...document.querySelectorAll('.word')];
  const highlight = document.querySelector('#highlight');
  const pill = document.querySelector('#pill');
  window.__setTime = (t) => {
    words.forEach((el, i) => {
      const start = 0.12 + i * 0.16;
      const p = spring(t - start, 320, 16);
      const pc = clamp(p, 0, 1.25);
      const scale = 0.52 + 0.48 * pc;
      const y = (1 - clamp(p, 0, 1.2)) * 34;
      const dir = i % 2 === 0 ? -5 : 5;
      const rot = (1 - clamp(p, 0, 1.2)) * dir;
      el.style.opacity = String(clamp(p * 3.2, 0, 1));
      el.style.transform = 'translateY(' + y + 'px) rotate(' + rot + 'deg) scale(' + scale + ')';
    });
    const hp = clamp(seg(t, 0.72, 0.34), 0, 1);
    highlight.style.transform = 'scaleX(' + hp + ')';
    highlight.style.opacity = String(clamp(hp * 2, 0, 1));
    const pp = spring(t - 0.92, 180, 20);
    pill.style.opacity = String(clamp(pp * 2.4, 0, 1));
    pill.style.transform = 'translateY(' + ((1 - clamp(pp, 0, 1.15)) * 24) + 'px) scale(' + (0.9 + 0.1 * clamp(pp, 0, 1.1)) + ')';
  };
  window.__setTime(0);
</script>
</body>
</html>
```

### Recipe 2 - Animated Map Route Pin & Curved SVG Arrow

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0e1b2b; }
  .scene { width: 1920px; height: 1080px; display: grid; place-items: center; background: radial-gradient(circle at 50% 45%, #1d3550 0%, #0b1522 72%); }
  .map-frame { position: relative; width: 1480px; height: 820px; border-radius: 34px; overflow: hidden; background: #14263a; box-shadow: 0 30px 70px rgba(0,0,0,.45), inset 0 0 0 2px rgba(255,255,255,.07); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .route { fill: none; stroke-width: 10; stroke-linecap: round; stroke-linejoin: round; }
  .route-glow { fill: none; stroke: rgba(255,207,66,.22); stroke-width: 28; stroke-linecap: round; filter: blur(4px); }
  .label { font: 700 24px ui-monospace, Consolas, monospace; letter-spacing: .12em; fill: #eaf2fb; }
  .sub { font: 600 18px ui-monospace, Consolas, monospace; letter-spacing: .08em; fill: #8fb3d1; }
  .kicker { position: absolute; left: 42px; top: 34px; padding: 10px 18px; border-radius: 999px; background: rgba(9,18,30,.78); color: #ffcf42; font: 800 22px 'Segoe UI', system-ui, Arial, sans-serif; letter-spacing: .1em; }
</style>
</head>
<body>
<div class="scene">
  <div class="map-frame">
    <div class="kicker" id="kicker">ROUTE 03</div>
    <svg viewBox="0 0 1480 820" role="img" aria-label="Animated route map">
      <defs>
        <pattern id="grid" width="74" height="74" patternUnits="userSpaceOnUse">
          <path d="M 74 0 L 0 0 0 74" fill="none" stroke="rgba(143,179,209,.16)" stroke-width="2"/>
        </pattern>
        <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#7dd3fc"/>
          <stop offset="1" stop-color="#ffcf42"/>
        </linearGradient>
        <filter id="pinShadow" x="-80%" y="-80%" width="260%" height="260%">
          <feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000000" flood-opacity="0.45"/>
        </filter>
      </defs>
      <rect width="1480" height="820" fill="#14263a"/>
      <rect width="1480" height="820" fill="url(#grid)"/>
      <path d="M0 610 C240 560 330 690 560 650 C820 604 980 720 1480 660 L1480 820 L0 820 Z" fill="rgba(45,212,191,.07)"/>
      <path d="M0 250 C260 190 420 300 690 250 C940 204 1160 260 1480 170" fill="none" stroke="rgba(125,211,252,.12)" stroke-width="16" stroke-linecap="round"/>
      <path id="routeGlow" class="route-glow" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="M170 600 C330 470 360 300 610 360 C820 410 820 600 1010 540 C1140 498 1210 330 1320 250"/>
      <path id="routeLine" class="route" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" stroke="url(#routeGrad)" d="M170 600 C330 470 360 300 610 360 C820 410 820 600 1010 540 C1140 498 1210 330 1320 250"/>
      <g id="arrowHead" opacity="0">
        <path d="M1320 250 L1262 268 L1288 302 Z" fill="#ffcf42"/>
      </g>
      <g transform="translate(170 600)">
        <circle r="10" fill="#7dd3fc"/>
        <circle r="22" fill="none" stroke="#7dd3fc" stroke-width="4" opacity=".55"/>
        <text x="-8" y="58" class="label">START</text>
      </g>
      <text x="1320" y="205" class="label" text-anchor="middle">FINISH</text>
      <text x="1320" y="232" class="sub" text-anchor="middle">40.7128N 74.0060W</text>
      <g transform="translate(1320 250)">
        <circle id="ripple" r="10" fill="none" stroke="#ffcf42" stroke-width="5" opacity="0"/>
        <g id="pin">
          <path d="M0 0 C-20 -20 -30 -34 -30 -50 A30 30 0 1 1 30 -50 C30 -34 20 -20 0 0 Z" fill="#ef5538" filter="url(#pinShadow)"/>
          <circle cx="0" cy="-50" r="12" fill="#fff7df"/>
          <circle cx="0" cy="-50" r="5" fill="#ef5538"/>
        </g>
      </g>
    </svg>
  </div>
</div>
<script>
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const seg = (t, start, dur) => clamp((t - start) / dur, 0, 1);
  const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
  const spring = (t, stiffness, damping, mass = 1) => {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const env = Math.exp(-zeta * w0 * t);
      return 1 - env * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  };
  const routeLine = document.querySelector('#routeLine');
  const routeGlow = document.querySelector('#routeGlow');
  const arrowHead = document.querySelector('#arrowHead');
  const pin = document.querySelector('#pin');
  const ripple = document.querySelector('#ripple');
  const kicker = document.querySelector('#kicker');
  window.__setTime = (t) => {
    const draw = easeOutCubic(seg(t, 0.15, 1.15));
    routeLine.style.strokeDashoffset = String(1 - draw);
    routeGlow.style.strokeDashoffset = String(1 - draw);
    arrowHead.style.opacity = String(clamp(seg(t, 1.14, 0.18), 0, 1));
    const drop = spring(t - 1.08, 360, 14);
    const bounce = clamp(drop, -0.25, 1.28);
    const dy = -150 * (1 - bounce);
    const ps = 0.78 + 0.22 * clamp(spring(t - 1.08, 320, 18), 0, 1.18);
    pin.setAttribute('transform', 'translate(0 ' + dy.toFixed(2) + ') scale(' + ps.toFixed(4) + ')');
    const rp = seg(t, 1.16, 0.55);
    ripple.setAttribute('r', String(10 + 64 * easeOutCubic(rp)));
    ripple.setAttribute('opacity', String(clamp(1 - rp, 0, 1) * 0.9));
    const kp = clamp(seg(t, 0.0, 0.28), 0, 1);
    kicker.style.opacity = String(kp);
    kicker.style.transform = 'translateY(' + ((1 - easeOutCubic(kp)) * 16) + 'px)';
  };
  window.__setTime(0);
</script>
</body>
</html>
```

### Recipe 3 - Floating Travel / Educational Info Card

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0f1b25; }
  .scene { width: 1920px; height: 1080px; display: grid; place-items: center; background: linear-gradient(135deg, #162b3a 0%, #0f1b25 55%, #3a2220 100%); font-family: 'Segoe UI', system-ui, Arial, sans-serif; }
  .travel-card { width: 820px; padding: 38px 42px 34px; border-radius: 30px; background: #fff7df; color: #29251f; border: 3px solid #29251f; box-shadow: 12px 14px 0 #171717, 0 26px 60px rgba(0,0,0,.35); transform-origin: 50% 60%; will-change: transform, opacity; }
  .card-head { display: flex; align-items: center; gap: 22px; padding-bottom: 22px; border-bottom: 2px dashed rgba(41,37,31,.3); }
  .badge { width: 92px; height: 92px; border-radius: 26px; display: grid; place-items: center; background: #ef5538; color: #fff7df; box-shadow: 4px 5px 0 #29251f; flex: 0 0 auto; }
  .badge svg { width: 54px; height: 54px; }
  .title { margin: 0; font: 700 46px/1.02 Georgia, 'Times New Roman', serif; letter-spacing: -0.01em; }
  .meta { margin-top: 8px; font: 600 18px ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: .12em; text-transform: uppercase; color: #7a5b41; }
  .rows { margin-top: 22px; display: grid; gap: 12px; }
  .row { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; padding: 12px 16px; border-radius: 14px; background: rgba(41,37,31,.055); will-change: transform, opacity; }
  .row .k { font: 800 17px ui-monospace, Consolas, monospace; letter-spacing: .1em; text-transform: uppercase; color: #7a5b41; }
  .row .v { font: 800 30px 'Segoe UI', system-ui, Arial, sans-serif; font-variant-numeric: tabular-nums; color: #29251f; }
  .row .v.hot { color: #ef5538; }
  .foot { margin-top: 22px; display: flex; justify-content: space-between; align-items: center; font: 700 18px 'Segoe UI', system-ui, Arial, sans-serif; color: #7a5b41; }
  .chip { padding: 7px 14px; border-radius: 999px; background: #29251f; color: #fff7df; font: 800 15px ui-monospace, Consolas, monospace; letter-spacing: .1em; }
</style>
</head>
<body>
<div class="scene">
  <div class="travel-card" id="card">
    <div class="card-head">
      <div class="badge" id="badge">
        <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 46 L26 22 L36 36 L44 26 L54 46 Z" fill="#fff7df"/><circle cx="46" cy="16" r="6" fill="#ffcf42"/></svg>
      </div>
      <div>
        <h2 class="title">Kyoto Detour</h2>
        <div class="meta">FIELD NOTE 03 / 35.0116N 135.7681E</div>
      </div>
    </div>
    <div class="rows">
      <div class="row"><span class="k">Total Spent</span><span class="v hot">$1,240</span></div>
      <div class="row"><span class="k">Next Stop</span><span class="v">Kyoto Station</span></div>
      <div class="row"><span class="k">Distance</span><span class="v">412 km</span></div>
    </div>
    <div class="foot"><span>Route 03 / 40.7128N 74.0060W</span><span class="chip">LIVE UPDATE</span></div>
  </div>
</div>
<script>
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const seg = (t, start, dur) => clamp((t - start) / dur, 0, 1);
  const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
  const spring = (t, stiffness, damping, mass = 1) => {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const env = Math.exp(-zeta * w0 * t);
      return 1 - env * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  };
  const card = document.querySelector('#card');
  const badge = document.querySelector('#badge');
  const rows = [...document.querySelectorAll('.row')];
  window.__setTime = (t) => {
    const p = spring(t - 0.1, 180, 20);
    const pc = clamp(p, 0, 1.15);
    card.style.opacity = String(clamp(p * 2.6, 0, 1));
    card.style.transform = 'translateY(' + ((1 - pc) * 46) + 'px) scale(' + (0.9 + 0.1 * pc) + ') rotate(' + ((1 - clamp(p, 0, 1)) * 1.6) + 'deg)';
    const bp = spring(t - 0.28, 320, 16);
    badge.style.transform = 'rotate(' + ((1 - clamp(bp, 0, 1.15)) * -14) + 'deg) scale(' + (0.72 + 0.28 * clamp(bp, 0, 1.15)) + ')';
    rows.forEach((row, i) => {
      const rp = easeOutCubic(seg(t, 0.36 + i * 0.11, 0.42));
      row.style.opacity = String(rp);
      row.style.transform = 'translateX(' + ((1 - rp) * 28) + 'px)';
    });
  };
  window.__setTime(0);
</script>
</body>
</html>
```

### Recipe 4 - Paper-Cut / Collage Reveal

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #172535; }
  .scene { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: radial-gradient(circle at 50% 44%, #263e57 0%, #101c2a 70%); }
  .grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(140,157,170,.12) 2px, transparent 2px), linear-gradient(90deg, rgba(140,157,170,.12) 2px, transparent 2px); background-size: 72px 72px; }
  .paper-back { position: absolute; left: 440px; top: 250px; width: 1040px; height: 580px; background: #ef5538; transform-origin: 50% 50%; }
  .paper { position: absolute; left: 420px; top: 230px; width: 1040px; height: 580px; padding: 52px 62px; background: #fff7df; color: #2a251f; transform-origin: 50% 50%; overflow: hidden; clip-path: polygon(0 0, 100% 3%, 97% 19%, 100% 38%, 96% 57%, 100% 76%, 98% 97%, 0 100%, 3% 80%, 0 60%, 4% 40%, 0 20%); }
  .paper .kicker { font: 800 20px ui-monospace, Consolas, monospace; letter-spacing: .16em; color: #ef5538; text-transform: uppercase; }
  .paper h2 { margin: 18px 0 0; font: 700 86px/0.96 Georgia, 'Times New Roman', serif; letter-spacing: -0.02em; }
  .paper p { margin: 24px 0 0; max-width: 760px; font: 600 28px/1.35 'Segoe UI', system-ui, Arial, sans-serif; color: #6b5a49; }
  .paper .stamp { position: absolute; right: 58px; bottom: 52px; padding: 14px 22px; border: 5px solid #ef5538; color: #ef5538; font: 900 30px 'Arial Black', Impact, sans-serif; letter-spacing: .06em; transform: rotate(-5deg); }
  .tape { position: absolute; width: 190px; height: 46px; background: rgba(255,207,66,.75); box-shadow: 0 3px 8px rgba(0,0,0,.22); }
  .tape.left { left: 366px; top: 202px; transform: rotate(-8deg); }
  .tape.right { left: 1296px; top: 752px; transform: rotate(6deg); }
</style>
</head>
<body>
<div class="scene">
  <div class="grid"></div>
  <div class="paper-back" id="paperBack"></div>
  <div class="paper" id="paper">
    <div class="kicker">Scrapbook / Field Notes</div>
    <h2>THE TRIP THAT<br>CHANGED THE WORK</h2>
    <p>Paper layers, torn edges, and one clear headline. Cut on the narration beat, then hold long enough to read.</p>
    <div class="stamp">KYOTO 03</div>
  </div>
  <div class="tape left" id="tapeL"></div>
  <div class="tape right" id="tapeR"></div>
</div>
<script>
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const seg = (t, start, dur) => clamp((t - start) / dur, 0, 1);
  const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
  const FULL = [[0,0],[100,3],[97,19],[100,38],[96,57],[100,76],[98,97],[0,100],[3,80],[0,60],[4,40],[0,20]];
  const HIDDEN = FULL.map(([x, y]) => [0, y]);
  const paper = document.querySelector('#paper');
  const paperBack = document.querySelector('#paperBack');
  const tapeL = document.querySelector('#tapeL');
  const tapeR = document.querySelector('#tapeR');
  window.__setTime = (t) => {
    const p = easeOutCubic(seg(t, 0.12, 0.68));
    const pts = FULL.map(([fx, fy], i) => {
      const x = HIDDEN[i][0] + (fx - HIDDEN[i][0]) * p;
      return x.toFixed(2) + '% ' + fy + '%';
    });
    paper.style.clipPath = 'polygon(' + pts.join(', ') + ')';
    paper.style.transform = 'translateY(' + ((1 - p) * 24) + 'px) rotate(' + ((1 - p) * -4.5 - 1.2) + 'deg) scale(' + (0.96 + 0.04 * p) + ')';
    paper.style.filter = 'drop-shadow(' + (10 + 6 * p) + 'px ' + (14 + 6 * p) + 'px 0 rgba(15,12,10,.42))';
    paperBack.style.transform = 'translate(' + (10 + 12 * p) + 'px, ' + (12 + 12 * p) + 'px) rotate(' + ((1 - p) * -4.5 + 1.4) + 'deg) scale(' + (0.96 + 0.04 * p) + ')';
    const tp = easeOutCubic(seg(t, 0.5, 0.35));
    tapeL.style.opacity = String(tp);
    tapeR.style.opacity = String(tp);
    tapeL.style.transform = 'rotate(-8deg) translateY(' + ((1 - tp) * -18) + 'px)';
    tapeR.style.transform = 'rotate(6deg) translateY(' + ((1 - tp) * 18) + 'px)';
  };
  window.__setTime(0);
</script>
</body>
</html>
```

### Recipe 5 - Animated Progress / Money / Time Counter HUD

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0b1522; }
  .scene { width: 1920px; height: 1080px; display: flex; align-items: flex-start; justify-content: flex-start; padding: 84px; background: radial-gradient(circle at 70% 20%, #24405a 0%, #0b1522 70%); font-family: 'Segoe UI', system-ui, Arial, sans-serif; }
  .hud { width: 760px; padding: 30px 34px 28px; border-radius: 26px; background: rgba(10,20,32,.86); border: 2px solid rgba(125,211,252,.26); box-shadow: 0 26px 60px rgba(0,0,0,.42); color: #eaf2fb; transform-origin: 0 50%; will-change: transform, opacity; }
  .hud-top { display: flex; justify-content: space-between; align-items: center; font: 800 17px ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: .14em; color: #8fb3d1; text-transform: uppercase; }
  .live { display: inline-flex; align-items: center; gap: 8px; color: #7dd3fc; }
  .live i { width: 10px; height: 10px; border-radius: 50%; background: #2dd4bf; box-shadow: 0 0 16px #2dd4bf; display: inline-block; }
  .money { margin-top: 12px; font: 900 92px/1 'Segoe UI', system-ui, Arial, sans-serif; letter-spacing: -0.035em; font-variant-numeric: tabular-nums; color: #fff; }
  .money span { color: #ffcf42; }
  .subrow { margin-top: 8px; display: flex; justify-content: space-between; align-items: baseline; font: 700 21px ui-monospace, Consolas, monospace; color: #8fb3d1; font-variant-numeric: tabular-nums; }
  .subrow b { color: #eaf2fb; font-size: 26px; }
  .bar-track { margin-top: 22px; height: 22px; border-radius: 999px; background: rgba(125,211,252,.14); overflow: hidden; box-shadow: inset 0 2px 6px rgba(0,0,0,.35); }
  .bar-fill { height: 100%; width: 100%; border-radius: 999px; background: linear-gradient(90deg, #7dd3fc 0%, #2dd4bf 55%, #ffcf42 100%); transform-origin: 0 50%; }
  .bar-labels { margin-top: 10px; display: flex; justify-content: space-between; font: 700 17px ui-monospace, Consolas, monospace; letter-spacing: .08em; color: #8fb3d1; }
</style>
</head>
<body>
<div class="scene">
  <div class="hud" id="hud">
    <div class="hud-top"><span>Challenge HUD</span><span class="live"><i></i>Live</span></div>
    <div class="money" id="money">$<span id="moneyValue">0</span></div>
    <div class="subrow"><span>ELAPSED <b id="timeValue">00:00</b></span><span>GOAL <b>$1,500</b></span></div>
    <div class="bar-track"><div class="bar-fill" id="barFill"></div></div>
    <div class="bar-labels"><span id="pctLabel">0%</span><span>ROAD TO GOAL</span></div>
  </div>
</div>
<script>
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const spring = (t, stiffness, damping, mass = 1) => {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const env = Math.exp(-zeta * w0 * t);
      return 1 - env * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  };
  const TARGET_MONEY = 1240;
  const TARGET_PCT = 0.82;
  const DURATION_SEC = 13;
  const hud = document.querySelector('#hud');
  const moneyValue = document.querySelector('#moneyValue');
  const timeValue = document.querySelector('#timeValue');
  const barFill = document.querySelector('#barFill');
  const pctLabel = document.querySelector('#pctLabel');
  window.__setTime = (t) => {
    const p = clamp(spring(t - 0.15, 240, 26), 0, 1.012);
    const pClamped = clamp(p, 0, 1);
    const money = Math.round(TARGET_MONEY * pClamped);
    moneyValue.textContent = money.toLocaleString('en-US');
    barFill.style.transform = 'scaleX(' + clamp(p * 1.0, 0, 1.012) + ')';
    const pct = Math.round(TARGET_PCT * pClamped * 100);
    pctLabel.textContent = pct + '%';
    const secs = Math.min(DURATION_SEC, Math.floor(DURATION_SEC * pClamped));
    timeValue.textContent = '00:' + String(secs).padStart(2, '0');
    const enter = clamp(spring(t - 0.04, 180, 20), 0, 1.12);
    hud.style.opacity = String(clamp(enter * 2.4, 0, 1));
    hud.style.transform = 'translateY(' + ((1 - enter) * 28) + 'px) scale(' + (0.94 + 0.06 * enter) + ')';
  };
  window.__setTime(0);
</script>
</body>
</html>
```

---

## 4. Layout Guardrails

- Keep one primary motion beat per 3-5s reset; never animate more than two components at full amplitude at once.
- Use `spring()` with the exact stiffness/damping table so 30fps sampling shows the overshoot cleanly in 2-4 frames, then settles.
- Prefer `transform`, `opacity`, `clip-path`, `stroke-dashoffset`, and `filter: drop-shadow` only; avoid layout-thrashing properties during capture.
- For 9:16 vertical re-layout, scale the 1920x1080 stage by `scale(0.5625)` or rebuild the container at `1080x1920` and move cards inside safe margins (`top >= 14%`, `bottom <= 78%`, `right >= 120px`).
- Every component must render at `window.__setTime(0)` with no console error and only pure code assets (HTML/CSS/SVG/JS). Zero network requests.
