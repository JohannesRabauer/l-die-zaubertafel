/*
 * Handwriting recognition for numbers, working on the pen strokes (not on pixels).
 *
 * 1. Strokes that belong to one digit are grouped (a 4 or a 5 often needs two strokes).
 * 2. Every group becomes a small map of stroke directions, which does not depend on
 *    size, position, stroke order or line thickness.
 * 3. A small neural network (weights in recognize-weights.js, trained offline with
 *    tools/train-digits.js) rates the digits 0-9 and "this is no digit".
 *
 * A stroke is { pts: [[x, y], ...] }.
 */
(function () {
  const GRID = 8, DIRS = 4;
  const INPUTS = GRID * GRID * (DIRS + 1);
  const JUNK = 10;
  const SURE = 0.9, SURE_GAP = 0.25; // below this the game asks instead of judging
  let net = null;

  function boundsOf(strokes) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of strokes) for (const [x, y] of s.pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }

  // Evenly spaced points, lightly smoothed, so that slow and fast writing look the same
  function resample(pts, step) {
    const out = [pts[0].slice(0, 2)];
    let [px, py] = pts[0], rest = step;
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i];
      let d = Math.hypot(x - px, y - py);
      while (d >= rest && d > 0) {
        px += (x - px) * rest / d;
        py += (y - py) * rest / d;
        out.push([px, py]);
        d = Math.hypot(x - px, y - py);
        rest = step;
      }
      rest -= d;
      px = x; py = y;
    }
    const last = pts[pts.length - 1];
    const tail = out[out.length - 1];
    if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > step * 0.3) out.push([last[0], last[1]]);
    return out.map((p, i) => {
      if (i === 0 || i === out.length - 1) return p;
      return [(out[i - 1][0] + 2 * p[0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * p[1] + out[i + 1][1]) / 4];
    });
  }

  function features(strokes) {
    const b = boundsOf(strokes);
    const size = Math.max(b.w, b.h, 1);
    const f = new Float32Array(INPUTS);
    const add = (channel, x, y, value) => {
      const gx = Math.min(GRID - 1.001, Math.max(0, x * GRID - 0.5));
      const gy = Math.min(GRID - 1.001, Math.max(0, y * GRID - 0.5));
      const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
      const base = channel * GRID * GRID;
      f[base + iy * GRID + ix] += value * (1 - fx) * (1 - fy);
      f[base + iy * GRID + ix + 1] += value * fx * (1 - fy);
      f[base + (iy + 1) * GRID + ix] += value * (1 - fx) * fy;
      f[base + (iy + 1) * GRID + ix + 1] += value * fx * fy;
    };
    const nx = x => 0.5 + (x - b.cx) / size, ny = y => 0.5 + (y - b.cy) / size;
    for (const s of strokes) {
      const pts = resample(s.pts, size / 32);
      for (let i = 1; i < pts.length; i++) {
        const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
        const len = Math.hypot(dx, dy) / size;
        if (!len) continue;
        let a = Math.atan2(dy, dx) / Math.PI * DIRS;
        a = ((a % DIRS) + DIRS) % DIRS;
        const k = Math.floor(a), t = a - k;
        const mx = nx((pts[i][0] + pts[i - 1][0]) / 2), my = ny((pts[i][1] + pts[i - 1][1]) / 2);
        add(k % DIRS, mx, my, len * (1 - t) * 6);
        add((k + 1) % DIRS, mx, my, len * t * 6);
      }
      add(DIRS, nx(pts[0][0]), ny(pts[0][1]), 0.6);
      add(DIRS, nx(pts[pts.length - 1][0]), ny(pts[pts.length - 1][1]), 0.6);
    }
    for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]);
    return f;
  }

  function loadNet() {
    const w = window.RecognizeWeights;
    const bytes = Uint8Array.from(atob(w.data), c => c.charCodeAt(0));
    const ints = new Int8Array(bytes.buffer);
    let pos = 0;
    net = w.layers.map(([n, m, scale]) => {
      const weights = new Float32Array(n * m + m);
      for (let i = 0; i < weights.length; i++) weights[i] = ints[pos++] * scale;
      return { n, m, weights };
    });
  }

  // Probabilities for 0-9 and "no digit"
  function classify(strokes) {
    if (!net) loadNet();
    let v = features(strokes);
    net.forEach((layer, l) => {
      const out = new Float32Array(layer.m);
      for (let j = 0; j < layer.m; j++) {
        let sum = layer.weights[layer.n * layer.m + j];
        for (let i = 0; i < layer.n; i++) if (v[i]) sum += v[i] * layer.weights[j * layer.n + i];
        out[j] = l < net.length - 1 ? Math.max(0, sum) : sum;
      }
      v = out;
    });
    const top = Math.max(...v);
    const e = Array.from(v, x => Math.exp(x - top));
    const total = e.reduce((a, x) => a + x, 0);
    return e.map(x => x / total);
  }

  function pathLength(stroke) {
    let sum = 0;
    for (let i = 1; i < stroke.pts.length; i++) sum += Math.hypot(stroke.pts[i][0] - stroke.pts[i - 1][0], stroke.pts[i][1] - stroke.pts[i - 1][1]);
    return sum;
  }

  function distance(stroke, others) {
    let min = Infinity;
    for (const o of others) if (o !== stroke) for (const [x, y] of o.pts) for (const [u, v] of stroke.pts) min = Math.min(min, Math.hypot(x - u, y - v));
    return min;
  }

  // Strokes that lie above each other always belong to the same digit
  function buildParts(strokes) {
    const parts = strokes.map(s => ({ strokes: [s], b: boundsOf([s]) }));
    let merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < parts.length; i++) {
        for (let j = i + 1; j < parts.length; j++) {
          const p = parts[i].b, q = parts[j].b;
          const overlap = Math.min(p.maxX, q.maxX) - Math.max(p.minX, q.minX);
          const smaller = Math.max(Math.min(p.w, q.w), 1);
          if (overlap > 0.65 * smaller) {
            parts[i].strokes = parts[i].strokes.concat(parts[j].strokes);
            parts[i].b = boundsOf(parts[i].strokes);
            parts.splice(j, 1);
            merged = true;
            break outer;
          }
        }
      }
    }
    return parts.sort((a, b) => a.b.cx - b.b.cx);
  }

  /*
   * Options: signs = true reads a minus in front and a comma between digits.
   * Returns { text, sure, items: [{ ch, p, sure, options, strokes }] }.
   */
  function recognize(strokes, options = {}) {
    const empty = { text: '', sure: false, items: [] };
    let ink = strokes.filter(s => s.pts.length);
    if (!ink.length) return empty;

    // The height of the line comes from the tallest strokes
    const tall = Math.max(...ink.map(s => boundsOf([s]).h));
    const lineH = Math.max(tall, boundsOf(ink).h * 0.5, 1);

    const commas = [], minus = [];
    let ignored = false; // a mark that could have meant something
    const all = ink;
    ink = ink.filter(s => {
      const b = boundsOf([s]), size = Math.max(b.w, b.h);
      if (size >= lineH * 0.3 || pathLength(s) >= lineH * 0.5) return true;
      const others = all.filter(o => o !== s).map(o => boundsOf([o])).filter(o => Math.max(o.w, o.h) >= lineH * 0.3);
      if (!others.length) return false;
      const minY = Math.min(...others.map(o => o.minY)), maxY = Math.max(...others.map(o => o.maxY));
      const level = (b.cy - minY) / Math.max(maxY - minY, 1);
      const under = others.some(o => b.cx > o.minX - lineH * 0.02 && b.cx < o.maxX + lineH * 0.02);
      const free = distance(s, all) > lineH * 0.05; // does not touch any digit
      const first = others.every(o => b.cx < o.minX), last = others.every(o => b.cx > o.maxX);
      if (options.signs && level > 0.7 && !first && !last && (free || !under)) { commas.push({ b, strokes: [s] }); return false; }
      if (options.signs && first && free && level > 0.2 && level < 0.85 && b.w > b.h * 1.5 && size > lineH * 0.1) { minus.push({ b, strokes: [s] }); return false; }
      if (under || !free) return size > lineH * 0.15; // a short piece of a digit
      if (size > lineH * 0.1) ignored = true;
      return false;
    });
    if (!ink.length) return empty;

    let parts = buildParts(ink);
    if (options.signs && !minus.length) {
      const first = parts[0];
      if (first.strokes.length === 1 && parts.length > 1 && first.b.w > first.b.h * 2.2 && first.b.maxX < parts[1].b.minX + lineH * 0.12) {
        const rest = boundsOf(parts.slice(1).flatMap(p => p.strokes));
        const level = (first.b.cy - rest.minY) / Math.max(rest.h, 1);
        if (level > 0.2 && level < 0.85) minus.push(parts.shift());
      }
    }

    // Best way to combine neighbouring parts to digits
    const n = parts.length;
    const best = [{ score: 0, items: [] }];
    for (let end = 1; end <= n; end++) {
      best[end] = { score: -Infinity, items: [] };
      for (let start = Math.max(0, end - 3); start < end; start++) {
        const group = parts.slice(start, end);
        const own = group.flatMap(p => p.strokes);
        const b = boundsOf(own);
        let penalty = 0;
        for (let i = 1; i < group.length; i++) penalty += 3 * Math.max(0, group[i].b.minX - group[i - 1].b.maxX) / lineH;
        if (group.length > 1 && b.w > b.h * 1.6) penalty += 4;
        if (b.h < lineH * 0.4) penalty += 3;
        const probs = classify(own);
        const top = Math.max(...probs.slice(0, 10));
        const score = best[start].score + Math.log(top + 1e-9) - penalty;
        if (score > best[end].score) best[end] = { score, items: best[start].items.concat({ probs, strokes: own, b, small: b.h < lineH * 0.4 }) };
      }
    }

    const items = best[n].items.map(it => {
      const ranked = it.probs.slice(0, 10).map((p, d) => ({ ch: String(d), p })).sort((a, b) => b.p - a.p);
      const sure = ranked[0].p >= SURE && ranked[0].p - ranked[1].p >= SURE_GAP && !it.small;
      return { ch: ranked[0].ch, p: ranked[0].p, sure, options: ranked.slice(0, 4).map(r => r.ch), strokes: it.strokes, x: it.b.cx };
    });
    for (const c of commas) items.push({ ch: ',', p: 1, sure: true, options: [','], strokes: c.strokes, x: c.b.cx });
    items.sort((a, b) => a.x - b.x);
    // Only one comma, and never at the beginning or the end
    const clean = items.filter((it, i) => it.ch !== ',' || (i > 0 && i < items.length - 1 && !items.slice(0, i).some(o => o.ch === ',')));
    if (clean.length < items.length) ignored = true;
    if (minus.length) clean.unshift({ ch: '-', p: 1, sure: true, options: ['-'], strokes: minus[0].strokes, x: minus[0].b.cx });

    return { text: clean.map(i => i.ch).join(''), sure: !ignored && clean.length > 0 && clean.every(i => i.sure), items: clean };
  }

  window.Recognize = { recognize, classify, features, boundsOf, INPUTS, JUNK };
})();
