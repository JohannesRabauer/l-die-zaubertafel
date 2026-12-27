/*
 * The writing surface. The strokes are kept as points, the canvas is only their picture:
 * so nothing gets lost or blurred when the size of the board changes.
 *
 * Layers: #tafel-hazy (dust of earlier writing and the answer boxes), #tafel-canvas (chalk),
 * #tafel-fx (falling dust and sparkles).
 */
(function () {
  const TILE = 256, ERASER = 24;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas, ctx, back, backCtx, fx, fxCtx, haze, hazeCtx, sponge;
  let w = 0, h = 0, dpr = 1;
  let strokes = [];
  let zoneMaker = null, zones = [];
  let tool = 'chalk', color = '#fbf8ee';
  let active = null; // { id, stroke } while the pen is down
  let wipe = null, dance = null;
  let particles = [], fxRunning = false, lastFx = 0;
  let handlers = {};
  const patterns = {};

  function init(callbacks) {
    handlers = callbacks || {};
    canvas = document.getElementById('tafel-canvas');
    back = document.getElementById('tafel-hazy');
    fx = document.getElementById('tafel-fx');
    sponge = document.getElementById('wipe-sponge');
    ctx = canvas.getContext('2d');
    backCtx = back.getContext('2d');
    fxCtx = fx.getContext('2d');
    haze = document.createElement('canvas');
    hazeCtx = haze.getContext('2d');

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);
    // Older phones scroll or zoom in spite of touch-action
    canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
    window.addEventListener('resize', resize);
    resize();
  }

  // --- Chalk texture: the grain belongs to the board, so every redraw looks the same
  function grainTile(rgb, coverage, alpha) {
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const x = c.getContext('2d'), img = x.createImageData(TILE, TILE);
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const noise = new Float32Array(TILE * TILE).map(rnd);
    const at = (px, py) => noise[((py + TILE) % TILE) * TILE + (px + TILE) % TILE];
    const values = new Float32Array(TILE * TILE);
    for (let py = 0; py < TILE; py++) for (let px = 0; px < TILE; px++) {
      let sum = at(px, py) * 1.6;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sum += at(px + a, py + b);
      values[py * TILE + px] = sum;
    }
    const limit = Float32Array.from(values).sort()[Math.floor(TILE * TILE * coverage)];
    for (let i = 0; i < values.length; i++) {
      img.data[i * 4] = rgb[0]; img.data[i * 4 + 1] = rgb[1]; img.data[i * 4 + 2] = rgb[2];
      img.data[i * 4 + 3] = values[i] <= limit ? 255 * alpha : 0;
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  function hexToRgb(hex) {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  }

  function chalk(hex) {
    if (!patterns[hex]) {
      const rgb = hexToRgb(hex);
      patterns[hex] = {
        core: ctx.createPattern(grainTile(rgb, 0.86, 0.94), 'repeat'),
        edge: ctx.createPattern(grainTile(rgb, 0.45, 0.55), 'repeat'),
      };
    }
    return patterns[hex];
  }

  // --- Size
  function resize() {
    const box = canvas.parentElement;
    const nw = box.clientWidth, nh = box.clientHeight, nd = Math.min(window.devicePixelRatio || 1, 3);
    if (!nw || !nh || (nw === w && nh === h && nd === dpr)) return;
    finishWipe();
    onUp();
    const old = zones, oldW = w, oldH = h;
    const oldHaze = document.createElement('canvas');
    if (haze.width && oldW) { oldHaze.width = haze.width; oldHaze.height = haze.height; oldHaze.getContext('2d').drawImage(haze, 0, 0); }
    const owners = strokes.map(s => zoneOf(s));
    w = nw; h = nh; dpr = nd;
    for (const c of [canvas, back, fx, haze]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    for (const c of [ctx, backCtx, fxCtx, hazeCtx]) c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (oldHaze.width) hazeCtx.drawImage(oldHaze, 0, 0, w, h);
    zones = zoneMaker ? zoneMaker(w, h) : [];
    if (oldW) {
      strokes.forEach((s, i) => {
        const from = old.find(z => z.id === owners[i]), to = zones.find(z => z.id === owners[i]);
        if (from && to && from.w > 0 && from.h > 0) moveStroke(s, from, to);
        else moveStroke(s, { x: 0, y: 0, w: oldW, h: oldH }, { x: 0, y: 0, w, h });
      });
    }
    drawBack();
    redraw();
  }

  // Same proportions, centred in the new box
  function moveStroke(s, from, to) {
    const k = Math.min(to.w / from.w, to.h / from.h);
    const ox = to.x + (to.w - from.w * k) / 2, oy = to.y + (to.h - from.h * k) / 2;
    s.pts.forEach(p => { p[0] = ox + (p[0] - from.x) * k; p[1] = oy + (p[1] - from.y) * k; });
  }

  // --- Answer boxes
  function setZones(maker) {
    zoneMaker = maker;
    zones = maker && w ? maker(w, h) : [];
    if (w) drawBack();
  }

  function zoneOf(stroke) {
    if (!zones.length) return null;
    let best = null, most = 0;
    for (const z of zones) {
      let n = 0;
      for (const p of stroke.pts) if (p[0] >= z.x - 6 && p[0] <= z.x + z.w + 6 && p[1] >= z.y - 6 && p[1] <= z.y + z.h + 6) n++;
      if (n > most) { most = n; best = z; }
    }
    return best && most >= stroke.pts.length / 2 ? best.id : null;
  }

  function getStrokes(zoneId) {
    return zoneId === undefined ? strokes : strokes.filter(s => zoneOf(s) === zoneId);
  }

  function drawBack() {
    backCtx.clearRect(0, 0, w, h);
    backCtx.drawImage(haze, 0, 0, w, h);
    for (const z of zones) {
      const m = 5;
      backCtx.save();
      backCtx.lineCap = 'round';
      if (z.frame) {
        backCtx.strokeStyle = 'rgba(255, 224, 138, .75)';
        backCtx.lineWidth = 2.5;
        backCtx.setLineDash([9, 9]);
        roundRect(backCtx, z.x + m, z.y + m, z.w - 2 * m, z.h - 2 * m, 14);
        backCtx.stroke();
      }
      if (z.bar) {
        backCtx.setLineDash([]);
        backCtx.strokeStyle = chalk('#fbf8ee').core;
        backCtx.lineWidth = 6;
        backCtx.beginPath();
        backCtx.moveTo(z.bar[0], z.bar[2]);
        backCtx.lineTo(z.bar[1], z.bar[2]);
        backCtx.stroke();
      }
      if (z.label) {
        backCtx.fillStyle = 'rgba(255, 233, 168, .95)';
        backCtx.font = `${z.h > 130 ? 20 : 17}px Kreide, sans-serif`;
        backCtx.textBaseline = 'top';
        backCtx.fillText(z.label, z.x + 18, z.y + 13);
      }
      backCtx.restore();
    }
  }

  function roundRect(c, x, y, rw, rh, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + rw, y, x + rw, y + rh, r);
    c.arcTo(x + rw, y + rh, x, y + rh, r);
    c.arcTo(x, y + rh, x, y, r);
    c.arcTo(x, y, x + rw, y, r);
    c.closePath();
  }

  // --- Drawing a stroke
  function segment(c, s, i) {
    const p = s.pts, a = p[i], look = chalk(s.color);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const path = () => {
      c.beginPath();
      if (i === 0) { c.moveTo(a[0], a[1]); c.lineTo(a[0] + 0.1, a[1]); return; }
      const b = p[i - 1], start = i > 1 ? [(p[i - 2][0] + b[0]) / 2, (p[i - 2][1] + b[1]) / 2] : b;
      c.moveTo(start[0], start[1]);
      c.quadraticCurveTo(b[0], b[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      if (i === p.length - 1 && s.done) c.lineTo(a[0], a[1]);
    };
    c.strokeStyle = look.edge;
    c.lineWidth = a[2] * 1.22;
    path(); c.stroke();
    c.strokeStyle = look.core;
    c.lineWidth = a[2] * 0.86;
    path(); c.stroke();
  }

  function drawStroke(c, s) {
    for (let i = 0; i < s.pts.length; i++) segment(c, s, i);
  }

  function redraw() {
    ctx.clearRect(0, 0, w, h);
    strokes.forEach(s => drawStroke(ctx, s));
  }

  // --- Pen
  function position(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height];
  }

  function baseWidth() {
    return Math.max(6, Math.min(10, Math.min(w, h * 1.6) / 60));
  }

  function onDown(e) {
    if (active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    finishWipe();
    stopDance();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    const [x, y] = position(e);
    active = { id: e.pointerId, x, y, time: e.timeStamp, stroke: null };
    if (handlers.onStart) handlers.onStart(x / w, y / h);
    if (tool === 'eraser') { erase(x, y, x, y); return; }
    const s = { color, pts: [[x, y, baseWidth() * 1.05]] };
    active.stroke = s;
    strokes.push(s);
    segment(ctx, s, 0);
    dust(x, y, 2);
  }

  function onMove(e) {
    if (!active || e.pointerId !== active.id) return;
    e.preventDefault();
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e]) addPoint(ev);
  }

  function addPoint(e) {
    const [x, y] = position(e);
    const d = Math.hypot(x - active.x, y - active.y);
    if (d < 1.2) return;
    const ms = Math.max(1, e.timeStamp - active.time), speed = Math.min(3, d / ms);
    if (tool === 'eraser') erase(active.x, active.y, x, y);
    else if (active.stroke) {
      const s = active.stroke, before = s.pts[s.pts.length - 1][2];
      const pressure = e.pointerType === 'pen' && e.pressure ? 0.6 + e.pressure * 0.9 : 1.14 - speed * 0.16;
      s.pts.push([x, y, before * 0.7 + baseWidth() * pressure * 0.3]);
      segment(ctx, s, s.pts.length - 1);
      if (Math.random() < d / 30) dust(x, y, 1);
    }
    active.x = x; active.y = y; active.time = e.timeStamp;
    if (handlers.onMove) handlers.onMove(x / w, y / h, speed);
  }

  function onUp(e) {
    if (!active || (e && e.pointerId !== undefined && e.pointerId !== active.id)) return;
    const s = active.stroke;
    active = null;
    if (s) { s.done = true; segment(ctx, s, s.pts.length - 1); }
    if (handlers.onEnd) handlers.onEnd();
  }

  // --- Sponge
  function erase(x0, y0, x1, y1) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = ERASER * 2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + 0.1, y1); ctx.stroke();
    ctx.restore();
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      strokes = strokes.flatMap(s => cut(s, x, y));
    }
  }

  // The parts of a stroke that the sponge did not touch
  function cut(s, x, y) {
    const near = p => Math.hypot(p[0] - x, p[1] - y) < ERASER;
    const dense = [s.pts[0]];
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1], b = s.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5);
      for (let k = 1; k < n; k++) dense.push([0, 1, 2].map(m => a[m] + (b[m] - a[m]) * k / n));
      dense.push(b);
    }
    if (!dense.some(near)) return [s];
    const parts = [];
    let part = [];
    for (const p of dense) {
      if (near(p)) { if (part.length) parts.push(part); part = []; } else part.push(p);
    }
    if (part.length) parts.push(part);
    return parts.map(pts => ({ color: s.color, done: true, pts }));
  }

  // Wiping leaves a little haze, like on a real board
  function addHaze() {
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(w / 14)); small.height = Math.max(1, Math.round(h / 14));
    small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
    hazeCtx.save();
    hazeCtx.globalCompositeOperation = 'destination-out';
    hazeCtx.fillStyle = 'rgba(0,0,0,.4)';
    hazeCtx.fillRect(0, 0, w, h);
    hazeCtx.globalCompositeOperation = 'source-over';
    hazeCtx.globalAlpha = 0.2;
    hazeCtx.imageSmoothingEnabled = true;
    hazeCtx.drawImage(small, 0, 0, w, h);
    hazeCtx.restore();
    drawBack();
  }

  // onlyAnswer keeps the notes beside the answer boxes
  function clear(animated, onlyAnswer) {
    finishWipe();
    stopDance();
    onUp();
    const gone = strokes.filter(s => !onlyAnswer || zoneOf(s));
    if (!gone.length) return;
    const rest = strokes.filter(s => !gone.includes(s));
    addHaze();
    strokes = rest;
    if (!animated || reducedMotion() || rest.length) { redraw(); return; }
    wipe = { start: performance.now() };
    sponge.classList.add('wiping');
    requestAnimationFrame(wipeFrame);
  }

  // A clean board without any haze, for a new game
  function wash() {
    finishWipe();
    stopDance();
    strokes = [];
    hazeCtx.clearRect(0, 0, w, h);
    drawBack();
    redraw();
  }

  function wipeFrame(now) {
    if (!wipe) return;
    const t = Math.min(1, Math.max(0, now - wipe.start) / 480);
    const x = t * (w + 100) - 50, y = h / 2 + Math.sin(t * 15) * h * 0.3;
    ctx.clearRect(0, 0, x, h);
    sponge.style.transform = `translate(${x - 45}px, ${y - 35}px) rotate(${Math.sin(t * 15) * 14}deg)`;
    if (t < 1) requestAnimationFrame(wipeFrame); else finishWipe();
  }

  function finishWipe() {
    if (!wipe) return;
    wipe = null;
    sponge.classList.remove('wiping');
    redraw();
  }

  // --- Dust and sparkles
  function dust(x, y, n) {
    if (reducedMotion()) return;
    for (let i = 0; i < n && particles.length < 160; i++) particles.push({ x: x + Math.random() * 8 - 4, y: y + 3, vx: Math.random() * 14 - 7, vy: 10 + Math.random() * 25, g: 90, life: 0.7 + Math.random() * 0.5, age: 0, size: 0.8 + Math.random() * 1.4, color });
    runFx();
  }

  function sparkle(x, y, n = 26) {
    if (reducedMotion()) return;
    const colors = ['#ffe07a', '#ffb3cf', '#a9dcff', '#bff0b0', '#fbf8ee'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 60 + Math.random() * 190;
      particles.push({ x: x * w, y: y * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 160, life: 0.7 + Math.random() * 0.6, age: 0, size: 5 + Math.random() * 7, star: true, spin: Math.random() * 6, color: colors[i % colors.length] });
    }
    runFx();
  }

  function runFx() {
    if (fxRunning) return;
    fxRunning = true;
    lastFx = performance.now();
    requestAnimationFrame(fxFrame);
  }

  function fxFrame(now) {
    const dt = Math.min(0.05, Math.max(0, now - lastFx) / 1000);
    lastFx = now;
    fxCtx.clearRect(0, 0, w, h);
    particles = particles.filter(p => (p.age += dt) < p.life);
    for (const p of particles) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      fxCtx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      if (p.star) {
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? p.size * 0.34 : p.size, a = i * Math.PI / 4 + p.spin + p.age * 3;
          fxCtx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
        }
      } else fxCtx.arc(p.x, p.y, p.size, 0, 6.3);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;
    if (particles.length) requestAnimationFrame(fxFrame);
    else { fxRunning = false; fxCtx.clearRect(0, 0, w, h); }
  }

  // --- Magic in free writing: the drawing starts to dance
  function startDance(onEnd) {
    if (!strokes.length || dance) return false;
    finishWipe();
    dance = { start: performance.now(), onEnd };
    for (let i = 0; i < 6; i++) setTimeout(() => { if (dance) sparkle(0.1 + Math.random() * 0.8, 0.15 + Math.random() * 0.6, 14); }, i * 450);
    requestAnimationFrame(danceFrame);
    return true;
  }

  function danceFrame(now) {
    if (!dance) return;
    const t = Math.max(0, now - dance.start) / 1000, total = 4;
    if (t >= total) { stopDance(); return; }
    const size = (reducedMotion() ? 2 : 9) * Math.sin(Math.min(1, t / total) * Math.PI);
    ctx.clearRect(0, 0, w, h);
    for (const s of strokes) {
      drawStroke(ctx, { color: s.color, done: true, pts: s.pts.map(([x, y, b]) => [x + size * Math.sin(t * 7 + y / 45), y + size * 1.2 * Math.sin(t * 9 + x / 70), b]) });
    }
    requestAnimationFrame(danceFrame);
  }

  function stopDance() {
    if (!dance) return;
    const end = dance.onEnd;
    dance = null;
    redraw();
    if (end) end();
  }

  // --- Saving the free drawing (in parts per thousand of the board)
  function save() {
    return { r: w / h, s: strokes.slice(-400).map(s => ({ c: s.color, p: s.pts.map(p => [Math.round(p[0] / w * 1000), Math.round(p[1] / w * 1000), Math.round(p[2] * 10) / 10]) })) };
  }

  function load(data) {
    try {
      const list = data.s.filter(s => /^#[0-9a-f]{6}$/i.test(s.c) && s.p.length && s.p.every(p => p.length === 3 && p.every(Number.isFinite)));
      if (!(data.r > 0)) return;
      const from = { x: 0, y: 0, w: 1000, h: 1000 / data.r };
      strokes = list.map(s => ({ color: s.c, done: true, pts: s.p.map(p => p.slice()) }));
      strokes.forEach(s => moveStroke(s, from, { x: 0, y: 0, w, h }));
      redraw();
    } catch (e) { strokes = []; }
  }

  // Grain for chalk lettering in the page
  function grainUrl() {
    return grainTile([0, 0, 0], 0.93, 1).toDataURL();
  }

  window.Tafel = {
    init, resize, clear, wash, setZones, getStrokes, sparkle, startDance, stopDance, save, load, grainUrl,
    setTool: t => { tool = t; }, setColor: c => { color = c; tool = 'chalk'; },
    isWriting: () => !!active,
  };
})();
