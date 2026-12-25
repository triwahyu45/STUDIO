(() => {
  const IS_HTTP = location.protocol.startsWith('http');
  const DRAFT_KEY = 'studio_nle_state_v1';
  const KW_DEFAULT = ['demo','studio','timeline','preview','layer','proxy','render','keyframe'];
  const DEF_TR = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1, perspective: 900, opacity: 1 };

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
    video.volume = Math.min(1, effectiveGain('a1'));
    video.muted = effectiveGain('a1') <= 0.001;
    bgmAudio.volume = Math.min(1, effectiveGain('a2'));
    bgmAudio.muted = effectiveGain('a2') <= 0.001;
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
      return `translateY(${((1 - Math.pow(1 - p, 3)) * 22).toFixed(1)}px)`;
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

    // 3D transform on subtitle dialog bar
    const sTr = state.layers?.subtitleBar?.transform || DEF_TR;
    const sDlg = document.getElementById('sub-dialog');
    sDlg.style.transform = buildTransformCSS(sTr, motionCSS(state.layers?.subtitleBar?.motion, localT));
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
      document.getElementById('ov-badge-k').textContent = c.badge[0];
      document.getElementById('ov-badge-s').textContent = c.badge[1] || '';
      document.getElementById('ov-rec-dot').style.opacity = (Math.floor(localT * 2) % 2 === 0) ? '1' : '0.35';
      const [ox, oy] = ovCfg.badgeOffset || [0, 0];
      badgeEl.style.transform = `translate(${ox}px, ${oy}px)`;
      badgeEl.classList.add('show');
    } else badgeEl.classList.remove('show');

    const callEl = document.getElementById('ov-callout');
    if (c.callout && c.callout.text && localT >= c.callout.start && localT <= c.callout.end) {
      const [ox, oy] = ovCfg.calloutOffset || [0, 0];
      callEl.textContent = c.callout.text;
      callEl.className = `ov-callout draggable show ${c.callout.color || ''}`;
      callEl.style.transform = `translate(${ox}px, ${oy}px) rotate(${c.callout.rot || 0}deg)`;
    } else callEl.className = 'ov-callout draggable';

    const ltEl = document.getElementById('ov-lt');
    if (c.lt && c.lt.name && localT >= c.lt.start && localT <= c.lt.end) {
      const [ox, oy] = ovCfg.ltOffset || [0, 0];
      document.getElementById('ov-lt-name').textContent = c.lt.name;
      document.getElementById('ov-lt-sub').textContent = c.lt.sub || '';
      ltEl.style.transform = `translate(${ox}px, ${oy}px)`;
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
        return `<div class="custom-el custom-el-badge${sel}" data-elid="${esc(el.id)}" style="${css} color:${esc(el.color || '#38bdf8')}; border-color:${esc(el.color || '#38bdf8')}; background:${esc(el.bg || 'rgba(15,23,42,0.9)')}; font-size:${((el.fontSize || 22) * scaleF).toFixed(1)}px;">${esc(el.text || el.name)}</div>`;
      }
      return `<div class="custom-el custom-el-text${sel}" data-elid="${esc(el.id)}" style="${css} color:${esc(el.color || '#f8fafc')}; font-size:${((el.fontSize || 38) * scaleF).toFixed(1)}px;">${esc(el.text || el.name)}</div>`;
    }).join('');
    elLayer.querySelectorAll('.custom-el').forEach(dom => {
      dom.addEventListener('pointerdown', (e) => beginCanvasDrag(e, dom.dataset.elid));
    });
  }

  // Direct canvas drag-and-drop reposition synced bidirectionally with X/Y!
  function beginCanvasDrag(e, targetKey) {
    e.stopPropagation();
    const isEl = targetKey.startsWith('el_');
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
  window.addEventListener('pointermove', (e) => {
    if (!dragCtx) return;
    const dx = e.clientX - dragCtx.pX;
    const dy = e.clientY - dragCtx.pY;
    const scaleTo1920 = dragCtx.isEl ? (1920 / Math.max(1, monitorBox.clientWidth)) : 1;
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
    hideErr();

    document.getElementById('active-clip-badge').textContent = `${c.tag} (${c.dur.toFixed(1)}s)`;
    document.getElementById('proxy-pill').classList.toggle('show', !!(useProxies && c.previewSrc && !runtimeBlobSrc[c.tag]));
    document.getElementById('bgm-select').value = c.bgm || '';

    const clampedLocal = Math.max(0, Math.min(c.dur - 0.03, localOffset));
    if (isDemoClip(c)) {
      video.pause(); video.style.display = 'none'; demoCanvas.style.display = 'block';
      demoClock = clampedLocal; drawDemoFrame(c, demoClock);
      seqTime = c.timelineStart + clampedLocal;
      syncFXUI(); syncTransformUI(); renderSubEditor(); syncTrimEditor(); highlightActiveClip(); updatePlayhead(); renderOverlays(clampedLocal); warmupNextClip(idx);
      if (autoPlay && token === loadToken) await startPlay(token);
      return;
    }
    video.style.display = 'block'; demoCanvas.style.display = 'none';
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

    // Load BGM
    const bUrl = c.bgm ? resolveUrl(c.bgm) : '';
    if (bgmAudio.getAttribute('data-src') !== bUrl) {
      bgmAudio.setAttribute('data-src', bUrl);
      if (bUrl) bgmAudio.src = bUrl;
      else bgmAudio.removeAttribute('src');
    }

    seqTime = c.timelineStart + clampedLocal;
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
    if (isDemoClip(activeClip())) {
      isPlaying = true; demoLastTs = performance.now();
      document.getElementById('btn-play').textContent = '❚❚';
      return;
    }
    applyVolumes();
    try {
      await video.play();
      if (token !== loadToken) return;
      if (activeClip()?.bgm) bgmAudio.play().catch(() => {});
      isPlaying = true;
      document.getElementById('btn-play').textContent = '❚❚';
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showErr(`Playback blocked/failed: ${err?.message || err}`);
      isPlaying = false;
      document.getElementById('btn-play').textContent = '▶';
    }
  }
  function pausePlay() {
    isPlaying = false;
    video.pause();
    if (!bgmPreview) bgmAudio.pause();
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
        if (loopClip) { demoClock = 0; }
        else if (activeIdx < state.clips.length - 1) { loadAndSeekClip(activeIdx + 1, 0, true); }
        else { pausePlay(); }
      }
      requestAnimationFrame(tick); return;
    }
    if (c && isPlaying && !video.paused) {
      const base = c.ss;
      const localT = Math.max(0, (video.currentTime || base) - base);
      seqTime = c.timelineStart + Math.min(c.dur, localT);
      renderOverlays(Math.min(c.dur, localT));
      updatePlayhead();

      // SFX live trigger
      (c.sfx || []).forEach((sx, si) => {
        const key = `${c.tag}_${si}`;
        if (Math.abs(localT - sx.t) < 0.08 && lastSfxKey !== key) {
          lastSfxKey = key;
          const item = (state.sfx || []).find(x => x.name === sx.name);
          if (item) playSfx(item.url, sx.gain || 0.7);
        }
      });

      if (localT >= c.dur - 0.05 || video.ended) {
        if (loopClip) {
          lastSfxKey = '';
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

  function playSfx(url, gain = 1) {
    const g = effectiveGain('a3') * gain;
    if (g <= 0.001) return;
    const a = new Audio(resolveUrl(url));
    a.volume = Math.min(1, g);
    a.play().catch(() => {});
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
    document.getElementById('chk-proxy').checked = !!useProxies;
    document.getElementById('clip-meta-box').innerHTML =
      `Chapter: ${esc(c.chapter)}<br>` +
      `Orig: ${esc(c.src.split('/').pop())}<br>` +
      `Proxy: ${c.previewSrc ? esc(c.previewSrc.split('/').pop()) : 'none'}<br>` +
      `In/Out: ${c.ss.toFixed(1)}s → ${(c.ss + c.dur).toFixed(1)}s (${c.dur.toFixed(1)}s) • Stab: ${c.stab ? 'ON' : 'OFF'}`;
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
      pushUndo(); c.subs.splice(Number(b.dataset.i), 1); setDirty(true); renderSubEditor(); renderTimeline(); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-spk-sel').forEach(sel => sel.addEventListener('change', () => {
      pushUndo(); c.subs[Number(sel.dataset.i)][2] = sel.value; setDirty(true); renderSubEditor(); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-s0').forEach(inp => inp.addEventListener('change', () => {
      pushUndo(); c.subs[Number(inp.dataset.i)][0] = Math.max(0, Number(inp.value) || 0); setDirty(true); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-s1').forEach(inp => inp.addEventListener('change', () => {
      pushUndo(); c.subs[Number(inp.dataset.i)][1] = Math.max(0, Number(inp.value) || 0); setDirty(true); renderOverlays(getLocalTime());
    }));
    list.querySelectorAll('.sub-txt-ed').forEach(ta => ta.addEventListener('input', () => {
      c.subs[Number(ta.dataset.i)][3] = ta.value; setDirty(true); renderOverlays(getLocalTime());
    }));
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
        <button class="th-btn ${el.visible !== false ? 'on' : ''} el-eye" data-id="${esc(el.id)}" title="Toggle visibility">${el.visible !== false ? '◉' : '○'}</button>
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
    list.querySelectorAll('.el-eye').forEach(btn => btn.addEventListener('click', () => {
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
    document.getElementById('el-src').value = sel.src || '';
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

  // DYNAMIC MULTI-TRACK TIMELINE (supports Move Track Up/Down live z-index!)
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
    let hHtml = '<div class="tl-hdr-ruler">LAYER ORDER (TOP=FRONT)</div>';
    let tHtml = '';

    state.tracks.forEach((tr, ti) => {
      const h = tr.kind === 'video' ? 40 : 28;
      const isAudio = tr.kind === 'audio';
      const upDis = ti === 0 ? 'disabled' : '';
      const dnDis = ti === state.tracks.length - 1 ? 'disabled' : '';
      hHtml += `<div class="tl-hdr${tr.visible === false ? ' hidden-track' : ''}" style="height:${h}px;" data-ti="${ti}">` +
        `<div class="tl-hdr-left"><span class="tl-hdr-tag" style="background:${esc(tr.color)}">${esc(tr.code)}</span>` +
        `<span class="tl-hdr-name" title="${esc(tr.name)}">${esc(tr.name)}</span></div>` +
        `<div class="tl-hdr-btns">` +
        `<button class="th-btn tr-up" data-ti="${ti}" ${upDis} title="Move track UP (higher z-index)">↑</button>` +
        `<button class="th-btn tr-dn" data-ti="${ti}" ${dnDis} title="Move track DOWN">↓</button>` +
        (isAudio
          ? `<button class="th-btn tr-mute ${tr.muted ? 'mute-on' : ''}" data-ti="${ti}" title="Mute">M</button>` +
            `<button class="th-btn tr-solo ${tr.solo ? 'solo-on' : ''}" data-ti="${ti}" title="Solo">S</button>`
          : `<button class="th-btn tr-eye ${tr.visible !== false ? 'on' : ''}" data-ti="${ti}" title="Toggle visibility">${tr.visible !== false ? '◉' : '○'}</button>` +
            `<button class="th-btn tr-lock ${tr.locked ? 'on' : ''}" data-ti="${ti}" title="Lock">🔒</button>`) +
        `</div></div>`;

      let inner = '';
      if (tr.id === 'v1_video') {
        state.clips.forEach((c, ci) => {
          const x = c.timelineStart * pxPerSec;
          const w = Math.max(4, c.dur * pxPerSec);
          inner += `<div class="tl-clip v1-${esc(c.scene)}${ci === activeIdx ? ' selected' : ''}" data-idx="${ci}" style="left:${x}px;width:${w}px;">${esc(c.tag)}</div>`;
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
          if (c.kind === 'clip') {
            inner += `<div class="tl-pill a1" data-idx="${ci}" style="left:${c.timelineStart * pxPerSec}px;width:${Math.max(4, c.dur * pxPerSec)}px;"></div>`;
          }
        });
      } else if (tr.id === 'a2_bgm') {
        (state.bgmSpans || []).forEach(sp => {
          const lbl = (state.bgm || []).find(b => b.url === sp.url)?.label || sp.url.split('/').pop();
          inner += `<div class="tl-pill a2" style="left:${sp.start * pxPerSec}px;width:${Math.max(6, (sp.end - sp.start) * pxPerSec)}px;">♪ ${esc(lbl)}</div>`;
        });
      } else if (tr.id === 'a3_sfx') {
        state.clips.forEach((c, ci) => {
          (c.sfx || []).forEach(sx => {
            inner += `<div class="tl-dot" data-idx="${ci}" data-t="${sx.t || 0}" data-name="${esc(sx.name)}" style="left:${(c.timelineStart + (sx.t || 0)) * pxPerSec}px;">${esc(sx.name)}</div>`;
          });
        });
      }
      tHtml += `<div class="tl-track" style="height:${h}px;" data-tid="${esc(tr.id)}">${inner}</div>`;
    });

    hdrs.innerHTML = hHtml;
    cont.innerHTML = tHtml;

    // Track header button handlers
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
    cont.querySelectorAll('.tl-clip, .tl-pill.ov, .tl-pill.sub, .tl-pill.a1').forEach(el => {
      el.addEventListener('click', () => loadAndSeekClip(Number(el.dataset.idx), Number(el.dataset.t) || 0, false));
    });
    cont.querySelectorAll('.tl-dot').forEach(el => {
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

    updatePlayhead();
  }

  function moveTrack(idx, dir) {
    const ni = idx + dir;
    if (ni < 0 || ni >= state.tracks.length) return;
    pushUndo();
    const tmp = state.tracks[idx];
    state.tracks[idx] = state.tracks[ni];
    state.tracks[ni] = tmp;
    setDirty(true);
    applyTrackLayering();
    renderTimeline();
    toast(`Moved ${tmp.code} (${tmp.name}) ${dir < 0 ? 'UP (front)' : 'DOWN (back)'}`, 'ok');
  }

  function highlightActiveClip() {
    document.querySelectorAll('.tl-clip.selected').forEach(el => el.classList.remove('selected'));
    const cur = document.querySelector(`.tl-clip[data-idx="${activeIdx}"]`);
    if (cur) cur.classList.add('selected');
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
  document.getElementById('btn-fx-copy-scene').addEventListener('click', () => {
    const c = activeClip(); pushUndo();
    let n = 0;
    state.clips.forEach(o => { if (o.scene === c.scene) { o.grade = clone(c.grade); o.gradePreset = c.gradePreset; n++; } });
    setDirty(true); toast(`Copied grade to ${n} "${c.scene}" clips`, 'ok');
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
    if (!selectedElId) return;
    pushUndo(); state.elements = state.elements.filter(x => x.id !== selectedElId);
    selectedElId = null; setDirty(true); syncTargetSelect(); renderElementsPanel(); renderTimeline(); renderOverlays(getLocalTime());
  });
  ['name', 'text', 'src', 'clip', 'size', 'start', 'end', 'color', 'motion'].forEach(f => {
    document.getElementById(`el-${f}`).addEventListener('input', (e) => {
      const el = (state.elements || []).find(x => x.id === selectedElId);
      if (!el) return;
      if (f === 'clip') el.clipTag = e.target.value;
      else if (f === 'size') el.fontSize = Number(e.target.value) || 24;
      else if (f === 'start' || f === 'end') el[f] = Number(e.target.value) || 0;
      else if (f === 'motion') el.motionTemplate = e.target.value;
      else el[f] = e.target.value;
      setDirty(true); renderTimeline(); renderOverlays(getLocalTime());
    });
  });
  document.getElementById('el-file-replace').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    const el = (state.elements || []).find(x => x.id === selectedElId);
    if (!f || !el) return;
    const reader = new FileReader();
    reader.onload = () => {
      pushUndo();
      el.type = 'image';
      el.src = String(reader.result);
      document.getElementById('el-src').value = f.name;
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
    loadAndSeekClip(activeIdx, 0, false);
    toast(`Loaded local preview override: ${f.name}`, 'ok');
    e.target.value = '';
  });

  // Audio Mixer
  ['a1', 'a2', 'a3'].forEach(ch => {
    document.getElementById(`vol-${ch}`).addEventListener('input', (e) => {
      const a = getAudioTrack(ch); a.volume = Number(e.target.value) / 100;
      setDirty(true); syncMixerUI();
    });
  });
  document.querySelectorAll('.ms-btn').forEach(btn => btn.addEventListener('click', () => {
    const ch = btn.dataset.ch, act = btn.dataset.act;
    const a = getAudioTrack(ch); a[act] = !a[act];
    const tr = state.tracks.find(t => t.id.startsWith(ch + '_'));
    if (tr) { tr.muted = !!a.mute; tr.solo = !!a.solo; }
    setDirty(true); syncMixerUI(); renderTimeline();
  }));
  document.getElementById('bgm-select').addEventListener('change', (e) => {
    pushUndo(); activeClip().bgm = e.target.value || null;
    recalcBgmSpans();
    setDirty(true); loadAndSeekClip(activeIdx, getLocalTime(), isPlaying); renderTimeline();
  });
    /* keep audio track mute/solo mirrored from timeline headers */
    document.getElementById('btn-bgm-preview').addEventListener('click', (e) => {
    const url = document.getElementById('bgm-select').value;
    if (!url) return;
    if (bgmPreview) { bgmAudio.pause(); bgmPreview = false; e.currentTarget.textContent = '♪ Preview'; }
    else {
      bgmAudio.src = resolveUrl(url); bgmAudio.volume = Math.max(0.25, effectiveGain('a2') || 0.35);
      bgmAudio.play().then(() => { bgmPreview = true; e.currentTarget.textContent = '■ Stop'; }).catch(() => {});
    }
  });

  // Add subtitle & Trim
  document.getElementById('btn-add-sub').addEventListener('click', () => {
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
    recalcTimeline(); setDirty(true); syncFXUI(); renderTimeline(); renderOverlays(getLocalTime());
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
    rulerEl.setPointerCapture(e.pointerId);
  });
  rulerEl.addEventListener('pointermove', (e) => {
    if (draggingHead) seekSequence(Math.max(0, e.clientX - rulerEl.getBoundingClientRect().left) / pxPerSec);
  });
  rulerEl.addEventListener('pointerup', () => { draggingHead = false; });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target?.tagName || ''));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveState(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
    if (typing) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); pausePlay(); seekLocal(getLocalTime() - 0.1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); pausePlay(); seekLocal(getLocalTime() + 0.1); }
  });

  initLoad();
})();
