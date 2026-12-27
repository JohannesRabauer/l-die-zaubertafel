/*
 * Trains the small network of recognize.js and writes recognize-weights.js.
 * Not needed to run the game. Usage: node tools/train-digits.js
 *
 * There is no image data set behind it: the samples are drawn from the stroke
 * shapes below (German school script and common variants) and then bent, slanted,
 * squeezed and shaken at random.
 */
const fs = require('fs'), path = require('path');
global.window = {};
require('../recognize.js');
const { features, INPUTS, JUNK } = window.Recognize;

let seed = 20240607;
const rnd = () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const range = (a, b) => a + rnd() * (b - a);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.28318 * rnd());
const pick = a => a[Math.floor(rnd() * a.length)];

// Points are joined to a smooth curve, a point with ! is a corner, | starts a new stroke
const SHAPES = {
  0: ['45,0 15,12 0,50 14,88 40,100 66,88 78,50 64,12 45,0', '30,2 60,4 76,48 62,92 36,100 10,86 2,50 12,14 34,0', '30,0 10,20 5,55 16,90 32,100 48,88 54,50 46,14 26,2', '58,8 34,0 8,24 0,60 18,94 44,100 72,78 80,42 66,14 44,6',
    '40,2 18,8 2,46 10,84 36,100 62,90 74,52 66,16 50,2 34,4 24,14'],
  1: ['0,38 45,0! 45,100', '0,26 28,0! 28,100', '10,0 10,100', '0,55 50,0! 48,100', '18,0 0,100', '0,34 34,0! 34,100! 34,100 | 8,100 62,100', '0,18 20,0! 22,100', '0,46 38,0! 26,100', '0,30 16,18 34,0! 34,100', '8,0 14,50 10,100'],
  2: ['4,22 22,2 48,2 62,24 50,52 0,100! 68,100', '0,24 16,4 42,0 60,18 54,44 28,74 2,98! 24,90 44,98 68,92', '6,18 30,0 56,14 52,44 24,80 6,94 4,80 20,78 42,96 70,96', '0,10 30,0 60,8 58,34 0,100! 64,98', '2,30 12,8 36,0 58,12 60,34 44,60 18,84 0,100! 36,98 70,100',
    '8,8 40,2 56,22 44,54 0,96! 60,94'],
  3: ['4,12 26,0 52,8 54,30 24,46! 56,56 62,80 36,100 0,88', '0,2 56,2! 24,40! 54,50 62,76 38,100 0,90', '2,16 24,0 50,12 44,36 22,48 16,44 30,44 56,58 56,84 28,100 0,86', '6,6 34,0 50,18 36,42 18,48! 48,54 60,74 44,96 14,100 0,92', '0,8 30,2 48,20 30,42 14,46! 40,48 50,72 32,96 2,98',
    '4,10 36,0 56,20 38,46 58,66 44,96 0,94'],
  4: ['36,0 0,62! 72,62 | 52,32 50,100', '50,100 50,0! 0,66! 76,66', '6,0 2,52! 66,50 | 58,0 56,100', '30,0 0,58! 60,56 | 42,30 34,100', '46,0 4,70! 78,68 | 54,46 54,100', '4,4 0,46 20,54 58,46 | 60,0 58,100', '40,0 0,60! 70,60! 70,60 | 40,2 44,100', '10,0 0,48 56,48 | 50,14 40,100', '56,0 0,60! 70,58 | 58,0 54,100'],
  5: ['12,0 6,42! 34,34 60,50 60,78 34,100 0,90 | 12,0 60,0', '60,2 12,0! 6,44! 36,36 60,54 56,86 28,100 0,88', '8,4 4,46! 40,38 60,60 48,92 0,98 | 10,8 62,2', '56,0 20,4 10,24 18,42 46,52 56,74 38,98 0,92', '14,8 10,46 34,42 56,60 50,90 22,100 0,90 | 20,0 70,2', '58,4 6,4! 4,40! 42,44 54,68 40,94 2,96', '8,0 8,46! 48,46 58,70 42,98 0,96 | 8,0 54,4'],
  6: ['50,0 18,30 0,66 10,94 36,100 58,82 50,58 26,54 4,70', '40,0 8,40 0,74 14,98 40,98 54,78 40,56 14,60 2,74', '60,6 34,2 8,34 0,68 14,96 42,100 62,80 50,56 22,52 4,66', '14,0 2,50 2,80 20,100 46,92 50,70 30,56 4,70', '52,0 20,20 2,60 12,92 40,100 66,80 62,50 36,40 6,58', '30,0 6,54 0,84 14,100 34,92 36,74 18,68 2,82'],
  7: ['0,2 60,0! 18,100', '0,4 60,0! 18,100 | 10,52 56,48', '0,18 2,4! 58,2! 38,44 26,100', '0,0 58,0! 34,40 28,100 | 14,50 60,50', '0,8 24,2 56,6! 20,100', '0,0 44,2! 40,100', '2,6 50,0! 30,100 | 16,46 58,42', '0,16 4,2! 60,4! 22,100 | 12,50 58,54', '0,0 64,4! 8,100'],
  8: ['50,12 26,0 6,18 18,40 46,56 56,80 32,100 6,86 8,64 34,46 52,22 44,6', '28,46 8,28 22,2 44,4 50,26 28,46 4,70 14,96 42,98 54,74 30,48', '30,0 8,14 14,38 32,44 50,30 44,6 28,0 | 30,44 4,62 6,90 32,100 58,86 54,60 32,44', '28,0 10,22 40,58 48,82 26,100 4,82 14,58 42,26 28,0', '56,8 30,2 10,20 24,40 50,58 48,90 20,100 2,80 16,56 50,34 60,6', '24,48 46,34 44,8 22,0 4,16 10,38 40,58 50,82 28,100 2,86 6,62 26,46'],
  9: ['54,18 30,0 4,18 6,44 30,54 52,38 56,12! 50,100', '52,14 28,0 4,20 10,48 36,52 54,30 54,12 56,60 42,94 10,98', '30,0 4,14 6,42 32,48 50,28 44,4 28,0 | 52,4 46,100', '50,20 24,2 0,24 12,50 38,46 52,20! 26,100', '46,10 20,2 2,26 18,48 44,30 48,8! 50,70 30,100 4,88', '40,4 14,8 2,34 18,56 44,46 52,16 40,2! 48,40 44,100', '56,8 24,0 2,26 14,50 44,40 56,8! 40,58 6,100'],
};

