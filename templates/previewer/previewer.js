(() => {
  const IS_HTTP = location.protocol.startsWith('http');
  const DRAFT_KEY = 'studio_nle_state_v1';
  const KW_DEFAULT = ['demo','studio','timeline','preview','layer','proxy','render','keyframe'];
  const DEF_TR = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1, perspective: 900, opacity: 1 };

  let fxUndoPushed = false;
  let subUndoPushed = false;
  let elUndoPushed = false;
  let mixerUndoPushed = false;
  let state = null;
  let activeIdx = 0;
  let selectedElId = null;
  let pxPerSec = 4.5;
  let seqTime = 0;
  let isPlaying = false;
  let loopClip = false;
  let showOverlays = true;
  let showSafe = false;
  let useProxies = true;
  let dirty = false;
  let loadToken = 0;
  let lastSfxKey = '';
  const firedSfxKeys = new Set();
  let bgmPreview = false;
  let dragCtx = null;
  let draggingHead = false;
  let undoStack = [];
  let redoStack = [];
  let runtimeBlobSrc = {};

  const video = document.getElementById('prog-video');
  const demoCanvas = document.getElementById('demo-canvas');
  const demoCtx = demoCanvas.getContext('2d');
  let demoClock = 0;
  let demoLastTs = 0;
  function isDemoClip(c) { return !!(c && !runtimeBlobSrc[c.tag] && (!c.src || String(c.src).startsWith('demo:'))); }
  function isDemoUrl(u) { return !u || String(u).startsWith('demo:'); }
  function drawDemoFrame(c, localT) {
    const w = demoCanvas.width, h = demoCanvas.height;
    const isCut = c.tag !== '01_intro';
    const g = demoCtx.createLinearGradient(0, 0, w, h);
    if (isCut) { g.addColorStop(0, '#0b192c'); g.addColorStop(0.55, '#0f3d3e'); g.addColorStop(1, '#111827'); }
    else { g.addColorStop(0, '#0f172a'); g.addColorStop(0.55, '#1e3a5f'); g.addColorStop(1, '#111827'); }
    demoCtx.fillStyle = g; demoCtx.fillRect(0, 0, w, h);
    demoCtx.strokeStyle = 'rgba(148,163,184,0.12)'; demoCtx.lineWidth = 1;
    const off = (localT * 48) % 64;
    for (let x = off; x < w; x += 64) { demoCtx.beginPath(); demoCtx.moveTo(x, 0); demoCtx.lineTo(x, h); demoCtx.stroke(); }
    for (let y = off; y < h; y += 64) { demoCtx.beginPath(); demoCtx.moveTo(0, y); demoCtx.lineTo(w, y); demoCtx.stroke(); }
    const cx = w * 0.5 + Math.sin(localT * 1.4) * 90, cy = h * 0.44 + Math.cos(localT * 1.1) * 28;
    demoCtx.beginPath(); demoCtx.arc(cx, cy, 86 + Math.sin(localT * 3) * 10, 0, Math.PI * 2);
    demoCtx.strokeStyle = isCut ? 'rgba(52,211,153,0.72)' : 'rgba(56,189,248,0.72)'; demoCtx.lineWidth = 6; demoCtx.stroke();
    demoCtx.fillStyle = '#f8fafc'; demoCtx.font = 'bold 46px Consolas, monospace'; demoCtx.textAlign = 'center';
    demoCtx.fillText(c.tag.toUpperCase() + '  •  DEMO CANVAS', w / 2, h * 0.43);
    demoCtx.fillStyle = '#94a3b8'; demoCtx.font = '600 22px Segoe UI, sans-serif';
    demoCtx.fillText('Offline file:/// preview • t=' + localT.toFixed(2) + 's / ' + c.dur.toFixed(2) + 's', w / 2, h * 0.51);
    const pct = Math.max(0, Math.min(1, localT / Math.max(0.1, c.dur)));
    demoCtx.fillStyle = 'rgba(255,255,255,0.16)'; demoCtx.fillRect(w * 0.25, h * 0.58, w * 0.5, 10);
    demoCtx.fillStyle = isCut ? '#34d399' : '#38bdf8'; demoCtx.fillRect(w * 0.25, h * 0.58, w * 0.5 * pct, 10);
  }
  const preloadVideo = document.getElementById('preload-video');
  const bgmAudio = document.getElementById('bgm-audio');
  const bgmAudition = document.getElementById('bgm-audition');
  let bgmPendingSeek = null;
  let bgmLoadToken = 0;
  let auditionPlaying = false;
  const B32_CHARS = '0123456789abcdefghijklmnopqrstuv';
  const SVG_EYE_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const SVG_EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9"/><path d="M9.9 5.2A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';
  const SVG_LOCK_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const SVG_LOCK_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></svg>';
  bgmAudio.addEventListener('loadedmetadata', () => {
    if (bgmPendingSeek !== null && Number.isFinite(bgmAudio.duration) && bgmAudio.duration > 0.1) {
      const targetT = Math.max(0, bgmPendingSeek % bgmAudio.duration);
      bgmPendingSeek = null;
      try { bgmAudio.currentTime = targetT; } catch (_) {}
      if (isPlaying && findBgmSpanAt(seqTime) && effectiveGain('a2') > 0.001) {
        bgmAudio.volume = Math.min(1, effectiveGain('a2') * getBgmSpanGain(seqTime));
        bgmAudio.muted = false;
        bgmAudio.play().catch(() => {});
      }
    }
  });
  function stopAudition() {
    if (!auditionPlaying && bgmAudition.paused) return;
    bgmAudition.pause();
    auditionPlaying = false;
    bgmPreview = false;
    const btn = document.getElementById('btn-bgm-preview');
    if (btn) btn.textContent = '♪ Preview';
  }
  function findBgmSpanAt(tSeq) {
    const spans = state?.bgmSpans || [];
    for (let i = 0; i < spans.length; i++) {
      const sp = spans[i];
      if (tSeq >= sp.start - 0.001 && tSeq < sp.end - 0.01) return sp;
    }
    return null;
  }
  function stopBgmHard() {
    bgmPendingSeek = null;
    bgmLoadToken++;
    try { bgmAudio.pause(); } catch (_) {}
    if (bgmAudio.getAttribute('src') !== null || bgmAudio.getAttribute('data-src')) {
      bgmAudio.removeAttribute('src');
      bgmAudio.setAttribute('data-src', '');
      try { bgmAudio.load(); } catch (_) {}
    }
  }
  function syncBgmAt(tSeq, shouldPlay) {
    const span = findBgmSpanAt(tSeq);
    const gain = effectiveGain('a2');
    if (!span || span.url.startsWith('demo:')) {
      if (bgmAudio.getAttribute('data-src') || bgmAudio.getAttribute('src') !== null || !bgmAudio.paused || bgmAudio.readyState > 0) {
        stopBgmHard();
      }
      return;
    }
    if (gain <= 0.001) {
      if (!bgmAudio.paused) bgmAudio.pause();
      bgmAudio.muted = true;
      return;
    }
    const bUrl = resolveUrl(span.url);
    const offset = Math.max(0, tSeq - span.start);
    const srcChanged = bgmAudio.getAttribute('data-src') !== bUrl;
    if (srcChanged) {
      bgmLoadToken++;
      bgmAudio.pause();
      bgmPendingSeek = offset;
      bgmAudio.setAttribute('data-src', bUrl);
      bgmAudio.src = bUrl;
      bgmAudio.load();
    } else if (bgmAudio.readyState >= 1) {
      const dur = Number.isFinite(bgmAudio.duration) && bgmAudio.duration > 0.2 ? bgmAudio.duration : 0;
      const targetT = dur ? (offset % dur) : offset;
      const tol = shouldPlay ? 0.16 : 0.05;
      if (Math.abs((bgmAudio.currentTime || 0) - targetT) > tol) {
        try { bgmAudio.currentTime = targetT; } catch (_) {}
      }
      bgmPendingSeek = null;
    } else {
      bgmPendingSeek = offset;
    }
    bgmAudio.volume = Math.min(1, gain * getBgmSpanGain(tSeq));
    bgmAudio.muted = false;
    if (shouldPlay && isPlaying && !video.paused) {
      if (bgmAudio.readyState >= 1 && bgmAudio.paused) bgmAudio.play().catch(() => {});
    } else {
      if (!bgmAudio.paused) bgmAudio.pause();
    }
  }
  const avImg = document.getElementById('sub-avatar');
  const avFb = document.getElementById('sub-avatar-fb');
  const tlScroll = document.getElementById('tl-scroll');
  const tlCanvas = document.getElementById('tl-canvas');
  const toastEl = document.getElementById('toast');
  const errBanner = document.getElementById('err-banner');
  const monitorBox = document.getElementById('monitor-box');

  const modePill = document.getElementById('mode-pill');
  modePill.textContent = IS_HTTP ? 'HTTP Mode' : 'Offline (file:///)';
  if (IS_HTTP) modePill.classList.add('http');


  avImg.addEventListener('error', () => { avImg.style.display = 'none'; avFb.style.display = 'flex'; });
  avImg.addEventListener('load', () => { avImg.style.display = 'block'; avFb.style.display = 'none'; });

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmtSub = (txt) => { const kws = (state && Array.isArray(state.highlightKeywords) && state.highlightKeywords.length) ? state.highlightKeywords : KW_DEFAULT; const rx = new RegExp('(\\b(?:' + kws.map(w => String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b)', 'gi'); return esc(txt).replace(rx, '<span class="hl-kw">$1</span>'); };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function showErr(msg) {
    document.getElementById('err-banner-txt').textContent = msg;
    errBanner.classList.add('show');
  }
  function hideErr() { errBanner.classList.remove('show'); }
  document.getElementById('btn-err-dismiss').addEventListener('click', hideErr);

  function toast(msg, kind = '') {
    toastEl.textContent = msg;
    toastEl.className = `show ${kind}`;
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => { toastEl.className = ''; }, 2400);
  }
  function setDirty(v) {
    dirty = v;
    document.getElementById('dirty-dot').classList.toggle('show', v);
  }
  function pushUndo() {
    if (!state) return;
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 35) undoStack.shift();
    redoStack = [];
    document.getElementById('btn-undo').disabled = false;
    document.getElementById('btn-redo').disabled = true;
  }
  function doUndo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(state));
    state = JSON.parse(undoStack.pop());
    setDirty(true);
    document.getElementById('btn-undo').disabled = !undoStack.length;
    document.getElementById('btn-redo').disabled = false;
    refreshAll();
    toast('Undo');
  }
  function doRedo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(state));
    state = JSON.parse(redoStack.pop());
    setDirty(true);
    document.getElementById('btn-undo').disabled = false;
    document.getElementById('btn-redo').disabled = !redoStack.length;
    refreshAll();
    toast('Redo');
  }

  function fmtTC(sec) {
    sec = Math.max(0, sec || 0);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const f = Math.floor((sec - Math.floor(sec)) * 30);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(h)}:${p(m)}:${p(s)}:${p(f)}`;
  }
  function fmtShort(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  function resolveUrl(u) {
    if (!u) return '';
    if (/^(https?:|file:|data:|blob:)/i.test(u)) return u;
    const clean = String(u).replace(/\\/g, '/').replace(/^\.\//, '');
    return encodeURI(IS_HTTP ? (clean.startsWith('/') ? clean : '/' + clean) : clean.replace(/^\/+/, ''));
  }
  function activeClip() { return state?.clips?.[activeIdx] || null; }
  function getClipPlaybackSrc(c) {
    if (!c) return '';
    if (runtimeBlobSrc[c.tag]) return runtimeBlobSrc[c.tag];
    if (useProxies && c.previewSrc) return resolveUrl(c.previewSrc);
    return resolveUrl(c.src);
  }
  function recalcBgmSpans() {
    const spans = [];
    let cur = null;
    state.clips.forEach(c => {
      if (c.bgm) {
        if (cur && cur.url === c.bgm) cur.end = c.timelineEnd;
        else {
          if (cur) spans.push(cur);
          cur = { url: c.bgm, start: c.timelineStart, end: c.timelineEnd };
        }
      } else if (cur) {
        spans.push(cur); cur = null;
      }
    });
    if (cur) spans.push(cur);
    state.bgmSpans = spans;
  }
  function recalcTimeline() {
    let t = 0;
    state.clips.forEach((c, i) => {
      c.index = i;
      c.dur = Math.max(0.4, Number(c.dur) || 1);
      c.timelineStart = Number(t.toFixed(3));
      t += c.dur;
      c.timelineEnd = Number(t.toFixed(3));
    });
    state.totalDuration = Number(t.toFixed(3));
    recalcBgmSpans();
  }
  function getAudioTrack(id) {
    return (state.audioTracks || []).find(a => a.id === id) || { volume: 1, mute: false, solo: false };
  }
  function effectiveGain(id) {
    const all = state.audioTracks || [];
    const anySolo = all.some(a => a.solo);
    const tr = getAudioTrack(id);
    if (tr.mute) return 0;
    if (anySolo && !tr.solo) return 0;
    return Math.max(0, Math.min(1.5, Number(tr.volume) || 0));
  }
  function applyVolumes() {
    const cNow = activeClip(); const afNow = cNow ? fadeEnvelope(getLocalTime(), cNow.dur, cNow.audioFadeIn, cNow.audioFadeOut) : 1; video.volume = Math.min(1, effectiveGain('a1') * afNow);
    video.muted = effectiveGain('a1') <= 0.001;
    const g2 = effectiveGain('a2');
    bgmAudio.volume = Math.min(1, g2 * getBgmSpanGain(seqTime));
    bgmAudio.muted = g2 <= 0.001;
    if (g2 <= 0.001 && !bgmAudio.paused) bgmAudio.pause();
  }

  // Transform & motion CSS helpers (1:1 with overlay_render.html)
  function buildTransformCSS(tr, extra = '') {
    const t = tr || DEF_TR;
    const p = Number(t.perspective ?? 900);
    return `perspective(${p}px) translate3d(${Number(t.x || 0)}px, ${Number(t.y || 0)}px, ${Number(t.z || 0)}px) rotateX(${Number(t.rotX || 0)}deg) rotateY(${Number(t.rotY || 0)}deg) rotateZ(${Number(t.rotZ || 0)}deg) scale(${Number(t.scale ?? 1)})${extra ? ' ' + extra : ''}`;
  }
  function motionCSS(motion, localT) {
    if (motion === 'pop_bounce') {
      const p = Math.min(1, Math.max(0, localT / 0.3));
      const c = 1.70158;
      return `scale(${(0.78 + 0.22 * (1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2))).toFixed(3)})`;
    }
    if (motion === 'slide_up') {
      const p = Math.min(1, Math.max(0, localT / 0.35));
      const dy = Math.pow(1 - p, 3) * 22;
      return `translateY(${dy.toFixed(1)}px)`;
    }
    if (motion === 'subtle_float') {
      return `translateY(${(Math.sin(localT * 2.4) * 5).toFixed(1)}px)`;
    }
    return '';
  }

  // Apply dynamic tracks[] z-index & visibility to stage layers!
  function applyTrackLayering() {
    const tracks = state?.tracks || [];
    const total = tracks.length || 10;
    const layerMap = {
      v1_video: document.getElementById('layer-video'),
      v2_overlays: document.getElementById('layer-overlays'),
      v3_subs: document.getElementById('layer-subs'),
      v4_elements: document.getElementById('layer-elements'),
    };
    tracks.forEach((tr, idx) => {
      const el = layerMap[tr.id];
      if (el) {
        el.style.zIndex = String((total - idx) * 10);
        const vis = tr.visible !== false && (tr.id === 'v1_video' || showOverlays);
        el.style.display = vis ? '' : 'none';
      }
      // Sync audio track mute/solo from timeline track headers
      if (tr.kind === 'audio') {
        const aid = tr.id.split('_')[0];
        const aObj = (state.audioTracks || []).find(a => a.id === aid);
        if (aObj) {
          aObj.mute = !!tr.muted;
          aObj.solo = !!tr.solo;
        }
      }
    });
    applyVolumes();
  }

  function applyGradeAndTransforms(localT = 0) {
    const c = activeClip();
    if (!c) return;
    const g = c.grade || {};
    const bright = 1 + (Number(g.brightness) || 0) / 100;
    const cont = (Number(g.contrast) ?? 100) / 100;
    const sat = (Number(g.saturation) ?? 100) / 100;
    const warm = Number(g.warmth) || 0;
    const gs = Number(g.grayscale) || 0;
    const sep = Number(g.sepia) || 0;
    let filt = `brightness(${bright.toFixed(2)}) contrast(${cont.toFixed(2)}) saturate(${sat.toFixed(2)})`;
    if (gs > 0) filt += ` grayscale(${(gs / 100).toFixed(2)})`;
    if (sep > 0) filt += ` sepia(${(sep / 100).toFixed(2)})`;
    else if (warm > 0) filt += ` sepia(${(warm * 0.0065).toFixed(3)}) hue-rotate(${(-warm * 0.14).toFixed(1)}deg)`;
    else if (warm < 0) filt += ` sepia(${(-warm * 0.004).toFixed(3)}) hue-rotate(${(180 + warm * 0.25).toFixed(1)}deg)`;
    video.style.filter = filt;
    demoCanvas.style.filter = filt;
    document.getElementById('vignette-layer').style.opacity = String(Math.max(0, Math.min(0.85, (Number(g.vignette) || 0) / 100)));

    // 3D transform on video stage
    const vTr = state.layers?.video?.transform || DEF_TR;
    const vtCss = buildTransformCSS(vTr, motionCSS(state.layers?.video?.motion, localT));
    video.style.transform = vtCss; video.style.opacity = String(vTr.opacity ?? 1);
    demoCanvas.style.transform = vtCss; demoCanvas.style.opacity = String(vTr.opacity ?? 1);

    applyFadeVisualsAndAudio(localT);

    // 3D transform on subtitle dialog bar (scaled 1:1 from 1920px canvas coords)
    const scaleF = (monitorBox.clientWidth || 720) / 1920;
    const sTr = state.layers?.subtitleBar?.transform || DEF_TR;
    const sScaled = { ...sTr, x: (sTr.x || 0) * scaleF, y: (sTr.y || 0) * scaleF, z: (sTr.z || 0) * scaleF };
    const sDlg = document.getElementById('sub-dialog');
    sDlg.style.transform = buildTransformCSS(sScaled, motionCSS(state.layers?.subtitleBar?.motion, localT));
    sDlg.style.opacity = String(sTr.opacity ?? 1);
  }

  // Render overlays, Pojok-Info dialog bar, and custom V4 elements
  function renderOverlays(localT) {
    const c = activeClip();
    if (!c) return;
    applyTrackLayering();
    applyGradeAndTransforms(localT);

    const ovCfg = state.layers?.overlays || {};
    const badgeEl = document.getElementById('ov-badge');
    const persistBadge = c.badge && ['INTRO'].includes(c.badge[0]);
    if (c.badge && c.badge[0] && (persistBadge || localT < 4.8)) {
      const p = Math.min(1, Math.max(0, (localT - 0.05) / 0.3));
      document.getElementById('ov-badge-k').textContent = c.badge[0];
      document.getElementById('ov-badge-s').textContent = c.badge[1] || '';
      document.getElementById('ov-rec-dot').style.opacity = (Math.floor(localT * 2) % 2 === 0) ? '1' : '0.35';
      const [ox, oy] = ovCfg.badgeOffset || [0, 0];
      const sfB = (monitorBox.clientWidth || 720) / 1920;
      badgeEl.style.transform = `translate(${(ox * sfB).toFixed(1)}px, ${(oy * sfB).toFixed(1)}px)`;
      badgeEl.style.opacity = '1';
      badgeEl.classList.add('show');
    } else badgeEl.classList.remove('show');

    const callEl = document.getElementById('ov-callout');
    if (c.callout && c.callout.text && localT >= c.callout.start && localT <= c.callout.end) {
      const [ox, oy] = ovCfg.calloutOffset || [0, 0];
      const sfC = (monitorBox.clientWidth || 720) / 1920;
      callEl.textContent = c.callout.text;
      callEl.className = `ov-callout draggable show ${c.callout.color || ''}`;
      callEl.style.transform = `translate(${(ox * sfC).toFixed(1)}px, ${(oy * sfC).toFixed(1)}px) rotate(${c.callout.rot || 0}deg)`;
    } else callEl.className = 'ov-callout draggable';

    const ltEl = document.getElementById('ov-lt');
    if (c.lt && c.lt.name && localT >= c.lt.start && localT <= c.lt.end) {
      const [ox, oy] = ovCfg.ltOffset || [0, 0];
      const sfL = (monitorBox.clientWidth || 720) / 1920;
      document.getElementById('ov-lt-name').textContent = c.lt.name;
      document.getElementById('ov-lt-sub').textContent = c.lt.sub || '';
      ltEl.style.transform = `translate(${(ox * sfL).toFixed(1)}px, ${(oy * sfL).toFixed(1)}px)`;
      ltEl.classList.add('show');
    } else ltEl.classList.remove('show');


    // Pojok-Info Dialog Bar
    const subWrap = document.getElementById('ov-sub-wrap');
    const subs = c.subs || [];
    const activeSub = subs.find(s => localT >= s[0] && localT <= s[1]);
    if (activeSub) {
      const [, , spk, txt] = activeSub;
      const key = String(spk || 'Host').trim().toLowerCase();
      const norm = ['host', 'guest', 'expert', 'narrator'].includes(key) ? key : 'host';
      const dlg = document.getElementById('sub-dialog');
      dlg.className = `draggable spk-${norm}`;
      document.getElementById('sub-spk').textContent = norm.toUpperCase();
      document.getElementById('sub-txt').innerHTML = fmtSub(txt);
      avFb.textContent = norm[0].toUpperCase();
      const cap = norm.charAt(0).toUpperCase() + norm.slice(1);
      const avUrl = resolveUrl(state.speakers?.[cap]?.avatar || `data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%3E%3Crect%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22%230f172a%22%2F%3E%3C%2Fsvg%3E`);
      if (avImg.getAttribute('data-src') !== avUrl) {
        avImg.setAttribute('data-src', avUrl);
        avImg.src = avUrl;
      }
      subWrap.classList.add('show');
    } else subWrap.classList.remove('show');

    // Custom V4 elements
    const elLayer = document.getElementById('layer-elements');
    const absT = c.timelineStart + localT;
    const visEls = (state.elements || []).filter(el =>
      el.visible !== false &&
      (!el.clipTag || el.clipTag === '*' || el.clipTag === c.tag) &&
      absT >= (el.start ?? 0) && absT <= (el.end ?? 999999)
    );
    elLayer.innerHTML = visEls.map(el => {
      const tr = el.transform || DEF_TR;
      const sel = el.id === selectedElId ? ' selected' : '';
      const scaleF = (monitorBox.clientWidth || 720) / 1920;
      const scaledTr = { ...tr, x: (tr.x || 0) * scaleF, y: (tr.y || 0) * scaleF, z: (tr.z || 0) * scaleF };
      const css = `transform: translate(-50%, -50%) ${buildTransformCSS(scaledTr, motionCSS(el.motionTemplate, absT - (el.start || 0)))}; opacity:${tr.opacity ?? 1};`;
      if (el.type === 'image' && el.src) {
        return `<img class="custom-el custom-el-img${sel}" data-elid="${esc(el.id)}" src="${esc(resolveUrl(el.src))}" style="${css}" alt="${esc(el.name)}">`;
      }
      if (el.type === 'badge') {
        return `<div class="custom-el custom-el-badge${sel}" data-elid="${esc(el.id)}" style="${css} color:${esc(el.color || '#38bdf8')}; border-color:${esc(el.color || '#38bdf8')}; background:${esc(el.bg || 'rgba(15,23,42,0.9)')}; font-size:${((el.fontSize || 22) * scaleF).toFixed(1)}px; box-shadow: ${(6 * scaleF).toFixed(1)}px ${(6 * scaleF).toFixed(1)}px 0 rgba(0,0,0,0.45), 0 ${(12 * scaleF).toFixed(1)}px ${(28 * scaleF).toFixed(1)}px rgba(0,0,0,0.55);">${esc(el.text || el.name)}</div>`;
      }
      return `<div class="custom-el custom-el-text${sel}" data-elid="${esc(el.id)}" style="${css} color:${esc(el.color || '#f8fafc')}; font-size:${((el.fontSize || 38) * scaleF).toFixed(1)}px;">${esc(el.text || el.name)}</div>`;
    }).join('');
    elLayer.querySelectorAll('.custom-el').forEach(dom => {
      dom.addEventListener('pointerdown', (e) => beginCanvasDrag(e, dom.dataset.elid));
    });
  }

  // Direct canvas drag-and-drop reposition synced bidirectionally with X/Y!
  // Sync audio track mute/solo & keep locked state explicit
  function isTrackLocked(trackId) {
    const tr = (state?.tracks || []).find(t => t.id === trackId);
    return !!(tr && tr.locked);
  }
  function isClipAudioLocked() {
    return isTrackLocked('a1_dialog') || isTrackLocked('v1_video');
  }
  function beginCanvasDrag(e, targetKey) {
    e.stopPropagation();
    const isEl = targetKey.startsWith('el_');
    const lockId = isEl ? 'v4_elements' : (targetKey === 'subtitleBar' ? 'v3_subs' : 'v2_overlays');
    if (isTrackLocked(lockId)) {
      toast('Track is locked — unlock 🔒 in timeline to drag', 'err');
      return;
    }
    let startX = 0, startY = 0;
    if (isEl) {
      selectedElId = targetKey;
      const el = (state.elements || []).find(x => x.id === targetKey);
      if (!el) return;
      startX = el.transform?.x || 0;
      startY = el.transform?.y || 0;
      syncTargetSelect();
      document.getElementById('t3d-target').value = targetKey;
      syncTransformUI();
      renderElementsPanel();
    } else if (targetKey === 'subtitleBar') {
      startX = state.layers.subtitleBar.transform.x || 0;
      startY = state.layers.subtitleBar.transform.y || 0;
      document.getElementById('t3d-target').value = 'subtitleBar';
      syncTransformUI();
    } else {
      const offKey = targetKey + 'Offset';
      const arr = state.layers.overlays[offKey] || [0, 0];
      startX = arr[0]; startY = arr[1];
    }
    pushUndo();
    dragCtx = { targetKey, isEl, pX: e.clientX, pY: e.clientY, startX, startY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  document.querySelectorAll('.draggable').forEach(el => {
    el.addEventListener('pointerdown', (e) => beginCanvasDrag(e, el.dataset.drag));
  });
  function getDragEffectiveScale(targetKey) {
    return 1920 / Math.max(1, monitorBox.clientWidth);
  }
  window.addEventListener('pointermove', (e) => {
    if (!dragCtx) return;
    const dx = e.clientX - dragCtx.pX;
    const dy = e.clientY - dragCtx.pY;
    const scaleTo1920 = getDragEffectiveScale(dragCtx.targetKey);
    const nx = Math.round(dragCtx.startX + dx * scaleTo1920);
    const ny = Math.round(dragCtx.startY + dy * scaleTo1920);
    if (dragCtx.isEl) {
      const el = (state.elements || []).find(x => x.id === dragCtx.targetKey);
      if (el) { el.transform.x = nx; el.transform.y = ny; }
      syncTransformUI();
    } else if (dragCtx.targetKey === 'subtitleBar') {
      state.layers.subtitleBar.transform.x = nx;
      state.layers.subtitleBar.transform.y = ny;
      syncTransformUI();
    } else {
      state.layers.overlays[dragCtx.targetKey + 'Offset'] = [nx, ny];
    }
    setDirty(true);
    renderOverlays(getLocalTime());
  });
  window.addEventListener('pointerup', () => { dragCtx = null; });
  window.addEventListener('pointercancel', () => { dragCtx = null; });

  // Async media loader with cancellation token + visible error banner (fixes AbortError race!)
  // Proxies keep exact source duration & timestamps
  function getLocalTime() {
    const c = activeClip();
    if (!c) return 0;
    if (isDemoClip(c)) return Math.max(0, Math.min(c.dur, demoClock));
    const base = c.ss;
    return Math.max(0, Math.min(c.dur, (video.currentTime || base) - base));
  }
  function getSourceSeekOffset(c, localT) {
    // Proxies keep exact source duration & timeline; same ss offset works cleanly!
    return Math.max(0, c.ss + localT);
  }
  function warmupNextClip(idx) {
    const next = state?.clips?.[idx + 1];
    if (!next || isDemoClip(next)) return;
    const src = getClipPlaybackSrc(next);
    if (preloadVideo.getAttribute('data-src') !== src) {
      preloadVideo.setAttribute('data-src', src);
      preloadVideo.src = src;
    }
  }
  function waitForReady(vid, token) {
    return new Promise((resolve) => {
      if (vid.readyState >= 1) return resolve(true);
      const done = (ok) => {
        vid.removeEventListener('loadedmetadata', onOk);
        vid.removeEventListener('canplay', onOk);
        vid.removeEventListener('error', onErr);
        clearTimeout(tm);
        resolve(ok);
      };
      const onOk = () => done(token === loadToken);
      const onErr = () => done(false);
      const tm = setTimeout(() => done(false), 6500);
      vid.addEventListener('loadedmetadata', onOk, { once: true });
      vid.addEventListener('canplay', onOk, { once: true });
      vid.addEventListener('error', onErr, { once: true });
    });
  }
  async function loadAndSeekClip(idx, localOffset = 0, autoPlay = false) {
    if (!state?.clips?.[idx]) return;
    activeIdx = idx;
    const token = ++loadToken;
    const c = activeClip();
    lastSfxKey = '';
    firedSfxKeys.clear();
    hideErr();
    bgmAudio.pause();

    document.getElementById('active-clip-badge').textContent = `${c.tag} (${c.dur.toFixed(1)}s)`;
    document.getElementById('proxy-pill').classList.toggle('show', !!(useProxies && c.previewSrc && !runtimeBlobSrc[c.tag]));
    document.getElementById('bgm-select').value = c.bgm || '';

    const clampedLocal = Math.max(0, Math.min(c.dur - 0.03, localOffset));
    seqTime = c.timelineStart + clampedLocal;
    applyFadeVisualsAndAudio(clampedLocal);
    if (isDemoClip(c)) {
      video.pause();
      video.style.display = 'none';
      demoCanvas.style.display = 'block';
      demoClock = clampedLocal;
      drawDemoFrame(c, demoClock);
      syncBgmAt(seqTime, false);
      syncFXUI();
      syncFadeUI?.();
      syncTransformUI();
      renderSubEditor();
      syncTrimEditor();
      highlightActiveClip();
      updatePlayhead();
      renderOverlays(clampedLocal);
      warmupNextClip(idx);
      const cx = c.timelineStart * pxPerSec;
      if (cx < tlScroll.scrollLeft || cx > tlScroll.scrollLeft + tlScroll.clientWidth - 80) {
        tlScroll.scrollLeft = Math.max(0, cx - 90);
      }
      if (autoPlay && token === loadToken) await startPlay(token);
      return;
    }
    video.style.display = 'block';
    demoCanvas.style.display = 'none';
    const src = getClipPlaybackSrc(c);
    const sameSrc = video.getAttribute('data-src') === src;
    const targetSec = getSourceSeekOffset(c, clampedLocal);

    if (!sameSrc) {
      video.pause();
      video.setAttribute('data-src', src);
      video.src = src;
      const ready = await waitForReady(video, token);
      if (token !== loadToken) return;
      if (!ready) {
        showErr(`Failed to decode: ${c.src} (enable Preview Proxies or check codec)`);
        return;
      }
    }
    if (video.duration && video.videoWidth === 0 && c.kind !== 'audio') {
      showErr(`Codec unsupported in browser (videoWidth=0): ${c.src}`);
    }
    try {
      const safeT = video.duration ? Math.min(Math.max(0, video.duration - 0.05), targetSec) : targetSec;
      if (Math.abs((video.currentTime || 0) - safeT) > 0.04) video.currentTime = safeT;
    } catch (_) {}

    seqTime = c.timelineStart + clampedLocal;
    syncBgmAt(seqTime, false);
    syncFXUI();
    syncTransformUI();
    renderSubEditor();
    syncTrimEditor();
    highlightActiveClip();
    updatePlayhead();
    renderOverlays(clampedLocal);
    warmupNextClip(idx);

    const clipX = c.timelineStart * pxPerSec;
    if (clipX < tlScroll.scrollLeft || clipX > tlScroll.scrollLeft + tlScroll.clientWidth - 80) {
      tlScroll.scrollLeft = Math.max(0, clipX - 90);
    }

    if (autoPlay && token === loadToken) await startPlay(token);
  }

  async function startPlay(token = loadToken) {
    stopAudition();
    if (isDemoClip(activeClip())) {
      isPlaying = true;
      demoLastTs = performance.now();
      document.getElementById('btn-play').textContent = '❚❚';
      return;
    }
    applyVolumes();
    try {
      await video.play();
      if (token !== loadToken) return;
      isPlaying = true;
      syncBgmAt(seqTime, true);
      document.getElementById('btn-play').textContent = '❚❚';
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showErr(`Playback blocked/failed: ${err?.message || err}`);
      isPlaying = false;
      bgmAudio.pause();
      document.getElementById('btn-play').textContent = '▶';
    }
  }
  function pausePlay() {
    isPlaying = false;
    video.pause();
    bgmAudio.pause();
    document.getElementById('btn-play').textContent = '▶';
  }
  function togglePlay() { isPlaying ? pausePlay() : startPlay(); }
  function seekLocal(t) {
    const c = activeClip();
    if (!c) return;
    const cl = Math.max(0, Math.min(c.dur - 0.02, t));
    if (isDemoClip(c)) { demoClock = cl; drawDemoFrame(c, demoClock); seqTime = c.timelineStart + cl; updatePlayhead(); renderOverlays(cl); return; }
    const abs = getSourceSeekOffset(c, cl);
    if (video.readyState >= 1) video.currentTime = video.duration ? Math.min(video.duration - 0.04, abs) : abs;
    seqTime = c.timelineStart + cl;
    syncBgmAt(seqTime, isPlaying && !video.paused);
    updatePlayhead();
    renderOverlays(cl);
  }
  function seekSequence(target) {
    if (!state?.clips?.length) return;
    const t = Math.max(0, Math.min(state.totalDuration - 0.01, target));
    const idx = state.clips.findIndex(c => t >= c.timelineStart && t < c.timelineEnd);
    const chosen = idx >= 0 ? idx : state.clips.length - 1;
    const local = t - state.clips[chosen].timelineStart;
    if (chosen !== activeIdx) loadAndSeekClip(chosen, local, false);
    else seekLocal(local);
  }

  // Render overlays synced cleanly on manual video seek too
  video.addEventListener('seeked', () => {
    if (!isPlaying && state && activeClip()) {
      const localT = getLocalTime();
      seqTime = activeClip().timelineStart + localT;
      updatePlayhead();
      renderOverlays(localT);
    }
  });
  function updateBgmFadeAudioOnly() {
    const g2 = effectiveGain('a2');
    bgmAudio.volume = Math.min(1, g2 * getBgmSpanGain(seqTime));
  }
  // Main RAF playback loop — advances smoothly across cuts when loopClip=false!
  function tick(ts) {
    const c = activeClip();
    if (c && isPlaying && isDemoClip(c)) {
      const dt = Math.min(0.1, Math.max(0, (ts - (demoLastTs || ts)) / 1000));
      demoLastTs = ts; demoClock += dt;
      drawDemoFrame(c, Math.min(c.dur, demoClock));
      seqTime = c.timelineStart + Math.min(c.dur, demoClock);
      renderOverlays(Math.min(c.dur, demoClock));
      updatePlayhead();
      if (demoClock >= c.dur - 0.02) {
        if (loopClip) { demoClock = 0; firedSfxKeys.clear(); }
        else if (activeIdx < state.clips.length - 1) { loadAndSeekClip(activeIdx + 1, 0, true); }
        else { pausePlay(); }
      }
      requestAnimationFrame(tick); return;
    }
    if (c && isPlaying && !video.paused) {
      const base = c.ss;
      const localT = Math.max(0, (video.currentTime || base) - base);
      seqTime = c.timelineStart + Math.min(c.dur, localT);
      syncBgmAt(seqTime, true);
      renderOverlays(Math.min(c.dur, localT));
      updatePlayhead();

      // SFX live trigger (de-duplicated per clip+index set so multi-SFX cues on same frame both fire cleanly)
      (c.sfx || []).forEach((sx, si) => {
        const key = `${c.tag}_${si}`;
        if (Math.abs(localT - sx.t) < 0.08 && !firedSfxKeys.has(key)) {
          firedSfxKeys.add(key);
          const item = (state.sfx || []).find(x => x.name === sx.name);
          if (item) playSfx(item.url, sx.gain || 0.7);
        }
      });

      if (localT >= c.dur - 0.05 || video.ended) {
        if (loopClip) {
          firedSfxKeys.clear();
          video.currentTime = base;
        } else if (activeIdx < state.clips.length - 1) {
          loadAndSeekClip(activeIdx + 1, 0, true);
        } else {
          pausePlay();
        }
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  const playingSfx = new Set();
  function playSfx(url, gain = 1) {
    if (isDemoUrl(url)) { toast('Demo SFX cue (replace with relative WAV)', 'ok'); return; }
    if (!url || url.startsWith('demo:')) return;
    const g = effectiveGain('a3') * gain;
    if (g <= 0.001) return;
    const a = new Audio(resolveUrl(url));
    a.volume = Math.min(1, g);
    const remove = () => playingSfx.delete(a);
    a.addEventListener('ended', remove, { once: true });
    a.addEventListener('error', remove, { once: true });
    playingSfx.add(a);
    a.play().catch(remove);
  }

  // UI Sync Helpers
  function buildPresetGrid() {
    const grid = document.getElementById('fx-preset-grid');
    const names = ['Natural', 'Clean Vlog', 'Cinematic Warm', 'Crisp Tech', 'Teal & Orange', 'Docu BW'];
    grid.innerHTML = names.map(n => `<button class="preset-chip" data-preset="${esc(n)}">${esc(n)}</button>`).join('');
    grid.querySelectorAll('.preset-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = activeClip();
        if (!c) return;
        pushUndo();
        const name = btn.dataset.preset;
        const p = state.effectsPresets[name];
        c.gradePreset = name;
        c.grade = clone(p);
        setDirty(true);
        syncFXUI();
        toast(`Applied "${name}"`);
      });
    });
  }
  function syncFXUI() {
    const c = activeClip();
    if (!c) return;
    const g = c.grade || state.effectsPresets.Natural;
    ['brightness', 'contrast', 'saturation', 'warmth', 'vignette'].forEach(k => {
      document.getElementById(`sl-${k}`).value = g[k] ?? (k === 'contrast' || k === 'saturation' ? 100 : 0);
      const suf = k === 'warmth' ? '' : '%';
      const v = g[k] ?? (k === 'contrast' || k === 'saturation' ? 100 : 0);
      document.getElementById(`val-${k}`).textContent = `${(k === 'brightness' || k === 'warmth') && v >= 0 ? '+' : ''}${v}${suf}`;
    });
    document.querySelectorAll('.preset-chip').forEach(ch => ch.classList.toggle('active', ch.dataset.preset === c.gradePreset));
    document.getElementById('chk-stab').checked = !!c.stab;
    document.getElementById('chk-stab').disabled = isTrackLocked('v1_video');
    document.getElementById('chk-proxy').checked = !!useProxies;
    document.getElementById('clip-meta-box').innerHTML =
      `Chapter: ${esc(c.chapter)}<br>` +
      `Orig: ${esc(c.src.split('/').pop())}<br>` +
      `Proxy: ${c.previewSrc ? esc(c.previewSrc.split('/').pop()) : 'none'}<br>` +
      `In/Out: ${c.ss.toFixed(1)}s → ${(c.ss + c.dur).toFixed(1)}s (${c.dur.toFixed(1)}s) • Stab: ${c.stab ? 'ON' : 'OFF'}`;
    syncFadeUI();
    applyGradeAndTransforms(getLocalTime());
  }

  function syncTargetSelect() {
    const sel = document.getElementById('t3d-target');
    const cur = sel.value;
    sel.innerHTML =
      '<option value="video">Video Stage (V1)</option>' +
      '<option value="subtitleBar">Dialog / Subtitle Bar (V3)</option>' +
      (state.elements || []).map(el => `<option value="${esc(el.id)}">El: ${esc(el.name)}</option>`).join('');
    if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
  }
  function getTransformTarget() {
    const val = document.getElementById('t3d-target').value;
    if (val === 'video') return state.layers.video;
    if (val === 'subtitleBar') return state.layers.subtitleBar;
    const el = (state.elements || []).find(x => x.id === val);
    return el ? { transform: el.transform, get motion() { return el.motionTemplate; }, set motion(v) { el.motionTemplate = v; } } : state.layers.video;
  }
  function syncTransformUI() {
    const tgt = getTransformTarget();
    const tr = tgt.transform || DEF_TR;
    document.getElementById('t3d-x').value = tr.x || 0;
    document.getElementById('t3d-y').value = tr.y || 0;
    document.getElementById('t3d-z').value = tr.z || 0;
    document.getElementById('t3d-rotX').value = tr.rotX || 0;
    document.getElementById('t3d-rotY').value = tr.rotY || 0;
    document.getElementById('t3d-rotZ').value = tr.rotZ || 0;
    document.getElementById('t3d-scale').value = tr.scale ?? 1;
    document.getElementById('t3d-perspective').value = tr.perspective ?? 900;
    document.getElementById('t3d-opacity').value = tr.opacity ?? 1;
    document.getElementById('val-rotX').textContent = `${tr.rotX || 0}°`;
    document.getElementById('val-rotY').textContent = `${tr.rotY || 0}°`;
    document.getElementById('val-rotZ').textContent = `${tr.rotZ || 0}°`;
    document.getElementById('val-scale').textContent = Number(tr.scale ?? 1).toFixed(2);
    document.getElementById('val-perspective').textContent = `${tr.perspective ?? 900}px`;
    document.getElementById('val-opacity').textContent = `${Math.round((tr.opacity ?? 1) * 100)}%`;
    document.getElementById('t3d-template').value = tgt.motion || 'none';
  }

  function renderSubEditor() {
    const c = activeClip();
    const subs = c?.subs || [];
    document.getElementById('sub-count').textContent = String(subs.length);
    const list = document.getElementById('sub-editor-list');
    if (!subs.length) {
      list.innerHTML = '<div style="color:var(--text-mute);font-size:10.5px;text-align:center;padding:12px;">No subtitles on this clip.</div>';
      return;
    }
    list.innerHTML = subs.map((s, i) => `
      <div class="sub-item spk-${esc(s[2])}">
        <div class="sub-item-hdr">
          <select class="sub-spk-sel" data-i="${i}">
            ${['Host','Guest','Expert','Narrator'].map(sp => `<option value="${sp}" ${s[2] === sp ? 'selected' : ''}>${sp}</option>`).join('')}
          </select>
          <input type="number" step="0.1" class="sub-s0" data-i="${i}" value="${Number(s[0]).toFixed(1)}">
          <input type="number" step="0.1" class="sub-s1" data-i="${i}" value="${Number(s[1]).toFixed(1)}">
          <button class="btn sm sub-seek" data-t="${s[0]}">⌖</button>
          <button class="btn sm danger sub-del" data-i="${i}">×</button>
        </div>
        <textarea class="sub-txt-ed" data-i="${i}">${esc(s[3])}</textarea>
      </div>
    `).join('');
    list.querySelectorAll('.sub-seek').forEach(b => b.addEventListener('click', () => seekLocal(Number(b.dataset.t))));
    list.querySelectorAll('.sub-del').forEach(b => b.addEventListener('click', () => {
      if (isTrackLocked('v3_subs')) { toast('Track V3 is locked — unlock to delete subtitle', 'err'); return; }
      pushUndo(); c.subs.splice(Number(b.dataset.i), 1); setDirty(true); renderSubEditor(); renderTimeline(); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-spk-sel').forEach(sel => sel.addEventListener('change', () => {
      if (isTrackLocked('v3_subs')) { toast('Track V3 is locked — unlock to edit speaker', 'err'); renderSubEditor(); return; }
      pushUndo(); c.subs[Number(sel.dataset.i)][2] = sel.value; setDirty(true); renderSubEditor(); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-s0').forEach(inp => inp.addEventListener('change', () => {
      if (isTrackLocked('v3_subs')) { toast('Track V3 is locked — unlock to edit timing', 'err'); renderSubEditor(); return; }
      pushUndo(); c.subs[Number(inp.dataset.i)][0] = Math.max(0, Number(inp.value) || 0); setDirty(true); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-s1').forEach(inp => inp.addEventListener('change', () => {
      if (isTrackLocked('v3_subs')) { toast('Track V3 is locked — unlock to edit timing', 'err'); renderSubEditor(); return; }
      pushUndo(); c.subs[Number(inp.dataset.i)][1] = Math.max(0, Number(inp.value) || 0); setDirty(true); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-txt-ed').forEach(ta => {
      ta.addEventListener('focus', () => { subUndoPushed = false; });
      ta.addEventListener('input', () => {
        if (isTrackLocked('v3_subs')) { toast('Track V3 is locked — unlock to edit text', 'err'); ta.value = c.subs[Number(ta.dataset.i)][3]; return; }
        if (!subUndoPushed) { pushUndo(); subUndoPushed = true; }
        c.subs[Number(ta.dataset.i)][3] = ta.value; setDirty(true); renderOverlays(getLocalTime());
      });
    });
  }

  function renderElementsPanel() {
    const list = document.getElementById('el-list');
    const els = state.elements || [];
    list.innerHTML = els.map(el => `
      <div class="el-card${el.id === selectedElId ? ' active' : ''}" data-id="${esc(el.id)}">
        <div style="min-width:0;">
          <div class="el-name">${esc(el.name)}</div>
          <div class="el-type">${esc(el.type)} • ${esc(el.clipTag || '*')}</div>
        </div>
        <button class="th-btn ${el.visible !== false ? 'on' : ''} el-eye" data-id="${esc(el.id)}" title="Toggle visibility">${el.visible !== false ? SVG_EYE_ON : SVG_EYE_OFF}</button>
      </div>
    `).join('');
    list.querySelectorAll('.el-card').forEach(card => card.addEventListener('click', (e) => {
      if (e.target.classList.contains('el-eye')) return;
      selectedElId = card.dataset.id;
      syncTargetSelect();
      document.getElementById('t3d-target').value = selectedElId;
      syncTransformUI();
      renderElementsPanel();
      renderOverlays(getLocalTime());
    }));
    // Track V4 element visibility button (Eye) respects lock status
    list.querySelectorAll('.el-eye').forEach(btn => btn.addEventListener('click', () => {
      if (isTrackLocked('v4_elements')) { toast('Track V4 is locked — unlock to change visibility', 'err'); return; }
      const el = els.find(x => x.id === btn.dataset.id);
      if (!el) return;
      pushUndo(); el.visible = el.visible === false; setDirty(true);
      renderElementsPanel(); renderTimeline(); renderOverlays(getLocalTime());
    }));

    const insp = document.getElementById('el-inspector');
    const sel = els.find(x => x.id === selectedElId);
    if (!sel) { insp.style.display = 'none'; return; }
    insp.style.display = 'block';
    document.getElementById('el-name').value = sel.name || '';
    document.getElementById('el-text').value = sel.text || '';
    const sourceInput = document.getElementById('el-src');
    sourceInput.value = sel.src?.startsWith('data:') ? (sel.fileLabel || '') : (sel.src || '');
    document.getElementById('el-clip').value = sel.clipTag || '*';
    document.getElementById('el-size').value = sel.fontSize || 28;
    document.getElementById('el-start').value = sel.start ?? 0;
    document.getElementById('el-end').value = sel.end ?? 9999;
    document.getElementById('el-color').value = sel.color || '#38bdf8';
    document.getElementById('el-motion').value = sel.motionTemplate || 'none';
    document.getElementById('el-text-grp').style.display = sel.type === 'image' ? 'none' : 'block';
    document.getElementById('el-src-grp').style.display = sel.type === 'image' ? 'block' : 'none';
  }

  function syncTrimEditor() {
    const c = activeClip();
    if (!c) return;
    document.getElementById('ed-ss').value = c.ss.toFixed(1);
    document.getElementById('ed-dur').value = c.dur.toFixed(1);
    document.getElementById('ed-badge-k').value = c.badge?.[0] || '';
    document.getElementById('ed-badge-s').value = c.badge?.[1] || '';
    document.getElementById('ed-callout-text').value = c.callout?.text || '';
    document.getElementById('ed-callout-s').value = c.callout?.start ?? 0.3;
    document.getElementById('ed-callout-e').value = c.callout?.end ?? Math.min(4, c.dur);
    document.getElementById('ed-callout-rot').value = c.callout?.rot ?? 0;
    document.getElementById('ed-callout-color').value = c.callout?.color || 'blue';
    document.getElementById('ed-lt-name').value = c.lt?.name || '';
    document.getElementById('ed-lt-sub').value = c.lt?.sub || '';
    document.getElementById('ed-lt-s').value = c.lt?.start ?? 0.5;
    document.getElementById('ed-lt-e').value = c.lt?.end ?? Math.min(5, c.dur);
  }

  function syncMixerUI() {
    (state.audioTracks || []).forEach(a => {
      const pct = Math.round((a.volume || 0) * 100);
      document.getElementById(`vol-${a.id}`).value = pct;
      document.getElementById(`val-vol-${a.id}`).textContent = `${pct}%`;
      document.querySelector(`.ms-btn[data-ch="${a.id}"][data-act="mute"]`).classList.toggle('mute-on', !!a.mute);
      document.querySelector(`.ms-btn[data-ch="${a.id}"][data-act="solo"]`).classList.toggle('solo-on', !!a.solo);
    });
    document.getElementById('bgm-select').innerHTML = '<option value="">(None)</option>' +
      (state.bgm || []).map(b => `<option value="${esc(b.url)}">${esc(b.label)}</option>`).join('');
    if (activeClip()) document.getElementById('bgm-select').value = activeClip().bgm || '';
    document.getElementById('sfx-grid').innerHTML = (state.sfx || []).map(s =>
      `<button class="sfx-btn" data-sfx="${esc(s.url)}">▶ ${esc(s.name)}</button>`
    ).join('');
    document.querySelectorAll('.sfx-btn').forEach(b => b.addEventListener('click', () => playSfx(b.dataset.sfx, 1)));
    applyVolumes();
  }

  // REAL SYMMETRIC PREMIERE WAVEFORM HELPERS
  function decodePeaksB32(str) {
    if (!str) return null;
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      const idx = B32_CHARS.indexOf(str[i]);
      out[i] = idx >= 0 ? idx : 0;
    }
    return out;
  }
  function drawSymmetricWave(canvas, peaks, color, fillAlpha, startRatio = 0, spanRatio = 1, loop = false) {
    const cssW = Math.max(4, Math.round(canvas.clientWidth || 0));
    const cssH = Math.max(12, Math.round(canvas.clientHeight || 0));
    if (!cssW || !cssH) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.min(4096, Math.round(cssW * dpr));
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const mid = h * 0.56;
    const maxAmp = h * 0.40;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, mid, w, Math.max(1, dpr * 0.7));
    if (!peaks || !peaks.length) return;
    ctx.globalAlpha = fillAlpha;
    const step = Math.max(2, Math.round(2.2 * dpr));
    const barW = Math.max(1, Math.round(1.4 * dpr));
    const n = peaks.length;
    for (let x = 0; x < w; x += step) {
      const u = startRatio + (x / w) * spanRatio;
      const pos = loop ? (((u % 1) + 1) % 1) : Math.max(0, Math.min(0.9999, u));
      const pIdx = Math.min(n - 1, Math.floor(pos * n));
      const amp = Math.max(1.2 * dpr, (peaks[pIdx] / 31) * maxAmp);
      ctx.fillRect(x, mid - amp, barW, amp * 2);
    }
    ctx.globalAlpha = 1;
  }
  function renderWaveforms() {
    document.querySelectorAll('canvas.wf-cv').forEach(cv => {
      const kind = cv.dataset.wfKind;
      if (kind === 'a1') {
        const c = state.clips[Number(cv.dataset.idx)];
        const peaks = decodePeaksB32(c?.wf?.peaks);
        drawSymmetricWave(cv, peaks, '#34d399', 0.90, 0, 1, false);
      } else if (kind === 'a2') {
        const sp = state.bgmSpans[Number(cv.dataset.span)];
        if (!sp) return;
        const wf = state.waveforms?.bgm?.[sp.url];
        const peaks = decodePeaksB32(wf?.peaks);
        const spanDur = Math.max(0.1, sp.end - sp.start);
        const trackDur = wf?.dur || spanDur;
        drawSymmetricWave(cv, peaks, '#fb923c', 0.88, 0, spanDur / Math.max(0.1, trackDur), true);
      } else if (kind === 'a3') {
        const wf = state.waveforms?.sfx?.[cv.dataset.name];
        const peaks = decodePeaksB32(wf?.peaks);
        drawSymmetricWave(cv, peaks, '#fbbf24', 0.95, 0, 1, false);
      }
    });
  }
  let waveformResizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(waveformResizeTimer);
    waveformResizeTimer = setTimeout(renderWaveforms, 100);
  }, { passive: true });
  async function extractWaveformFromFile(file, rate = 4) {
    try {
      const buf = await file.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ac = new AC();
      const audioBuf = await ac.decodeAudioData(buf);
      const ch = audioBuf.getChannelData(0);
      const win = Math.max(1, Math.floor(audioBuf.sampleRate / rate));
      const nBins = Math.max(1, Math.ceil(ch.length / win));
      const peaks = new Float32Array(nBins);
      let mx = 0.08;
      for (let i = 0; i < nBins; i++) {
        let p = 0;
        const s = i * win, e = Math.min(ch.length, s + win);
        for (let j = s; j < e; j++) { const v = Math.abs(ch[j]); if (v > p) p = v; }
        peaks[i] = p; if (p > mx) mx = p;
      }
      let out = '';
      for (let i = 0; i < nBins; i++) {
        const norm = Math.pow(Math.min(1, peaks[i] / mx), 0.78);
        out += B32_CHARS[Math.min(31, Math.round(norm * 31))];
      }
      await ac.close().catch(() => {});
      return { rate, peaks: out };
    } catch (_) { return null; }
  }

  // DYNAMIC PREMIERE-STYLE SPLIT VIDEO/AUDIO TIMELINE (Video top, Audio bottom!)
  function renderTimeline() {
    if (!state) return;
    const total = Math.max(1, state.totalDuration || 1);
    const totalW = Math.max(tlScroll.clientWidth || 900, Math.ceil(total * pxPerSec) + 60);
    tlCanvas.style.width = `${totalW}px`;

    // Ruler
    const step = pxPerSec >= 14 ? 5 : pxPerSec >= 7 ? 10 : pxPerSec >= 3.5 ? 20 : 60;
    let rHtml = '';
    for (let t = 0; t <= total; t += step / 2) {
      const maj = Math.abs(t % step) < 0.01;
      const x = t * pxPerSec;
      rHtml += `<div class="ruler-tick ${maj ? 'major' : 'minor'}" style="left:${x}px"></div>`;
      if (maj) rHtml += `<div class="ruler-lbl" style="left:${x}px">${fmtShort(t)}</div>`;
    }
    document.getElementById('tl-ruler').innerHTML = rHtml;

    const hdrs = document.getElementById('tl-headers');
    const cont = document.getElementById('tl-tracks-container');
    const videoIdxs = [];
    const audioIdxs = [];
    state.tracks.forEach((tr, ti) => {
      if (tr.kind === 'audio') audioIdxs.push(ti);
      else videoIdxs.push(ti);
    });

    let hHtml = '<div class="tl-hdr-ruler">TRACKS • EYE / LOCK / Z</div>';
    let tHtml = '';

    function buildRow(ti, zoneIdxs, posInZone) {
      const tr = state.tracks[ti];
      const isAudio = tr.kind === 'audio';
      const h = tr.kind === 'video' ? 38 : (tr.id === 'a1_dialog' || tr.id === 'a2_bgm' ? 40 : (tr.id === 'a3_sfx' ? 30 : 26));
      const upDis = posInZone === 0 ? 'disabled' : '';
      const dnDis = posInZone === zoneIdxs.length - 1 ? 'disabled' : '';
      const dimCls = (!isAudio && tr.visible === false) ? ' hidden-track' : (isAudio && tr.muted ? ' muted-track' : '');

      hHtml += `<div class="tl-hdr${dimCls}" style="height:${h}px;" data-ti="${ti}">` +
        `<div class="tl-hdr-left"><span class="tl-hdr-tag" style="background:${esc(tr.color)}">${esc(tr.code)}</span>` +
        `<span class="tl-hdr-name" title="${esc(tr.name)}">${esc(tr.name)}</span></div>` +
        `<div class="tl-hdr-btns">` +
        (isAudio
          ? `<button class="th-btn tr-mute ${tr.muted ? 'mute-on' : ''}" data-ti="${ti}" title="Mute track">M</button>` +
            `<button class="th-btn tr-solo ${tr.solo ? 'solo-on' : ''}" data-ti="${ti}" title="Solo track">S</button>` +
            `<button class="th-btn tr-lock ${tr.locked ? 'lock-on' : ''}" data-ti="${ti}" title="Lock track">${tr.locked ? SVG_LOCK_ON : SVG_LOCK_OFF}</button>`
          : `<button class="th-btn tr-eye ${tr.visible !== false ? 'on' : ''}" data-ti="${ti}" title="Toggle visibility">${tr.visible !== false ? SVG_EYE_ON : SVG_EYE_OFF}</button>` +
            `<button class="th-btn tr-lock ${tr.locked ? 'lock-on' : ''}" data-ti="${ti}" title="Lock track">${tr.locked ? SVG_LOCK_ON : SVG_LOCK_OFF}</button>` +
            `<button class="th-btn tr-up" data-ti="${ti}" ${upDis} title="Move UP (higher z-index)">↑</button>` +
            `<button class="th-btn tr-dn" data-ti="${ti}" ${dnDis} title="Move DOWN (lower z-index)">↓</button>`) +
        `</div></div>`;

      let inner = '';
      if (tr.id === 'v1_video') {
        state.clips.forEach((c, ci) => {
          const x = c.timelineStart * pxPerSec;
          const w = Math.max(4, c.dur * pxPerSec);
          inner += `<div class="tl-clip v1-${esc(c.scene)}${ci === activeIdx ? ' selected' : ''}" data-idx="${ci}" style="left:${x}px;width:${w}px;">${esc(c.tag)}${fadeRampSvg(c.dur, c.fadeIn, c.fadeOut, '#38bdf8')}</div>`;
        });
      } else if (tr.id === 'v2_overlays') {
        state.clips.forEach((c, ci) => {
          if (c.callout?.text) {
            const x = (c.timelineStart + (c.callout.start || 0)) * pxPerSec;
            const w = Math.max(8, ((c.callout.end || c.dur) - (c.callout.start || 0)) * pxPerSec);
            inner += `<div class="tl-pill ov" data-idx="${ci}" data-t="${c.callout.start || 0}" style="left:${x}px;width:${w}px;">${esc(c.callout.text)}</div>`;
          }
        });
      } else if (tr.id === 'v3_subs') {
        state.clips.forEach((c, ci) => {
          if (c.subs?.length) {
            const x = c.timelineStart * pxPerSec;
            const w = Math.max(6, c.dur * pxPerSec);
            inner += `<div class="tl-pill sub" data-idx="${ci}" data-t="${c.subs[0][0]}" style="left:${x}px;width:${w}px;">${c.subs.length} subs</div>`;
          }
        });
      } else if (tr.id === 'v4_elements') {
        (state.elements || []).forEach(el => {
          if (el.visible === false) return;
          const x = Math.max(0, (el.start || 0) * pxPerSec);
          const en = Math.min(total, el.end ?? total);
          const w = Math.max(12, (en - (el.start || 0)) * pxPerSec);
          inner += `<div class="tl-pill el" data-elid="${esc(el.id)}" style="left:${x}px;width:${w}px;">${esc(el.name)}</div>`;
        });
      } else if (tr.id === 'a1_dialog') {
        state.clips.forEach((c, ci) => {
          if (c.kind === 'clip' || c.kind === 'prebaked' || c.kind === 'opener') {
            const x = c.timelineStart * pxPerSec;
            const w = Math.max(4, c.dur * pxPerSec);
            inner += `<div class="tl-wf-clip a1${ci === activeIdx ? ' selected' : ''}" data-idx="${ci}" style="left:${x}px;width:${w}px;" title="${esc(c.tag)} dialog audio"><canvas class="wf-cv" data-wf-kind="a1" data-idx="${ci}"></canvas>${w > 34 ? `<span class="wf-lbl">${esc(c.tag)}</span>` : ''}${fadeRampSvg(c.dur, c.audioFadeIn, c.audioFadeOut, '#34d399')}</div>`;
          }
        });
      } else if (tr.id === 'a2_bgm') {
        (state.bgmSpans || []).forEach((sp, si) => {
          const lbl = (state.bgm || []).find(b => b.url === sp.url)?.label || sp.url.split('/').pop();
          const x = sp.start * pxPerSec;
          const w = Math.max(8, (sp.end - sp.start) * pxPerSec);
          const { fadeIn: bFi, fadeOut: bFo } = getBgmSpanFades(sp);
          inner += `<div class="tl-wf-clip a2" data-span="${si}" style="left:${x}px;width:${w}px;" title="BGM: ${esc(lbl)} (${fmtShort(sp.start)}–${fmtShort(sp.end)})"><canvas class="wf-cv" data-wf-kind="a2" data-span="${si}"></canvas><span class="wf-lbl">♪ ${esc(lbl)}</span>${fadeRampSvg(sp.end - sp.start, bFi, bFo, '#fb923c')}</div>`;
        });
      } else if (tr.id === 'a3_sfx') {
        state.clips.forEach((c, ci) => {
          (c.sfx || []).forEach((sx, si) => {
            const dur = state.waveforms?.sfx?.[sx.name]?.dur || 0.8;
            const x = (c.timelineStart + (sx.t || 0)) * pxPerSec;
            const w = Math.max(20, Math.min(72, dur * pxPerSec * 1.4));
            inner += `<div class="tl-wf-clip a3" data-idx="${ci}" data-t="${sx.t || 0}" data-name="${esc(sx.name)}" style="left:${x}px;width:${w}px;" title="SFX: ${esc(sx.name)} @ ${fmtShort(c.timelineStart + (sx.t || 0))}"><canvas class="wf-cv" data-wf-kind="a3" data-name="${esc(sx.name)}" data-si="${si}"></canvas><span class="wf-lbl">${esc(sx.name)}</span></div>`;
          });
        });
      }
      tHtml += `<div class="tl-track${isAudio && tr.muted ? ' track-muted' : ''}" style="height:${h}px;" data-tid="${esc(tr.id)}">${inner}</div>`;
    }

    videoIdxs.forEach((ti, pos) => buildRow(ti, videoIdxs, pos));
    hHtml += '<div class="tl-va-divider-hdr"><span class="va-v">▲ VIDEO</span><span class="va-a">AUDIO ▼</span></div>';
    tHtml += '<div class="tl-va-divider"></div>';
    audioIdxs.forEach((ti, pos) => buildRow(ti, audioIdxs, pos));

    hdrs.innerHTML = hHtml;
    cont.innerHTML = tHtml;

    // Header button handlers
    hdrs.querySelectorAll('.tr-up').forEach(b => b.addEventListener('click', () => moveTrack(Number(b.dataset.ti), -1)));
    hdrs.querySelectorAll('.tr-dn').forEach(b => b.addEventListener('click', () => moveTrack(Number(b.dataset.ti), 1)));
    hdrs.querySelectorAll('.tr-eye').forEach(b => b.addEventListener('click', () => {
      pushUndo(); const tr = state.tracks[Number(b.dataset.ti)]; tr.visible = tr.visible === false;
      setDirty(true); applyTrackLayering(); renderTimeline();
    }));
    hdrs.querySelectorAll('.tr-lock').forEach(b => b.addEventListener('click', () => {
      pushUndo(); const tr = state.tracks[Number(b.dataset.ti)]; tr.locked = !tr.locked;
      setDirty(true); renderTimeline();
    }));
    hdrs.querySelectorAll('.tr-mute').forEach(b => b.addEventListener('click', () => {
      pushUndo(); const tr = state.tracks[Number(b.dataset.ti)]; tr.muted = !tr.muted;
      setDirty(true); applyTrackLayering(); syncMixerUI(); renderTimeline();
    }));
    hdrs.querySelectorAll('.tr-solo').forEach(b => b.addEventListener('click', () => {
      pushUndo(); const tr = state.tracks[Number(b.dataset.ti)]; tr.solo = !tr.solo;
      setDirty(true); applyTrackLayering(); syncMixerUI(); renderTimeline();
    }));

    // Track content clicks
    cont.querySelectorAll('.tl-clip, .tl-pill.ov, .tl-pill.sub, .tl-wf-clip.a1').forEach(el => {
      el.addEventListener('click', () => loadAndSeekClip(Number(el.dataset.idx), Number(el.dataset.t) || 0, false));
    });
    cont.querySelectorAll('.tl-wf-clip.a2').forEach(el => {
      el.addEventListener('click', (e) => {
        const sp = state.bgmSpans[Number(el.dataset.span)];
        if (!sp) return;
        const rect = el.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(0.99, (e.clientX - rect.left) / Math.max(1, rect.width)));
        seekSequence(sp.start + ratio * (sp.end - sp.start));
      });
    });
    cont.querySelectorAll('.tl-wf-clip.a3').forEach(el => {
      el.addEventListener('click', () => {
        const s = (state.sfx || []).find(x => x.name === el.dataset.name);
        if (s) playSfx(s.url, 1);
        loadAndSeekClip(Number(el.dataset.idx), Number(el.dataset.t) || 0, false);
      });
    });
    cont.querySelectorAll('.tl-pill.el').forEach(el => {
      el.addEventListener('click', () => {
        selectedElId = el.dataset.elid;
        syncTargetSelect();
        document.getElementById('t3d-target').value = selectedElId;
        syncTransformUI();
        renderElementsPanel();
      });
    });

    requestAnimationFrame(renderWaveforms);
    updatePlayhead();
  }

  function moveTrack(idx, dir) {
    const tr = state.tracks[idx];
    if (!tr) return;
    const isAudio = tr.kind === 'audio';
    const zone = [];
    state.tracks.forEach((item, i) => {
      if ((item.kind === 'audio') === isAudio) zone.push(i);
    });
    const pos = zone.indexOf(idx);
    const targetPos = pos + dir;
    if (pos < 0 || targetPos < 0 || targetPos >= zone.length) return;
    const ni = zone[targetPos];
    pushUndo();
    const tmp = state.tracks[idx];
    state.tracks[idx] = state.tracks[ni];
    state.tracks[ni] = tmp;
    setDirty(true);
    applyTrackLayering();
    renderTimeline();
    toast(`Moved ${tmp.code} (${tmp.name}) ${dir < 0 ? 'UP (front)' : 'DOWN (back)'}`, 'ok');
  }

  // Sync vertical scroll between fixed headers and timeline lanes
  tlScroll.addEventListener('scroll', () => {
    const h = document.getElementById('tl-headers');
    if (h && Math.abs(h.scrollTop - tlScroll.scrollTop) > 1) h.scrollTop = tlScroll.scrollTop;
  });
  document.getElementById('tl-headers').addEventListener('scroll', (e) => {
    if (Math.abs(tlScroll.scrollTop - e.currentTarget.scrollTop) > 1) tlScroll.scrollTop = e.currentTarget.scrollTop;
  });

  function highlightActiveClip() {
    document.querySelectorAll('.tl-clip.selected, .tl-wf-clip.a1.selected').forEach(el => el.classList.remove('selected'));
    const cur = document.querySelector(`.tl-clip[data-idx="${activeIdx}"]`);
    if (cur) cur.classList.add('selected');
    const curA = document.querySelector(`.tl-wf-clip.a1[data-idx="${activeIdx}"]`);
    if (curA) curA.classList.add('selected');
  }
  function updatePlayhead() {
    document.getElementById('playhead').style.left = `${Math.max(0, seqTime * pxPerSec)}px`;
    const tc = fmtTC(seqTime);
    document.getElementById('tc-seq').textContent = tc;
    document.getElementById('hud-tc').textContent = `${tc} • ${activeClip()?.tag || ''}`;
    const c = activeClip();
    if (c) document.getElementById('tc-clip').textContent = `${getLocalTime().toFixed(2)}s / ${c.dur.toFixed(2)}s`;
    if (state) document.getElementById('tl-stats').textContent = `${state.clips.length} clips • ${fmtShort(seqTime)} / ${fmtShort(state.totalDuration)}`;
  }

  function refreshAll() {
    recalcTimeline();
    buildPresetGrid();
    syncTargetSelect();
    syncFXUI();
    syncTransformUI();
    syncMixerUI();
    renderSubEditor();
    renderElementsPanel();
    syncTrimEditor();
    applyTrackLayering();
    renderTimeline();
    renderOverlays(getLocalTime());
  }

  // LOAD / SAVE / IMPORT / RESET
  function readEmbeddedState() {
    const el = document.getElementById('embedded-project-state');
    if (!el || !el.textContent.trim()) throw new Error('Embedded project-state JSON missing');
    return JSON.parse(el.textContent);
  }
  function hydrateState(data, msg) {
    pausePlay();
    stopAudition();
    stopBgmHard();
    for (const audio of playingSfx) audio.pause();
    playingSfx.clear();
    lastSfxKey = '';
    firedSfxKeys.clear();
    state = data;
    if (!state.layers) state.layers = { video: { transform: clone(DEF_TR), motion: 'none' }, subtitleBar: { transform: clone(DEF_TR), motion: 'none' }, overlays: {} };
    if (!state.elements) state.elements = [];
    useProxies = state.settings?.useProxies !== false;
    loopClip = !!state.settings?.loopClip;
    document.getElementById('btn-loop-clip').classList.toggle('active', loopClip);
    document.getElementById('t3d-template').innerHTML = (state.templates || []).map(t => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('');
    document.getElementById('el-motion').innerHTML = document.getElementById('t3d-template').innerHTML;
    undoStack = []; redoStack = [];
    document.getElementById('btn-undo').disabled = true;
    document.getElementById('btn-redo').disabled = true;
    setDirty(false);
    refreshAll();
    loadAndSeekClip(Math.min(activeIdx, state.clips.length - 1), 0, false);
    toast(msg, 'ok');
  }
  function initLoad() {
    let data = readEmbeddedState();
    let fromDraft = false;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.clips) && parsed.clips.length) {
          data = parsed; fromDraft = true;
        }
      }
    } catch (_) {}
    hydrateState(data, fromDraft ? `Draft restored (${data.clips.length} clips)` : `Ready offline (${data.clips.length} clips)`);
  }
  function saveState() {
    if (!state) return;
    recalcTimeline();
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch (_) {}
    const blob = new Blob([JSON.stringify(state, null, 2) + '\n'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'project-state.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
    setDirty(false);
    toast('Saved localStorage + downloaded project-state.json', 'ok');
  }

  // WIRE CONTROLS
  document.getElementById('btn-save').addEventListener('click', saveState);
  document.getElementById('btn-reset-draft').addEventListener('click', () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
    hydrateState(readEmbeddedState(), 'Draft cleared — reset to embedded state');
  });
  document.getElementById('btn-import').addEventListener('click', () => document.getElementById('inp-import-json').click());
  document.getElementById('inp-import-json').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.clips)) throw new Error('Missing clips[]');
        hydrateState(parsed, `Imported ${f.name} (${parsed.clips.length} clips)`);
      } catch (err) { toast(`Import error: ${err.message}`, 'err'); }
    };
    reader.readAsText(f);
    e.target.value = '';
  });
  document.getElementById('btn-undo').addEventListener('click', doUndo);
  document.getElementById('btn-redo').addEventListener('click', doRedo);
  document.getElementById('btn-safe').addEventListener('click', (e) => {
    showSafe = !showSafe;
    document.getElementById('safe-margins').classList.toggle('show', showSafe);
    e.currentTarget.classList.toggle('active', showSafe);
  });
  document.getElementById('btn-overlays').addEventListener('click', (e) => {
    showOverlays = !showOverlays;
    e.currentTarget.classList.toggle('active', showOverlays);
    applyTrackLayering();
  });

  // Transport
  document.getElementById('btn-play').addEventListener('click', togglePlay);
  document.getElementById('btn-prev').addEventListener('click', () => loadAndSeekClip(Math.max(0, activeIdx - 1), 0, isPlaying));
  document.getElementById('btn-next').addEventListener('click', () => loadAndSeekClip(Math.min(state.clips.length - 1, activeIdx + 1), 0, isPlaying));
  document.getElementById('btn-step-back').addEventListener('click', () => { pausePlay(); seekLocal(getLocalTime() - 0.1); });
  document.getElementById('btn-step-fwd').addEventListener('click', () => { pausePlay(); seekLocal(getLocalTime() + 0.1); });
  document.getElementById('btn-loop-clip').addEventListener('click', (e) => {
    loopClip = !loopClip; state.settings.loopClip = loopClip;
    e.currentTarget.classList.toggle('active', loopClip);
    toast(`Loop single clip: ${loopClip ? 'ON' : 'OFF'}`);
  });
  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) monitorBox.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  // Tabs (left & right independently)
  document.querySelectorAll('.tab[data-ltab]').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab[data-ltab]').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('#ltab-fx, #ltab-t3d').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    document.getElementById(`ltab-${t.dataset.ltab}`).classList.add('active');
  }));
  document.querySelectorAll('.tab[data-rtab]').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab[data-rtab]').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('#rtab-subs, #rtab-elements, #rtab-mixer, #rtab-trim').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    document.getElementById(`rtab-${t.dataset.rtab}`).classList.add('active');
  }));

  // FX sliders
  ['brightness', 'contrast', 'saturation', 'warmth', 'vignette'].forEach(k => {
    const sl = document.getElementById(`sl-${k}`);
    sl.addEventListener('pointerdown', pushUndo);
    sl.addEventListener('input', () => {
      const c = activeClip(); if (!c) return;
      c.grade[k] = Number(sl.value); c.gradePreset = 'Custom';
      setDirty(true); syncFXUI();
    });
  });
  document.getElementById('chk-stab').addEventListener('change', (e) => {
    pushUndo(); activeClip().stab = e.target.checked; setDirty(true); syncFXUI();
  });
  document.getElementById('chk-proxy').addEventListener('change', (e) => {
    useProxies = e.target.checked; state.settings.useProxies = useProxies;
    loadAndSeekClip(activeIdx, getLocalTime(), isPlaying);
  });
  document.getElementById('btn-fx-reset').addEventListener('click', () => {
    pushUndo(); activeClip().grade = clone(state.effectsPresets.Natural); activeClip().gradePreset = 'Natural';
    setDirty(true); syncFXUI();
  });
  function renderClipFadeCopySafe() {}
  document.getElementById('btn-fx-copy-scene').addEventListener('click', () => {
    const c = activeClip(); pushUndo();
    let n = 0;
    state.clips.forEach(o => { if (o.scene === c.scene) { o.grade = clone(c.grade); o.gradePreset = c.gradePreset; n++; } });
    setDirty(true); toast(`Copied color grade to ${n} "${c.scene}" clips (fades preserved)`, 'ok');
  });

  // 3D Transform controls
  document.getElementById('t3d-target').addEventListener('change', () => {
    const v = document.getElementById('t3d-target').value;
    selectedElId = v.startsWith('el_') ? v : null;
    syncTransformUI(); renderElementsPanel(); renderOverlays(getLocalTime());
  });
  document.getElementById('t3d-template').addEventListener('change', (e) => {
    pushUndo();
    const tpl = (state.templates || []).find(t => t.id === e.target.value);
    const tgt = getTransformTarget();
    if (tpl) {
      tgt.motion = tpl.motion;
      Object.assign(tgt.transform, clone(tpl.transform));
      setDirty(true); syncTransformUI(); renderOverlays(getLocalTime());
    }
  });
  ['x', 'y', 'z', 'rotX', 'rotY', 'rotZ', 'scale', 'perspective', 'opacity'].forEach(k => {
    const inp = document.getElementById(`t3d-${k}`);
    inp.addEventListener('pointerdown', pushUndo);
    inp.addEventListener('input', () => {
      const tgt = getTransformTarget();
      tgt.transform[k] = Number(inp.value);
      setDirty(true); syncTransformUI(); renderOverlays(getLocalTime());
    });
  });
  document.getElementById('btn-t3d-reset').addEventListener('click', () => {
    pushUndo(); const tgt = getTransformTarget();
    Object.assign(tgt.transform, clone(DEF_TR)); tgt.motion = 'none';
    setDirty(true); syncTransformUI(); renderOverlays(getLocalTime());
  });

  // Elements CRUD + Offline Asset Replace
  function addElement(type) {
    if (isTrackLocked('v4_elements')) { toast('Track V4 is locked — unlock to add element', 'err'); return; }
    pushUndo();
    const id = `el_${Date.now().toString(36)}`;
    const c = activeClip();
    const el = {
      id, name: type === 'image' ? 'New Image' : type === 'badge' ? 'New Badge' : 'New Text',
      type, text: type === 'badge' ? 'PRO TIP' : 'Title Overlay', src: '',
      clipTag: '*', start: c ? c.timelineStart : 0, end: c ? c.timelineEnd : 9999,
      visible: true, color: '#38bdf8', bg: 'rgba(15,23,42,0.9)', fontSize: type === 'text' ? 42 : 24,
      transform: clone(DEF_TR), motionTemplate: 'none',
    };
    state.elements.push(el);
    selectedElId = id;
    setDirty(true);
    syncTargetSelect();
    document.getElementById('t3d-target').value = id;
    syncTransformUI(); renderElementsPanel(); renderTimeline(); renderOverlays(getLocalTime());
  }
  document.getElementById('btn-add-el-text').addEventListener('click', () => addElement('text'));
  document.getElementById('btn-add-el-badge').addEventListener('click', () => addElement('badge'));
  document.getElementById('btn-add-el-img').addEventListener('click', () => addElement('image'));
  document.getElementById('btn-el-del').addEventListener('click', () => {
    if (isTrackLocked('v4_elements')) { toast('Track V4 is locked — unlock to delete element', 'err'); return; }
    if (!selectedElId) return;
    pushUndo(); state.elements = state.elements.filter(x => x.id !== selectedElId);
    selectedElId = null; setDirty(true); syncTargetSelect(); renderElementsPanel(); renderTimeline(); renderOverlays(getLocalTime());
  });
  ['name', 'text', 'src', 'clip', 'size', 'start', 'end', 'color', 'motion'].forEach(f => {
    const inp = document.getElementById(`el-${f}`);
    inp.addEventListener('focus', () => { elUndoPushed = false; });
    inp.addEventListener('input', (e) => {
      if (isTrackLocked('v4_elements')) { toast('Track V4 is locked — unlock to edit element', 'err'); renderElementsPanel(); return; }
      const el = (state.elements || []).find(x => x.id === selectedElId);
      if (!el) return;
      if (!elUndoPushed) { pushUndo(); elUndoPushed = true; }
      if (f === 'clip') el.clipTag = e.target.value;
      else if (f === 'size') el.fontSize = Number(e.target.value) || 24;
      else if (f === 'start' || f === 'end') el[f] = Number(e.target.value) || 0;
      else if (f === 'motion') el.motionTemplate = e.target.value;
      else if (f === 'src') {
        el.src = e.target.value;
        delete el.fileLabel;
      } else {
        el[f] = e.target.value;
        if (f === 'name') {
          const cardName = document.querySelector(`.el-card[data-id="${el.id}"] .el-name`);
          if (cardName) cardName.textContent = el.name || '(Untitled)';
          const opt = document.querySelector(`#t3d-target option[value="${el.id}"]`);
          if (opt) opt.textContent = `El: ${el.name || '(Untitled)'}`;
        }
      }
      setDirty(true); renderTimeline(); renderOverlays(getLocalTime());
    });
  });
  document.getElementById('el-file-replace').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    const el = (state.elements || []).find(x => x.id === selectedElId);
    if (!f || !el) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (!state.elements.includes(el)) return;
      pushUndo();
      el.type = 'image';
      el.src = String(reader.result);
      el.fileLabel = f.name;
      setDirty(true); renderElementsPanel(); renderOverlays(getLocalTime());
      toast(`Replaced image with ${f.name} (DataURL offline)`, 'ok');
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  });
  document.getElementById('clip-media-replace').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    const c = activeClip();
    if (!f || !c) return;
    runtimeBlobSrc[c.tag] = URL.createObjectURL(f);
    extractWaveformFromFile(f, 4).then(wf => { if (wf) { c.wf = wf; renderWaveforms(); } });
    loadAndSeekClip(activeIdx, 0, false);
    toast(`Loaded local preview override: ${f.name}`, 'ok');
    e.target.value = '';
  });

  // Audio Mixer
  ['a1', 'a2', 'a3'].forEach(ch => {
    const volEl = document.getElementById(`vol-${ch}`);
    volEl.addEventListener('pointerdown', () => { mixerUndoPushed = false; });
    volEl.addEventListener('input', (e) => {
      if (!mixerUndoPushed) { pushUndo(); mixerUndoPushed = true; }
      const a = getAudioTrack(ch); a.volume = Number(e.target.value) / 100;
      setDirty(true); syncMixerUI();
    });
  });
  document.querySelectorAll('.ms-btn').forEach(btn => btn.addEventListener('click', () => {
    pushUndo();
    const ch = btn.dataset.ch, act = btn.dataset.act;
    const a = getAudioTrack(ch); a[act] = !a[act];
    const tr = state.tracks.find(t => t.id.startsWith(ch + '_'));
    if (tr) { tr.muted = !!a.mute; tr.solo = !!a.solo; }
    setDirty(true); syncMixerUI(); renderTimeline();
  }));
  document.getElementById('bgm-select').addEventListener('change', (e) => {
    pushUndo(); activeClip().bgm = e.target.value || null;
    recalcBgmSpans();
    setDirty(true); syncBgmAt(seqTime, isPlaying && !video.paused); renderTimeline();
  });
    /* keep audio track mute/solo mirrored from timeline headers */
  document.getElementById('btn-bgm-preview').addEventListener('click', (e) => {
    const url = document.getElementById('bgm-select').value;
    if (auditionPlaying) { stopAudition(); return; }
    if (!url || url.startsWith('demo:')) return;
    const button = e.currentTarget;
    if (isDemoUrl(url)) { toast('Demo BGM bed (replace with relative MP3/WAV)', 'ok'); return; }
    bgmAudition.src = resolveUrl(url);
    bgmAudition.volume = Math.max(0.25, effectiveGain('a2') || 0.35);
    bgmAudition.play().then(() => {
      if (bgmAudition.paused) return;
      auditionPlaying = true;
      bgmPreview = true;
      button.textContent = '■ Stop';
    }).catch(() => {});
  });

  // Add subtitle & Trim
  document.getElementById('btn-add-sub').addEventListener('click', () => {
    if (isTrackLocked('v3_subs')) { toast('Track V3 is locked — unlock to add subtitle', 'err'); return; }
    const c = activeClip(); if (!c) return;
    pushUndo(); if (!c.subs) c.subs = [];
    const s0 = Number(getLocalTime().toFixed(1));
    c.subs.push([s0, Number(Math.min(c.dur, s0 + 3).toFixed(1)), 'Host', 'New subtitle line...']);
    setDirty(true); renderSubEditor(); renderTimeline(); renderOverlays(s0 + 0.1);
  });
  document.getElementById('btn-clear-badge').addEventListener('click', () => { document.getElementById('ed-badge-k').value = ''; document.getElementById('ed-badge-s').value = ''; });
  document.getElementById('btn-clear-callout').addEventListener('click', () => { document.getElementById('ed-callout-text').value = ''; });
  document.getElementById('btn-clear-lt').addEventListener('click', () => { document.getElementById('ed-lt-name').value = ''; document.getElementById('ed-lt-sub').value = ''; });
  document.getElementById('btn-apply-trim').addEventListener('click', () => {
    if (isTrackLocked('v1_video') || isTrackLocked('v2_overlays')) {
      toast('Track V1/V2 is locked — unlock to apply trim/overlays', 'err'); return;
    }
    const c = activeClip(); if (!c) return;
    pushUndo();
    c.ss = Math.max(0, Number(document.getElementById('ed-ss').value) || 0);
    c.dur = Math.max(0.5, Number(document.getElementById('ed-dur').value) || c.dur);
    const bk = document.getElementById('ed-badge-k').value.trim();
    c.badge = bk ? [bk, document.getElementById('ed-badge-s').value.trim()] : null;
    const ct = document.getElementById('ed-callout-text').value.trim();
    c.callout = ct ? {
      text: ct, start: Number(document.getElementById('ed-callout-s').value) || 0,
      end: Number(document.getElementById('ed-callout-e').value) || c.dur,
      rot: Number(document.getElementById('ed-callout-rot').value) || 0,
      color: document.getElementById('ed-callout-color').value || 'blue',
    } : null;
    const ln = document.getElementById('ed-lt-name').value.trim();
    c.lt = ln ? { name: ln, sub: document.getElementById('ed-lt-sub').value.trim(), start: Number(document.getElementById('ed-lt-s').value) || 0, end: Number(document.getElementById('ed-lt-e').value) || Math.min(5, c.dur) } : null;
    recalcTimeline();
    const localT = getLocalTime();
    seqTime = c.timelineStart + localT;
    setDirty(true); syncFXUI(); syncFadeUI();
    applyFadeVisualsAndAudio(localT);
    renderTimeline(); renderOverlays(localT);
    toast('Updated trim & overlays', 'ok');
  });

  // Zoom & ruler scrub
  document.getElementById('tl-zoom-slider').addEventListener('input', (e) => { pxPerSec = Number(e.target.value); renderTimeline(); });
  document.getElementById('btn-zoom-fit').addEventListener('click', () => {
    if (!state) return;
    pxPerSec = Math.max(0.8, Math.min(28, (tlScroll.clientWidth - 40) / Math.max(1, state.totalDuration)));
    document.getElementById('tl-zoom-slider').value = String(pxPerSec.toFixed(1));
    renderTimeline();
  });
  const rulerEl = document.getElementById('tl-ruler');
  rulerEl.addEventListener('pointerdown', (e) => {
    draggingHead = true; pausePlay();
    seekSequence(Math.max(0, e.clientX - rulerEl.getBoundingClientRect().left) / pxPerSec);
    try { rulerEl.setPointerCapture(e.pointerId); } catch (_) { /* Inactive pointers cannot be captured. */ }
  });
  rulerEl.addEventListener('pointermove', (e) => {
    if (draggingHead) seekSequence(Math.max(0, e.clientX - rulerEl.getBoundingClientRect().left) / pxPerSec);
  });
  rulerEl.addEventListener('pointerup', () => { draggingHead = false; });
  rulerEl.addEventListener('pointercancel', () => { draggingHead = false; });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target?.tagName || ''));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveState(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
    if (e.key === 'Escape' && document.getElementById('render-modal')?.classList.contains('show')) {
      e.preventDefault();
      closeRenderModal();
      return;
    }
    if (typing) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); pausePlay(); seekLocal(getLocalTime() - 0.1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); pausePlay(); seekLocal(getLocalTime() + 0.1); }
  });


  // --- VIDEO / AUDIO / BGM FADE ENVELOPES + TIMELINE RAMPS ---
  function clampFade(val, dur) {
    const d = Math.max(0.1, Number(dur) || 0.1);
    return Math.max(0, Math.min(d / 2, Number(val) || 0));
  }
  function fadeEnvelope(localT, dur, fIn, fOut) {
    let g = 1;
    const fi = clampFade(fIn, dur);
    const fo = clampFade(fOut, dur);
    if (fi > 0.01 && localT < fi) g = Math.min(g, Math.max(0, localT / fi));
    if (fo > 0.01 && localT > dur - fo) g = Math.min(g, Math.max(0, (dur - localT) / fo));
    return Math.max(0, Math.min(1, g));
  }
  function getClipFadeObj(c) {
    return {
      vIn: Math.max(0, Number(c?.fadeIn) || 0),
      vOut: Math.max(0, Number(c?.fadeOut) || 0),
      aIn: Math.max(0, Number(c?.audioFadeIn) || 0),
      aOut: Math.max(0, Number(c?.audioFadeOut) || 0),
      bIn: (c && c.bgmFadeIn !== undefined && c.bgmFadeIn !== null) ? Math.max(0, Number(c.bgmFadeIn)) : 0.35,
      bOut: (c && c.bgmFadeOut !== undefined && c.bgmFadeOut !== null) ? Math.max(0, Number(c.bgmFadeOut)) : 0.45,
    };
  }
  function getBgmSpanFades(sp) {
    const sc = state.clips.find(c => c.bgm === sp.url && Math.abs(c.timelineStart - sp.start) < 0.05);
    const ec = state.clips.find(c => c.bgm === sp.url && Math.abs(c.timelineEnd - sp.end) < 0.05);
    return { fadeIn: sc?.bgmFadeIn ?? 0.35, fadeOut: ec?.bgmFadeOut ?? 0.45 };
  }
  function getBgmSpanGain(time) {
    const span = findBgmSpanAt(time);
    if (!span) return 0;
    const { fadeIn, fadeOut } = getBgmSpanFades(span);
    const duration = Math.max(0.1, span.end - span.start);
    const local = Math.max(0, Math.min(duration, time - span.start));
    return fadeEnvelope(local, duration, fadeIn, fadeOut);
  }
  function applyFadeVisualsAndAudio(localT) {
    const c = activeClip();
    const fadeEl = document.getElementById('video-fade-overlay');
    if (!c) { if (fadeEl) fadeEl.style.opacity = '0'; return; }
    const f = getClipFadeObj(c);
    const vGain = fadeEnvelope(localT, c.dur, f.vIn, f.vOut);
    if (fadeEl) fadeEl.style.opacity = String(Math.max(0, Math.min(1, 1 - vGain)).toFixed(3));
    const aGain = fadeEnvelope(localT, c.dur, f.aIn, f.aOut);
    const baseA1 = effectiveGain('a1');
    video.volume = Math.min(1, baseA1 * aGain);
    video.muted = (baseA1 <= 0.001);
    bgmAudio.volume = Math.min(1, effectiveGain('a2') * getBgmSpanGain(seqTime));
  }
  function fadeRampSvg(dur, fIn, fOut, strokeColor) {
    const fi = clampFade(fIn, dur);
    const fo = clampFade(fOut, dur);
    if (fi <= 0.01 && fo <= 0.01) return '';
    const d = Math.max(0.1, Number(dur) || 1);
    const pIn = Math.min(50, (fi / d) * 100);
    const pOut = Math.min(50, (fo / d) * 100);
    let out = '<svg class="fade-ramp-svg" viewBox="0 0 100 100" preserveAspectRatio="none">';
    if (fi > 0.01) {
      out += `<polygon points="0,0 ${pIn.toFixed(1)},0 0,100" fill="rgba(2,6,23,0.62)"/>` +
        `<line x1="0" y1="100" x2="${pIn.toFixed(1)}" y2="0" stroke="${strokeColor}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    }
    if (fo > 0.01) {
      const x0 = (100 - pOut).toFixed(1);
      out += `<polygon points="${x0},0 100,0 100,100" fill="rgba(2,6,23,0.62)"/>` +
        `<line x1="${x0}" y1="0" x2="100" y2="100" stroke="${strokeColor}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    }
    return out + '</svg>';
  }
  function syncFadeUI() {
    const c = activeClip();
    if (!c) return;
    const f = getClipFadeObj(c);
    const set = (id, vId, v) => {
      const el = document.getElementById(id);
      const vl = document.getElementById(vId);
      const clamped = clampFade(v, c.dur);
      const label = String(Number(clamped.toFixed(3)));
      if (el) {
        el.max = String(c.dur / 2);
        el.step = 'any';
        el.value = String(clamped);
      }
      if (vl) vl.textContent = label + 's';
    };
    set('sl-vfade-in', 'val-vfade-in', f.vIn);
    set('sl-vfade-out', 'val-vfade-out', f.vOut);
    set('sl-afade-in', 'val-afade-in', f.aIn);
    set('sl-afade-out', 'val-afade-out', f.aOut);
    set('sl-bfade-in', 'val-bfade-in', f.bIn);
    set('sl-bfade-out', 'val-bfade-out', f.bOut);
  }
  [
    ['sl-vfade-in', 'fadeIn'], ['sl-vfade-out', 'fadeOut'],
    ['sl-afade-in', 'audioFadeIn'], ['sl-afade-out', 'audioFadeOut'],
    ['sl-bfade-in', 'bgmFadeIn'], ['sl-bfade-out', 'bgmFadeOut'],
  ].forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', pushUndo);
    el.addEventListener('input', () => {
      const c = activeClip(); if (!c) return;
      c[key] = Number(el.value) || 0;
      setDirty(true); syncFadeUI(); applyFadeVisualsAndAudio(getLocalTime()); renderTimeline();
    });
  });
  document.getElementById('btn-vfade-reset')?.addEventListener('click', () => {
    const c = activeClip(); if (!c) return; pushUndo();
    c.fadeIn = 0; c.fadeOut = 0; setDirty(true); syncFadeUI(); applyFadeVisualsAndAudio(getLocalTime()); renderTimeline();
  });
  document.getElementById('btn-afade-reset')?.addEventListener('click', () => {
    const c = activeClip(); if (!c) return; pushUndo();
    c.audioFadeIn = 0; c.audioFadeOut = 0; setDirty(true); syncFadeUI(); applyFadeVisualsAndAudio(getLocalTime()); renderTimeline();
  });
  document.getElementById('btn-bfade-reset')?.addEventListener('click', () => {
    const c = activeClip(); if (!c) return; pushUndo();
    c.bgmFadeIn = 0; c.bgmFadeOut = 0; setDirty(true); syncFadeUI(); applyFadeVisualsAndAudio(getLocalTime()); renderTimeline();
  });

  // --- RENDER FINAL MODAL (Offline file:/// + Live HTTP Server) ---
  let renderPollTimer = null;
  function buildRenderCmd() {
    const isSmoke = !!document.getElementById('chk-render-smoke')?.checked;
    return 'python -B "Assets\\Pipeline\\render_final.py" --state "Assets\\Pipeline\\project-state.json"' + (isSmoke ? ' --smoke-clips 0,1 --max-clip-sec 4.0' : '');
  }
  function updateRenderModalCmd() {
    const box = document.getElementById('render-cmd-box');
    if (box) box.textContent = buildRenderCmd();
  }
  function openRenderModal() {
    pausePlay();
    recalcTimeline();
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch (_) {}
    updateRenderModalCmd();
    const httpBtn = document.getElementById('btn-render-start-http');
    const modeDesc = document.getElementById('render-mode-desc');
    if (IS_HTTP) {
      httpBtn.style.display = 'flex';
      modeDesc.innerHTML = 'Default: <b>FULL render — all ' + state.clips.length + ' clips (' + fmtShort(state.totalDuration) + ')</b>. Overwrites <code>output/render_final.mp4</code> cleanly.';
    } else {
      httpBtn.style.display = 'none';
      modeDesc.innerHTML = 'Offline mode (<code>file:///</code>) — default command renders <b>FULL ' + state.clips.length + ' clips (' + fmtShort(state.totalDuration) + ')</b>. Save <code>project-state.json</code> into <code>Assets/Pipeline/</code>, then copy the command or run <code>Render_Final.bat</code>.';
    }
    document.getElementById('render-modal').classList.add('show');
  }
  function closeRenderModal() {
    document.getElementById('render-modal').classList.remove('show');
    if (renderPollTimer) { clearInterval(renderPollTimer); renderPollTimer = null; }
  }
  document.getElementById('btn-render')?.addEventListener('click', openRenderModal);
  document.getElementById('btn-render-close')?.addEventListener('click', closeRenderModal);
  document.getElementById('render-modal')?.addEventListener('click', (e) => { if (e.target.id === 'render-modal') closeRenderModal(); });
  document.getElementById('chk-render-smoke')?.addEventListener('change', updateRenderModalCmd);
  document.getElementById('btn-render-save-json')?.addEventListener('click', saveState);
  document.getElementById('btn-render-copy-cmd')?.addEventListener('click', () => {
    const cmd = buildRenderCmd();
    navigator.clipboard?.writeText(cmd).then(() => toast('Render command copied!', 'ok')).catch(() => toast('Select & copy command from box'));
  });
  document.getElementById('btn-render-dl-bat')?.addEventListener('click', () => {
    const bat = '@echo off\r\ncd /d "%~dp0"\r\n' + buildRenderCmd() + '\r\necho.\r\npause\r\n';
    const blob = new Blob([bat], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Render_Final.bat';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
    toast('Downloaded Render_Final.bat — put in project folder & double-click!', 'ok');
  });
  async function pollRenderStatus() {
    const statusLine = document.getElementById('render-status-line');
    const logBox = document.getElementById('render-log-box');
    try {
      const r = await fetch('/api/render-status');
      const d = await r.json();
      logBox.classList.add('show');
      logBox.textContent = (d.logTail || []).join('\n');
      logBox.scrollTop = logBox.scrollHeight;
      if (d.running) {
        statusLine.textContent = 'Rendering output/render_final.mp4...';
        statusLine.style.color = '#fbbf24';
      } else {
        if (renderPollTimer) { clearInterval(renderPollTimer); renderPollTimer = null; }
        document.getElementById('btn-render-start-http').disabled = false;
        if (d.returncode === 0) {
          statusLine.textContent = 'PASS — output/render_final.mp4 updated!';
          statusLine.style.color = '#34d399';
        } else {
          statusLine.textContent = 'Render failed (code ' + d.returncode + ')';
          statusLine.style.color = '#f87171';
        }
      }
    } catch (err) {
      statusLine.textContent = 'Status poll error: ' + err.message;
    }
  }
  document.getElementById('btn-render-start-http')?.addEventListener('click', async () => {
    const statusLine = document.getElementById('render-status-line');
    const btn = document.getElementById('btn-render-start-http');
    btn.disabled = true;
    statusLine.textContent = 'Saving state & starting render...';
    statusLine.style.color = '#fbbf24';
    try {
      await fetch('/api/save-state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state) });
      const isSmoke = !!document.getElementById('chk-render-smoke')?.checked;
      const r = await fetch('/api/render', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isSmoke ? { smokeClips: '0,1', maxClipSec: 4.0, noGit: true } : {}),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Server rejected render');
      pollRenderStatus();
      renderPollTimer = setInterval(pollRenderStatus, 1200);
    } catch (err) {
      btn.disabled = false;
      statusLine.textContent = 'Error: ' + err.message;
      statusLine.style.color = '#f87171';
    }
  });

  initLoad();
})();
