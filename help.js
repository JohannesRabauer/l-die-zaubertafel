/* Pictures that explain a task: dots, number line, columns, bars. Returns SVG text. */
(function () {
  const WHITE = '#fbf8ee', YELLOW = '#ffe07a', PINK = '#ffb3cf', BLUE = '#a9dcff';
  const fmt = n => String(n).replace('-', '−').replace('.', ',');
  const svg = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  const text = (x, y, s, size = 20, fill = WHITE, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;

  // Two rows of ten with a gap after five, like in the school book
  function field({ a, b, op }) {
    let body = '';
    const total = op === '+' ? a + b : a;
    const cells = total > 10 ? 20 : 10;
    for (let i = 0; i < cells; i++) {
      const col = i % 10, x = 16 + col * 26 + (col > 4 ? 10 : 0), y = 16 + Math.floor(i / 10) * 30;
      const gone = op === '-' && i >= a - b && i < a;
      const fill = i < (op === '+' ? a : a - b) ? WHITE : op === '+' && i < total ? YELLOW : 'none';
      body += `<circle cx="${x}" cy="${y}" r="10" fill="${fill}" stroke="${WHITE}" stroke-width="2" ${i < total ? '' : 'opacity=".35"'}/>`;
      if (gone) body += `<path d="M${x - 9} ${y + 9}L${x + 9} ${y - 9}" stroke="${PINK}" stroke-width="4" stroke-linecap="round"/>`;
    }
    const label = op === '+' ? `${a} weiße und ${b} gelbe Punkte` : `${a} Punkte, ${b} davon durchgestrichen`;
    return svg(278, cells > 10 ? 62 : 32, label, body);
  }

  // ask: which stop is the unknown one (default: the last); 'jump': the way between is unknown
  function line({ start, jumps, ask }) {
    if (ask === 'jump') jumps = [jumps.reduce((x, y) => x + y, 0)];
    const stops = [start];
    jumps.forEach(j => stops.push(stops[stops.length - 1] + j));
    const min = Math.min(...stops), max = Math.max(...stops), span = max - min || 1;
    // Short jumps get a minimum width, otherwise their labels would lie on top of each other
    const share = jumps.map(j => Math.abs(j) / span), stretched = jumps.length > 1 && share.some(s => s < 0.2);
    const wide = share.map(s => stretched ? Math.max(s, 0.24) : s), sum = wide.reduce((x, y) => x + y, 0);
    const at = stops.map((n, i) => wide.slice(0, i).reduce((x, y) => x + y, 0) / sum);
    const back = jumps[0] < 0, y = 74;
    const px = n => 34 + (n - min) / span * 292;
    const sx = i => 34 + (back ? 1 - at[i] : at[i]) * 292;
    let body = `<path d="M8 ${y}H352M344 ${y - 6}l8 6l-8 6" stroke="${WHITE}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const step = [1, 5, 10, 50, 100, 500, 1000].find(s => span / s <= 24) || span;
    if (!stretched) for (let n = Math.ceil((min - span * 0.08) / step) * step; n <= max + span * 0.05; n += step) {
      const big = n % (step * 10) === 0 || (step === 1 && n % 10 === 0);
      body += `<path d="M${px(n)} ${y - (big ? 8 : 4)}v${big ? 16 : 8}" stroke="${WHITE}" stroke-width="${big ? 3 : 1.6}" opacity=".7"/>`;
    }
    if (min < 0 && max > 0) body += text(px(0), y + 26, '0', 18, BLUE);
    stops.forEach((n, i) => {
      const last = ask === undefined ? i === stops.length - 1 : i === ask;
      body += `<circle cx="${sx(i)}" cy="${y}" r="5" fill="${last ? YELLOW : WHITE}"/>`;
      if (!(min < 0 && max > 0 && n === 0)) body += text(sx(i), y + 26, last ? '?' : fmt(n), 20, last ? YELLOW : WHITE);
    });
    jumps.forEach((j, i) => {
      const a = sx(i), b = sx(i + 1), up = Math.min(46, 22 + Math.abs(b - a) * 0.16);
      body += `<path d="M${a} ${y - 9}Q${(a + b) / 2} ${y - up * 1.7} ${b} ${y - 9}" fill="none" stroke="${YELLOW}" stroke-width="3" stroke-linecap="round"/>`;
      body += text((a + b) / 2, y - up * 0.9 - 9, ask === 'jump' ? '+ ?' : (j > 0 ? '+' : '−') + Math.abs(j), 18, YELLOW);
    });
    return svg(360, 106, `Zahlenstrahl von ${start} mit ${jumps.length === 1 ? 'einem Sprung' : jumps.length + ' Sprüngen'}`, body);
  }

  function dots({ rows, cols }) {
    let body = '';
    const gap = 20;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      body += `<circle cx="${12 + c * gap + (c > 4 ? 6 : 0)}" cy="${12 + r * gap + (r > 4 ? 6 : 0)}" r="7" fill="${r % 2 ? YELLOW : WHITE}"/>`;
    }
    return svg(24 + (cols - 1) * gap + (cols > 5 ? 6 : 0), 24 + (rows - 1) * gap + (rows > 5 ? 6 : 0), `${rows} Reihen mit je ${cols} Punkten`, body);
  }

  function columns({ a, b, op }) {
    const places = Math.max(...[a, b].map(n => (String(n).split('.')[1] || '').length));
    const rows = [a, b].map(n => (places ? n.toFixed(places) : String(n)).replace('.', ','));
    const len = Math.max(rows[0].length, rows[1].length), cw = 26, w = (len + 1) * cw + 16;
    let body = '';
    rows.forEach((s, r) => [...s.padStart(len, ' ')].forEach((c, i) => { body += text(cw * (i + 1) + 20, 28 + r * 32, c, 28); }));
    body += text(16, 60, op === '+' ? '+' : '−', 28, YELLOW);
    body += `<path d="M6 72H${w - 4}" stroke="${WHITE}" stroke-width="3" stroke-linecap="round"/>`;
    for (let i = 0; i < len; i++) if (rows[0].padStart(len, ' ')[i] !== ',') body += text(cw * (i + 1) + 20, 100, '?', 24, YELLOW);
    body += `<path d="M${w - 12} 122H${w - 50}M${w - 42} 116l-9 6l9 6" stroke="${BLUE}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    return svg(w, 132, `Die Zahlen ${fmt(a)} und ${fmt(b)} untereinander geschrieben`, body);
  }

  function bar(y, parts, filled, color) {
    let s = '';
    for (let i = 0; i < parts; i++) s += `<rect x="${4 + i * 250 / parts}" y="${y}" width="${250 / parts}" height="24" fill="${i < filled ? color : 'none'}" stroke="${WHITE}" stroke-width="2"/>`;
    return s;
  }

  function fraction({ a, b, op }) {
    return svg(330, 68, `Zwei Streifen: ${a[0]} von ${a[1]} Teilen und ${b[0]} von ${b[1]} Teilen`,
      bar(4, a[1], a[0], WHITE) + text(292, 24, `${a[0]}/${a[1]}`, 20) + bar(38, b[1], b[0], YELLOW) + text(292, 58, `${op} ${b[0]}/${b[1]}`, 20, YELLOW));
  }

  function percent({ p, whole, unit }) {
    const share = Math.round(p / (100 / unit));
    return svg(258, 62, `Ein Streifen mit ${unit} Teilen, ${share} davon sind gefärbt`,
      bar(4, unit, share, YELLOW) + text(4, 54, '0 %', 18, WHITE, 'start') + text(254, 54, `100 % = ${whole}`, 18, WHITE, 'end'));
  }

  const TYPES = { field, line, dots, columns, fraction, percent };
  window.Help = { picture: data => data && TYPES[data.type] ? TYPES[data.type](data) : '' };
})();