function curve(spec) {
  const raw = spec.trim().split(/\s+/).map(t => ({ corner: t.endsWith('!'), p: t.replace('!', '').split(',').map(Number) }));
  const out = [];
  const j = 3.6;
  const pts = raw.map(r => ({ corner: r.corner, p: [r.p[0] + gauss() * j, r.p[1] + gauss() * j] }));
  for (let i = 0; i < pts.length - 1; i++) {
    const b = pts[i].p, c = pts[i + 1].p;
    const a = i > 0 && !pts[i].corner ? pts[i - 1].p : b;
    const d = i + 2 < pts.length && !pts[i + 1].corner ? pts[i + 2].p : c;
    for (let k = 0; k < 10; k++) {
      const t = k / 10, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].p);
  return out;
}

function distort(strokes, amount = 1) {
  const sx = Math.exp(gauss() * 0.24 * amount), slant = gauss() * 0.24 * amount, rot = gauss() * 0.11 * amount;
  const waves = [0, 1, 2].map(() => [gauss() * 2.8 * amount, range(0.015, 0.06), range(0, 6.28), gauss() * 2.8 * amount, range(0.015, 0.06), range(0, 6.28)]);
  const shake = Math.abs(gauss()) * 0.9 * amount;
  return strokes.map(s => {
    let pts = s;
    if (rnd() < 0.35) { // the pen touches down late or lifts early
      const cut = Math.floor(pts.length * range(0, 0.09));
      pts = rnd() < 0.5 ? pts.slice(cut) : pts.slice(0, pts.length - cut);
    }
    const dx = gauss() * 2.2 * amount, dy = gauss() * 2.2 * amount;
    return pts.map(([x, y]) => {
      let u = x + dx + gauss() * shake, v = y + dy + gauss() * shake;
      for (const [a, f, p, c, g, q] of waves) { u += a * Math.sin(f * y + p); v += c * Math.sin(g * x + q); }
      u = u * sx - slant * (v - 50);
      return [u * Math.cos(rot) - v * Math.sin(rot), u * Math.sin(rot) + v * Math.cos(rot)];
    });
  });
}

// Children lift the pen in the middle of a digit, and the sponge leaves gaps
const interrupt = strokes => strokes.flatMap(s => {
  if (rnd() > 0.2) return [s];
  const at = Math.floor(s.length * range(0.2, 0.8)), gap = Math.floor(s.length * range(0, 0.08));
  return [s.slice(0, at + 1), s.slice(at + gap)];
});
const digit = d => interrupt(distort(pick(SHAPES[d]).split('|').map(curve)));

