/*
 * Builds the chalk lettering kreide.woff from the hand-drawn strokes below.
 * Not needed to run the game. Usage: node tools/build-font.js
 *
 * Coordinates: capital letters go from y = 0 to the base line at y = 100.
 * Points are joined to a smooth curve, ! is a corner, | starts a new stroke.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const G = {
  A: '0,100 34,0! 68,100 | 13,64 56,64',
  B: '4,0 4,100 | 4,0 30,0 50,12 46,38 28,46 4,47 | 28,46 52,56 56,78 40,98 4,100',
  C: '60,14 40,0 14,12 0,48 12,88 38,100 62,88',
  D: '4,0 4,100 | 4,0 34,4 60,28 60,68 36,96 4,100',
  E: '52,0 4,0! 4,100! 54,100 | 4,48 42,48',
  F: '52,0 4,0! 4,100 | 4,48 42,48',
  G: '62,14 40,0 14,12 0,48 12,88 38,100 62,86! 62,54! 38,54',
  H: '4,0 4,100 | 60,0 60,100 | 4,50 60,50',
  I: '4,0 4,100',
  J: '36,0 36,74 24,98 4,96 0,82',
  K: '4,0 4,100 | 54,0 6,54! 58,100',
  L: '4,0 4,100! 50,100',
  M: '0,100 8,0! 38,66! 68,0! 76,100',
  N: '4,100 4,0! 58,100! 58,0',
  O: '36,0 10,14 0,50 10,86 36,100 62,86 72,50 62,14 36,0',
  P: '4,0 4,100 | 4,0 34,0 52,14 52,36 34,52 4,53',
  Q: '36,0 10,14 0,50 10,86 36,100 62,86 72,50 62,14 36,0 | 44,74 72,106',
  R: '4,0 4,100 | 4,0 34,0 52,14 52,36 34,52 4,53 | 26,53 56,100',
  S: '52,12 30,0 6,12 8,34 28,47 50,62 52,86 28,100 0,88',
  T: '0,0 64,0 | 32,0 32,100',
  U: '4,0 4,66 16,94 34,100 52,92 62,66 62,0',
  V: '0,0 32,100! 64,0',
  W: '0,0 20,100! 44,24! 68,100! 88,0',
  X: '2,0 60,100 | 58,0 0,100',
  Y: '0,0 30,48! 60,0 | 30,48 30,100',
  Z: '4,0 58,0! 2,100! 60,100',
  'Ä': '0,100 34,0! 68,100 | 13,64 56,64 | 18,-21 19,-18 | 50,-21 51,-18',
  'Ö': '36,0 10,14 0,50 10,86 36,100 62,86 72,50 62,14 36,0 | 20,-21 21,-18 | 52,-21 53,-18',
  'Ü': '4,0 4,66 16,94 34,100 52,92 62,66 62,0 | 18,-21 19,-18 | 48,-21 49,-18',
  a: '44,46 22,37 4,50 2,78 16,99 34,94 45,72 | 46,38 46,100',
  b: '4,0 4,100 | 4,62 22,40 42,46 48,70 38,96 18,99 4,84',
  c: '42,47 24,37 6,48 0,70 10,94 28,100 44,90',
  d: '44,0 44,100 | 44,56 26,38 6,48 0,70 8,94 26,99 44,80',
  e: '2,68 44,66! 38,44 20,37 4,50 0,72 10,94 28,100 44,90',
  f: '40,6 28,0 16,10 14,30 14,100 | 0,40 34,40',
  g: '44,46 22,37 4,50 2,76 16,96 34,92 45,70 | 46,38 46,112 34,130 14,130 2,120',
  h: '4,0 4,100 | 4,62 20,40 36,40 44,56 44,100',
  i: '4,38 4,100 | 4,16 5,19',
  j: '16,38 16,112 8,128 -6,128 | 16,16 17,19',
  k: '4,0 4,100 | 40,38 5,72! 42,100',
  l: '4,0 4,84 12,99 22,97',
  m: '4,38 4,100 | 4,60 18,40 32,42 37,58 37,100 | 37,60 50,40 64,42 70,58 70,100',
  n: '4,38 4,100 | 4,62 20,40 36,40 44,56 44,100',
  o: '24,37 6,47 0,68 6,91 24,100 42,91 48,68 42,47 24,37',
  p: '4,38 4,132 | 4,62 22,40 42,46 48,70 38,96 18,99 4,84',
  q: '44,46 22,37 4,50 2,78 16,99 34,94 45,72 | 46,38 46,132',
  r: '4,38 4,100 | 4,64 16,42 34,40',
  s: '38,46 22,37 5,45 8,60 26,68 40,80 34,96 16,100 0,91',
  t: '14,12 14,84 22,99 38,96 | 0,40 34,40',
  u: '4,38 4,78 14,98 30,97 44,76 | 44,38 44,100',
  v: '0,38 22,100! 44,38',
  w: '0,38 15,100! 32,52! 49,100! 64,38',
  x: '0,38 42,100 | 42,38 0,100',
  y: '0,38 22,98 | 46,38 20,114 8,130 -6,128',
  z: '2,39 40,39! 0,100! 42,100',
  'ä': '44,46 22,37 4,50 2,78 16,99 34,94 45,72 | 46,38 46,100 | 12,13 13,16 | 38,13 39,16',
  'ö': '24,37 6,47 0,68 6,91 24,100 42,91 48,68 42,47 24,37 | 10,13 11,16 | 37,13 38,16',
  'ü': '4,38 4,78 14,98 30,97 44,76 | 44,38 44,100 | 12,13 13,16 | 36,13 37,16',
  'ß': '4,100 4,26 14,4 32,2 42,16 36,34 24,46 40,58 48,78 36,98 18,98',
  0: '30,0 8,14 0,50 8,86 30,100 52,86 60,50 52,14 30,0',
  1: '0,36 30,0! 30,100',
  2: '4,22 20,2 44,4 54,24 44,48 2,100! 58,100',
  3: '4,10 26,0 48,10 48,32 24,46! 50,56 56,78 38,99 14,99 0,88',
  4: '34,0 0,66! 62,66 | 46,40 46,100',
  5: '52,0 10,0! 6,44! 30,38 52,50 56,74 40,97 16,100 0,90',
  6: '46,0 18,22 2,58 6,90 28,100 50,90 54,70 40,54 20,56 4,72',
  7: '0,0 56,0! 20,100 | 14,50 50,50',
  8: '28,47 8,34 8,10 28,0 48,10 48,34 28,47 4,62 2,88 28,100 54,88 52,62 28,47',
  9: '52,26 40,48 18,50 2,32 8,8 30,0 48,8 52,26! 52,60 38,92 14,100',
  '.': '4,98 5,101', ',': '8,96 2,116', ':': '4,52 5,55 | 4,98 5,101', ';': '6,52 7,55 | 8,96 2,116',
  '!': '4,0 4,68 | 4,97 5,100', '?': '2,16 16,0 38,4 44,22 32,42 22,54 22,70 | 22,97 23,100',
  '-': '0,62 28,62', '–': '0,60 48,60', '−': '0,56 48,56', '+': '0,56 48,56 | 24,32 24,80',
  '·': '6,55 8,59', '×': '2,36 40,76 | 40,36 2,76', '=': '0,44 48,44 | 0,68 48,68', '/': '40,-4 0,108',
  '(': '20,-6 2,30 2,74 20,110', ')': '0,-6 18,30 18,74 0,110',
  '%': '14,2 2,14 4,34 16,40 28,28 26,8 14,2 | 58,0 8,100 | 54,60 42,70 44,92 56,99 68,88 66,68 54,60',
  '€': '58,12 38,2 16,14 8,50 16,86 38,99 58,90 | 0,40 42,40 | 0,60 40,60',
  '„': '8,96 2,114 | 24,96 18,114', '“': '2,18 8,0 | 18,18 24,0', "'": '4,0 2,16',
  '<': '44,34 2,56! 44,78', '>': '2,34 44,56! 2,78', '…': '4,98 5,101 | 28,98 29,101 | 52,98 53,101',
  '→': '0,56 60,56 | 40,36 62,56! 40,76', '←': '62,56 2,56 | 22,36 0,56! 22,76', '✓': '0,60 18,92! 56,10',
};

let seed = 5;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const SCALE = 7, RADIUS = 43, STEP = 30, SIDE = 72;

function polyline(spec) {
  const pts = spec.trim().split(/\s+/).map(t => ({ corner: t.endsWith('!'), p: t.replace('!', '').split(',').map(v => v * SCALE) }));
  const out = [], corners = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const b = pts[i].p, c = pts[i + 1].p;
    const a = i > 0 && !pts[i].corner ? pts[i - 1].p : b;
    const d = i + 2 < pts.length && !pts[i + 1].corner ? pts[i + 2].p : c;
    if (pts[i].corner) corners.push(b);
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].p);
  return { pts: out, corners };
}

const rough = () => RADIUS * (0.9 + rnd() * 0.2);

// Outline around a stroke; all outlines turn the same way, so overlaps stay filled
function outline(pts) {
  const left = [], right = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r1 = rough(), r2 = rough();
    left.push([pts[i][0] + nx * r1, pts[i][1] + ny * r1]);
    right.push([pts[i][0] - nx * r2, pts[i][1] - ny * r2]);
  }
  const cap = (p, q) => { // half circle at p, away from q
    const a0 = Math.atan2(p[1] - q[1], p[0] - q[0]);
    return [60, 25, -25, -60].map(g => { const a = a0 + g * Math.PI / 180, r = rough(); return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]; });
  };
  return left.concat(cap(pts[n - 1], pts[n - 2]), right.reverse(), cap(pts[0], pts[1]));
}
const dot = p => Array.from({ length: 9 }, (_, i) => { const a = -i / 9 * 2 * Math.PI, r = rough(); return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]; });

function buildGlyph(spec) {
  const contours = [];
  for (const s of spec.split('|')) {
    const { pts, corners } = polyline(s);
    contours.push(outline(pts), ...corners.map(dot));
  }
  const all = contours.flat();
  const minX = Math.min(...all.map(p => p[0]));
  const width = Math.max(...all.map(p => p[0])) - minX;
  return {
    advance: Math.round(width + SIDE),
    contours: contours.map(c => c.map(([x, y]) => [Math.round(x - minX + SIDE / 2), Math.round(700 - y)])),
  };
}

// --- TrueType tables
class Buf {
  constructor() { this.b = []; }
  u8(...v) { for (const x of v) this.b.push(x & 255); return this; }
  u16(...v) { for (const x of v) this.b.push((x >> 8) & 255, x & 255); return this; }
  u32(...v) { for (const x of v) this.u16(Math.floor(x / 65536), x & 65535); return this; }
  tag(s) { return this.u8(...Buffer.from(s, 'latin1')); }
  get buffer() { return Buffer.from(this.b); }
}

const chars = Object.keys(G).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const box = [[60, 0], [60, 700], [440, 700], [440, 0]];
const glyphs = [{ advance: 500, contours: [box] }, { advance: 300, contours: [] }, ...chars.map(c => buildGlyph(G[c]))];
const codes = [[32, 1], [160, 1], ...chars.map((c, i) => [c.codePointAt(0), i + 2])].sort((a, b) => a[0] - b[0]);

const glyf = new Buf(), loca = new Buf();
let bounds = [0, 0, 0, 0], maxPoints = 0, maxContours = 0;
for (const g of glyphs) {
  loca.u32(glyf.b.length);
  if (!g.contours.length) { g.box = [0, 0, 0, 0]; continue; }
  const pts = g.contours.flat();
  g.box = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
  bounds = [Math.min(bounds[0], g.box[0]), Math.min(bounds[1], g.box[1]), Math.max(bounds[2], g.box[2]), Math.max(bounds[3], g.box[3])];
  maxPoints = Math.max(maxPoints, pts.length); maxContours = Math.max(maxContours, g.contours.length);
  glyf.u16(g.contours.length, ...g.box);
  let end = -1;
  for (const c of g.contours) glyf.u16(end += c.length);
  glyf.u16(0);
  const flags = [], xs = new Buf(), ys = new Buf();
  let px = 0, py = 0;
  pts.forEach(([x, y], i) => {
    let f = i === 0 ? 0x41 : 1; // overlapping outlines
    const put = (d, buf, short, same) => {
      if (d === 0) f |= same;
      else if (Math.abs(d) < 256) { f |= short; if (d > 0) f |= same; buf.u8(Math.abs(d)); }
      else buf.u16(d);
    };
    put(x - px, xs, 2, 16); put(y - py, ys, 4, 32);
    flags.push(f); px = x; py = y;
  });
  glyf.u8(...flags, ...xs.b, ...ys.b);
  while (glyf.b.length % 4) glyf.u8(0);
}
loca.u32(glyf.b.length);

const segs = []; // one segment per character, plus the closing one
for (const [code, id] of codes) segs.push([code, code, (id - code) & 65535]);
segs.push([65535, 65535, 1]);
const pow = Math.pow(2, Math.floor(Math.log2(segs.length)));
const sub = new Buf().u16(4, 16 + segs.length * 8, 0, segs.length * 2, pow * 2, Math.log2(pow), segs.length * 2 - pow * 2)
  .u16(...segs.map(s => s[1])).u16(0).u16(...segs.map(s => s[0])).u16(...segs.map(s => s[2])).u16(...segs.map(() => 0));
const cmap = new Buf().u16(0, 1, 3, 1).u32(12).u8(...sub.b);

const names = [[1, 'Kreide'], [2, 'Regular'], [3, 'Kreide Zaubertafel'], [4, 'Kreide'], [5, 'Version 1.0'], [6, 'Kreide-Regular']];
const name = new Buf().u16(0, names.length, 6 + names.length * 12), strings = new Buf();
for (const [id, text] of names) { name.u16(3, 1, 0x407, id, text.length * 2, strings.b.length); strings.u16(...[...text].map(c => c.charCodeAt(0))); }
name.u8(...strings.b);

const ASC = 960, DESC = -300, advances = glyphs.map(g => g.advance);
const tables = {
  'OS/2': new Buf().u16(4, 480, 500, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0).u8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0).u32(3, 0, 0, 0).tag('NONE')
    .u16(0x40, 32, 0x2713, ASC, DESC, 0, ASC, -DESC).u32(1, 0).u16(434, 700, 0, 32, 1),
  cmap, glyf,
  head: new Buf().u32(0x10000, 0x10000, 0, 0x5F0F3CF5).u16(3, 1000).u32(0, 0, 0, 0).u16(...bounds, 0, 8, 2, 1, 0),
  hhea: new Buf().u32(0x10000).u16(ASC, DESC, 0, Math.max(...advances), 0, 0, bounds[2], 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length),
  hmtx: new Buf().u16(...glyphs.flatMap(g => [g.advance, g.box[0]])),
  loca,
  maxp: new Buf().u32(0x10000).u16(glyphs.length, maxPoints, maxContours, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
  name,
  post: new Buf().u32(0x30000, 0).u16(-100, 50).u32(0, 0, 0, 0, 0),
};

const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
const checksum = b => { let s = 0; b = pad(b); for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0; return s; };
const list = Object.entries(tables).map(([tag, t]) => ({ tag, data: t.buffer }));
const n = list.length, p2 = Math.pow(2, Math.floor(Math.log2(n)));
let sfntSize = 12 + n * 16;
const header = new Buf().u32(0x10000).u16(n, p2 * 16, Math.log2(p2), n * 16 - p2 * 16);
for (const t of list) { t.sum = checksum(t.data); header.tag(t.tag).u32(t.sum, sfntSize, t.data.length); sfntSize += pad(t.data).length; }
const total = checksum(Buffer.concat([header.buffer, ...list.map(t => pad(t.data))]));
list.find(t => t.tag === 'head').data.writeUInt32BE((0xB1B0AFBA - total) >>> 0, 8);

let offset = 44 + n * 20;
const dir = new Buf(), blocks = [];
for (const t of list) {
  const z = zlib.deflateSync(t.data, { level: 9 }), data = z.length < t.data.length ? z : t.data;
  dir.tag(t.tag).u32(offset, data.length, t.data.length, t.sum);
  blocks.push(pad(data)); offset += pad(data).length;
}
const woff = Buffer.concat([new Buf().tag('wOFF').u32(0x10000, offset).u16(n, 0).u32(sfntSize).u16(1, 0).u32(0, 0, 0, 0, 0).buffer, dir.buffer, ...blocks]);
fs.writeFileSync(path.join(__dirname, '..', 'kreide.woff'), woff);
console.log('kreide.woff', woff.length, 'bytes,', glyphs.length, 'glyphs');