function junk() {
  const kind = rnd();
  if (kind < 0.55) { // two digits that were taken for one
    const a = digit(Math.floor(rnd() * 10)), b = digit(Math.floor(rnd() * 10));
    const right = Math.max(...a.flat().map(p => p[0])), left = Math.min(...b.flat().map(p => p[0]));
    const shift = right - left + range(-6, 30), dy = gauss() * 8;
    const moved = b.map(s => s.map(([x, y]) => [x + shift, y + dy]));
    return a.concat(rnd() < 0.8 ? moved : [pick(moved)]);
  }
  if (kind < 0.75) { // only a piece of a digit with two strokes
    const s = distort(pick([SHAPES[4][0], SHAPES[4][2], SHAPES[4][4], SHAPES[4][5]]).split('|').slice(0, 1).map(curve));
    return s;
  }
  if (kind < 0.85) return distort([curve('0,0 60,0')], 0.7); // a dash
  const n = Math.floor(range(3, 12)); // scribble
  return [curve(Array.from({ length: n }, () => `${Math.round(range(0, 100))},${Math.round(range(0, 100))}`).join(' '))];
}

function sample() {
  const c = rnd() < 0.16 ? JUNK : Math.floor(rnd() * 10);
  return { c, x: features((c === JUNK ? junk() : digit(c)).map(pts => ({ pts }))) };
}

// --- Training: one hidden layer, Adam, fresh samples all the time
const HIDDEN = 56, OUT = 11, BATCH = 64, STEPS = Number(process.argv[2]) || 14000;
const layer = (n, m) => ({ n, m, w: Float64Array.from({ length: n * m + m }, (_, i) => i < n * m ? gauss() * Math.sqrt(2 / n) : 0), g: new Float64Array(n * m + m), m1: new Float64Array(n * m + m), m2: new Float64Array(n * m + m) });
const L1 = layer(INPUTS, HIDDEN), L2 = layer(HIDDEN, OUT);

function forward(x) {
  const h = new Float64Array(HIDDEN), o = new Float64Array(OUT);
  for (let j = 0; j < HIDDEN; j++) {
    let s = L1.w[INPUTS * HIDDEN + j];
    for (let i = 0; i < INPUTS; i++) s += x[i] * L1.w[j * INPUTS + i];
    h[j] = s > 0 ? s : 0;
  }
  for (let j = 0; j < OUT; j++) {
    let s = L2.w[HIDDEN * OUT + j];
    for (let i = 0; i < HIDDEN; i++) s += h[i] * L2.w[j * HIDDEN + i];
    o[j] = s;
  }
  const top = Math.max(...o);
  let total = 0;
  for (let j = 0; j < OUT; j++) total += (o[j] = Math.exp(o[j] - top));
  for (let j = 0; j < OUT; j++) o[j] /= total;
  return { h, o };
}

let hits = 0, seen = 0;
for (let step = 1; step <= STEPS; step++) {
  L1.g.fill(0); L2.g.fill(0);
  for (let b = 0; b < BATCH; b++) {
    const { c, x } = sample();
    const { h, o } = forward(x);
    seen++;
    if (o.indexOf(Math.max(...o)) === c) hits++;
    const back = new Float64Array(HIDDEN);
    for (let j = 0; j < OUT; j++) {
      const err = (o[j] - (j === c ? 0.98 : 0.002)) / BATCH;
      for (let i = 0; i < HIDDEN; i++) { back[i] += err * L2.w[j * HIDDEN + i]; L2.g[j * HIDDEN + i] += err * h[i]; }
      L2.g[HIDDEN * OUT + j] += err;
    }
    for (let j = 0; j < HIDDEN; j++) if (h[j] > 0) {
      for (let i = 0; i < INPUTS; i++) L1.g[j * INPUTS + i] += back[j] * x[i];
      L1.g[INPUTS * HIDDEN + j] += back[j];
    }
  }
  const lr = 0.003 * (1 - step / STEPS) + 0.00005, c1 = 1 - Math.pow(0.9, step), c2 = 1 - Math.pow(0.999, step);
  for (const L of [L1, L2]) for (let i = 0; i < L.w.length; i++) {
    L.m1[i] = 0.9 * L.m1[i] + 0.1 * L.g[i];
    L.m2[i] = 0.999 * L.m2[i] + 0.001 * L.g[i] * L.g[i];
    L.w[i] -= lr * (L.m1[i] / c1 / (Math.sqrt(L.m2[i] / c2) + 1e-8) + 0.0002 * L.w[i]);
  }
  if (step % 1000 === 0) { console.log(step, 'accuracy on fresh samples', (hits / seen * 100).toFixed(2) + '%'); hits = seen = 0; }
}

const bytes = [], layers = [];
for (const L of [L1, L2]) {
  const scale = L.w.reduce((a, v) => Math.max(a, Math.abs(v)), 0) / 127;
  layers.push([L.n, L.m, Number(scale.toPrecision(6))]);
  for (const v of L.w) bytes.push(Math.round(v / scale) & 255);
}
fs.writeFileSync(path.join(__dirname, '..', 'recognize-weights.js'),
  `// Created by tools/train-digits.js, do not edit by hand.\nwindow.RecognizeWeights = { layers: ${JSON.stringify(layers)}, data: '${Buffer.from(bytes).toString('base64')}' };\n`);
