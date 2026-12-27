/*
 * Tasks for each grade, following what German schools teach.
 *
 * generateTask(grade, { level, operations, maxNumber }) returns
 *   question  text, □ is a place for an answer, [3/4] is a fraction
 *   answers   one number for every □ (fraction: numerator, denominator; division: result, rest)
 *   kind      'zahl', 'bruch' or 'rest'
 *   unit      printed behind the answer, e.g. €
 *   signs     the answer may need a minus or a comma
 *   notes     the task needs room for working on the board
 *   hint      first help
 *   steps     the way to the solution, line by line
 *   help      data for the picture in help.js
 * level 0 to 2: easy, normal, hard within the grade.
 */
(function () {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
  const round2 = n => Math.round(n * 100) / 100;
  const fmt = n => String(n).replace('-', '−').replace('.', ',');
  const task = t => ({ kind: 'zahl', unit: '', signs: false, notes: false, steps: [], help: null, ...t });

  // --- Ways to the solution
  function plusSteps(a, b) {
    const s = a + b;
    if (b < 10) {
      const toTen = (10 - a % 10) % 10;
      if (toTen && b > toTen) return [`${a} + ${toTen} = ${a + toTen}`, `${a + toTen} + ${b - toTen} = ${s}`];
      return [`${a} + ${b} = ${s}`];
    }
    return byPlace(b).map((p, i, all) => {
      const from = a + all.slice(0, i).reduce((x, y) => x + y, 0);
      return `${from} + ${p} = ${from + p}`;
    });
  }

  function minusSteps(a, b) {
    if (b < 10) {
      const ones = a % 10;
      if (ones && b > ones) return [`${a} − ${ones} = ${a - ones}`, `${a - ones} − ${b - ones} = ${a - b}`];
      return [`${a} − ${b} = ${a - b}`];
    }
    return byPlace(b).map((p, i, all) => {
      const from = a - all.slice(0, i).reduce((x, y) => x + y, 0);
      return `${from} − ${p} = ${from - p}`;
    });
  }

  // 345 -> [300, 40, 5]
  function byPlace(n) {
    const s = String(n);
    return [...s].map((d, i) => Number(d) * Math.pow(10, s.length - 1 - i)).filter(Boolean);
  }

  function timesSteps(a, b) {
    if (a > 10 || b > 10) {
      const [big, small] = a >= b ? [a, b] : [b, a];
      const parts = byPlace(small).length > 1 ? byPlace(small).map(p => [big, p]) : byPlace(big).map(p => [p, small]);
      const lines = parts.map(([x, y]) => `${x} · ${y} = ${x * y}`);
      if (parts.length > 1) lines.push(`${parts.map(([x, y]) => x * y).join(' + ')} = ${a * b}`);
      return lines;
    }
    if (a > 5 && a < 10) return [`5 · ${b} = ${5 * b}`, `${a - 5} · ${b} = ${(a - 5) * b}`, `${5 * b} + ${(a - 5) * b} = ${a * b}`];
    return [`${a} · ${b} = ${a * b}`];
  }

  function divideSteps(a, b) {
    const q = Math.floor(a / b), r = a % b;
    const parts = byPlace(q);
    const lines = parts.map(p => `${p} · ${b} = ${p * b}`);
    if (parts.length > 1) lines.push(`${parts.join(' + ')} = ${q}`);
    if (r) lines.push(`Rest: ${a} − ${q * b} = ${r}`);
    return lines;
  }

  // --- Building blocks
  const line = (start, ...jumps) => ({ type: 'line', start, jumps });
  const dots = (rows, cols) => ({ type: 'dots', rows, cols });

  const plus = (a, b, extra) => task({ question: `${a} + ${b} = □`, answers: [a + b], steps: plusSteps(a, b), ...extra });
  const minus = (a, b, extra) => task({ question: `${a} − ${b} = □`, answers: [a - b], steps: minusSteps(a, b), ...extra });
  const times = (a, b, extra) => task({
    question: `${a} · ${b} = □`, answers: [a * b], steps: timesSteps(a, b), help: a <= 10 && b <= 10 ? dots(a, b) : null,
    hint: a <= 10 && b <= 10 ? `Zeichne ${a} Reihen mit je ${b} Punkten.` : 'Zerlege eine Zahl und rechne in Schritten.', ...extra,
  });
  const divide = (a, b, extra) => task({
    question: `${a} : ${b} = □`, answers: [a / b], steps: divideSteps(a, b), help: b <= 10 && a / b <= 10 ? dots(a / b, b) : null,
    hint: `Wie oft passt die ${b} in die ${a}?`, ...extra,
  });
  const divideRest = (a, b, extra) => task({
    kind: 'rest', question: `${a} : ${b} = □ Rest □`, answers: [Math.floor(a / b), a % b], steps: divideSteps(a, b),
    hint: `Suche die größte Zahl in der ${b}er-Reihe, die in die ${a} passt.`, ...extra,
  });
  const written = (a, op, b) => {
    const base = op === '+' ? plus(a, b) : minus(a, b);
    return {
      ...base, steps: [], notes: true, help: { type: 'columns', a, b, op },
      hint: op === '+' ? 'Schreibe die Zahlen untereinander. Fange rechts bei den Einern an.' : 'Schreibe die Zahlen untereinander. Fange rechts an und denke an den Übertrag.',
    };
  };

  // --- Klasse 1: Zahlenraum bis 20
  function grade1(level) {
    const max = level === 0 ? 10 : 20;
    const type = pick(['+', '+', '-', '-', 'gap', 'next']);
    if (type === 'next') {
      const up = Math.random() < 0.5, n = up ? rand(1, max - 1) : rand(2, max);
      return task({
        question: `Welche Zahl kommt ${up ? 'nach' : 'vor'} der ${n}? □`, answers: [up ? n + 1 : n - 1],
        hint: up ? 'Zähle eins weiter.' : 'Zähle eins zurück.', steps: [up ? `${n} + 1 = ${n + 1}` : `${n} − 1 = ${n - 1}`], help: line(n, up ? 1 : -1),
      });
    }
    let a, b;
    if (level === 0) { const s = rand(3, 10); a = rand(1, s - 1); b = s - a; }
    else if (level === 1) { const s = rand(12, 20); b = rand(1, s % 10 || 9); a = s - b; }
    else { a = rand(3, 9); b = rand(11 - a, 9); }
    const s = a + b;
    if (type === 'gap') {
      return task({ question: `${a} + □ = ${s}`, answers: [b], hint: `Zähle von ${a} weiter bis ${s}.`, steps: [`${s} − ${a} = ${b}`], help: { ...line(a, b), ask: 'jump' } });
    }
    if (type === '+') return plus(a, b, { hint: level === 2 ? `Rechne erst bis zur 10, dann weiter.` : `Zähle von ${a} weiter.`, help: { type: 'field', a, b, op: '+' } });
    return minus(s, b, { hint: level === 2 ? `Rechne erst zurück bis zur 10.` : `Nimm von ${s} Punkten ${b} weg.`, help: { type: 'field', a: s, b, op: '-' } });
  }

  // Jumps on the number line, stopping at the next ten; tens and ones separately
  function tenJumps(a, b) {
    const sign = b < 0 ? -1 : 1, n = Math.abs(b);
    if (n >= 10) return [sign * (n - n % 10), ...(n % 10 ? tenJumps(a + sign * (n - n % 10), sign * (n % 10)) : [])];
    const toTen = sign > 0 ? (10 - a % 10) % 10 : a % 10;
    return toTen && n > toTen ? [sign * toTen, sign * (n - toTen)] : [b];
  }

  // --- Klasse 2: Zahlenraum bis 100
  function grade2(level) {
    const type = pick(['+', '+', '-', '-', 'gap', 'row', 'double', '*']);
    if (type === '*') return times(rand(2, 10), pick(level === 0 ? [2, 5, 10] : level === 1 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 8, 10]));
    if (type === 'double') {
      const n = level === 0 ? rand(2, 10) : level === 1 ? rand(6, 20) : rand(15, 50);
      if (Math.random() < 0.5) return task({ question: `Das Doppelte von ${n} ist □`, answers: [2 * n], hint: `Rechne ${n} + ${n}.`, steps: plusSteps(n, n), help: n <= 10 ? { type: 'field', a: n, b: n, op: '+' } : line(n, ...tenJumps(n, n)) });
      return task({ question: `Die Hälfte von ${2 * n} ist □`, answers: [n], hint: `Teile die ${2 * n} in zwei gleiche Teile.`, steps: [`${n} + ${n} = ${2 * n}`, `also ist die Hälfte ${n}`], help: n <= 10 ? dots(2, n) : null });
    }
    if (type === 'row') {
      const step = pick(level === 0 ? [2, 5, 10] : level === 1 ? [2, 3, 4, 5, 10] : [3, 4, 6, 7, 8, 9]);
      const down = level > 0 && Math.random() < 0.4;
      const low = rand(1, 100 - 3 * step), first = down ? low + 3 * step : low, d = down ? -step : step;
      const row = [0, 1, 2, 3].map(i => first + i * d), gap = level === 0 ? 3 : rand(1, 3);
      return task({ question: row.map((n, i) => i === gap ? '□' : n).join(', '), answers: [row[gap]], hint: down ? `Es wird immer um ${step} weniger.` : `Es werden immer ${step} mehr.`, steps: [`${row[gap - 1]} ${down ? '−' : '+'} ${step} = ${row[gap]}`], help: { ...line(first, d, d, d), ask: gap } });
    }
    let a, b;
    if (level === 0) {
      if (Math.random() < 0.5) { const e = rand(1, 8); b = rand(1, 9 - e); a = rand(1, 9) * 10 + e; } // 43 + 5
      else { const z = rand(1, 8); b = rand(1, 9 - z) * 10; a = z * 10 + rand(0, 9); } // 43 + 20
    } else if (level === 1) { const e = rand(2, 9); b = rand(11 - e, 9); a = rand(1, 8) * 10 + e; } // 47 + 5
    else { a = rand(12, 78); b = rand(12, 90 - a + 10); }
    const s = a + b;
    if (type === 'gap') return task({ question: `${a} + □ = ${s}`, answers: [b], hint: `Rechne von ${a} weiter bis ${s}.`, steps: [`${s} − ${a} = ${b}`], help: { ...line(a, b), ask: 'jump' } });
    const hint = b < 10 ? 'Rechne erst bis zum nächsten Zehner.' : `Rechne erst die Zehner, dann die Einer.`;
    if (type === '+') return plus(a, b, { hint, help: line(a, ...tenJumps(a, b)) });
    return minus(s, b, { hint, help: line(s, ...tenJumps(s, -b)) });
  }

  // --- Klasse 3: Einmaleins, Zahlenraum bis 1000
  function grade3(level) {
    const type = pick(level === 0 ? ['*', '*', ':', ':', '+-', 'story'] : ['*', '*', ':', ':', 'tens', 'rest', 'rest', 'written', 'written', 'story']);
    if (type === '*') return times(rand(2, 10), rand(level === 2 ? 6 : 2, level === 2 ? 9 : 10));
    if (type === ':') { const b = rand(level === 2 ? 6 : 2, level === 2 ? 9 : 10); return divide(b * rand(2, 10), b); }
    if (type === 'tens') { const a = rand(2, 9), z = rand(2, 9) * 10; return times(a, z, { hint: `Rechne zuerst ${a} · ${z / 10}. Hänge dann eine Null an.`, steps: [`${a} · ${z / 10} = ${a * z / 10}`, `${a} · ${z} = ${a * z}`] }); }
    if (type === 'rest') { const b = rand(2, level === 2 ? 9 : 6); return divideRest(b * rand(2, 9) + rand(1, b - 1), b); }
    if (type === 'story') return story(level, false);
    if (type === '+-') {
      const h = rand(1, 8) * 100, a = h + rand(1, 9) * 10, b = pick([rand(1, 9 - h / 100) * 100, rand(1, 9)]);
      return Math.random() < 0.5 ? plus(a, b, { hint: 'Achte auf Hunderter, Zehner und Einer.' }) : minus(a + b, b, { hint: 'Achte auf Hunderter, Zehner und Einer.' });
    }
    const a = rand(110, level === 1 ? 600 : 850), b = rand(105, 1000 - a);
    return Math.random() < 0.5 ? written(a, '+', b) : written(a + b, '-', b);
  }

  // --- Klasse 4: schriftliches Rechnen, Zahlenraum bis 1 Million
  function grade4(level) {
    const type = pick(['+-', '+-', '*', '*', ':', ':', 'rest', 'round', 'story']);
    if (type === '+-') {
      const top = [5000, 40000, 400000][level], a = rand(top / 10, top), b = rand(top / 10, top);
      return Math.random() < 0.5 ? written(a, '+', b) : written(a + b, '-', b);
    }
    if (type === '*') {
      const a = rand(level === 0 ? 12 : 102, level === 0 ? 99 : level === 1 ? 900 : 500), b = level === 2 ? rand(11, 49) : rand(3, 9);
      return times(a, b, { notes: true, hint: b > 9 ? `Rechne erst mal ${b - b % 10}, dann mal ${b % 10 || 10}. Zähle beides zusammen.` : 'Rechne Stelle für Stelle, fange rechts an.', ...(b % 10 === 0 ? { hint: `Rechne ${a} · ${b / 10} und hänge eine Null an.`, steps: [`${a} · ${b / 10} = ${a * b / 10}`, `${a} · ${b} = ${a * b}`] } : {}) });
    }
    if (type === ':') { const b = rand(2, 9); return divide(b * rand([12, 101, 301][level], [99, 400, 999][level]), b, { notes: true, hint: 'Teile Stelle für Stelle, fange links an.' }); }
    if (type === 'rest') { const b = rand(3, 9); return divideRest(b * rand([11, 31, 101][level], [30, 99, 400][level]) + rand(1, b - 1), b, { notes: true, hint: 'Teile Stelle für Stelle. Was am Ende bleibt, ist der Rest.' }); }
    if (type === 'round') {
      const [place, word] = pick(level === 0 ? [[10, 'Zehner'], [100, 'Hunderter']] : [[10, 'Zehner'], [100, 'Hunderter'], [1000, 'Tausender']]);
      const n = rand(level === 2 ? 10000 : 1001, level === 2 ? 99999 : 9999), digit = Math.floor(n / (place / 10)) % 10, up = digit >= 5;
      return task({ question: `Runde ${n} auf ${word}: □`, answers: [Math.floor(n / place + (up ? 1 : 0)) * place], hint: `Schau auf die Ziffer rechts neben den ${word}n. Ab 5 wird aufgerundet.`, steps: [`Die Ziffer daneben ist ${digit}.`, up ? 'Also aufrunden.' : 'Also abrunden.'] });
    }
    return story(level, true);
  }

  function story(level, big) {
    const n = rand(3, 9), many = big ? rand(12, [25, 60, 120][level]) : rand(3, 9 + level);
    const how = pick(['cost', 'box', 'share', 'left']);
    const times1 = { answers: [n * many], steps: timesSteps(n, many), help: many <= 10 ? dots(n, many) : null, hint: `Rechne ${n} · ${many}.`, notes: big };
    if (how === 'cost') {
      const [one, more] = pick([['Ein Heft', 'Hefte'], ['Ein Buch', 'Bücher'], ['Ein Ball', 'Bälle'], ['Ein Spiel', 'Spiele']]);
      return task({ question: `${one} kostet ${many} €. Wie viel kosten ${n} ${more}? □`, unit: '€', ...times1 });
    }
    if (how === 'box') return task({ question: `In jeder Kiste sind ${many} Äpfel. Es gibt ${n} Kisten. Wie viele Äpfel sind das? □`, ...times1 });
    if (how === 'share') return task({ question: `${n * many} Kinder bilden ${n} gleich große Gruppen. Wie viele Kinder sind in einer Gruppe? □`, answers: [many], steps: divideSteps(n * many, n), help: many <= 10 ? dots(n, many) : null, hint: `Rechne ${n * many} : ${n}.`, notes: big });
    const price = rand(12, big ? 400 : 60), money = price + rand(11, big ? 500 : 40);
    return task({ question: `Mia hat ${money} €. Sie kauft Farben für ${price} €. Wie viel Geld hat sie noch? □`, unit: '€', answers: [money - price], steps: minusSteps(money, price), hint: `Rechne ${money} − ${price}.`, help: money < 1000 ? line(money, ...tenJumpsBig(money, price)) : null, notes: big });
  }
  const tenJumpsBig = (a, b) => byPlace(b).map(p => -p);

  // --- Klasse 5–6: Brüche, Dezimalzahlen, Prozent, negative Zahlen
  function grade56(level) {
    const type = pick(['fraction', 'fraction', 'decimal', 'decimal', 'percent', 'percent', 'negative', 'negative', 'order']);
    if (type === 'fraction') return fraction(level);
    if (type === 'decimal') return decimal(level);
    if (type === 'percent') {
      const p = pick(level === 0 ? [10, 25, 50] : level === 1 ? [10, 20, 25, 50, 75] : [5, 15, 20, 30, 40, 60, 75, 80]);
      const unit = 100 / gcd(p, 100), whole = unit * rand(Math.ceil(20 / unit), Math.floor([100, 200, 400][level] / unit));
      const one = whole / unit, share = p / (100 / unit);
      return task({ question: `${p} % von ${whole} = □`, answers: [whole * p / 100], signs: true, hint: p === 50 ? '50 % ist die Hälfte.' : p === 25 ? '25 % ist ein Viertel.' : p === 10 ? '10 % ist ein Zehntel.' : `${100 / unit} % ist der ${unit}. Teil. Rechne damit weiter.`, steps: [`${100 / unit} % von ${whole} = ${whole} : ${unit} = ${one}`, ...(share > 1 ? [`${p} % = ${share} · ${one} = ${share * one}`] : [])], help: { type: 'percent', p, whole, unit } });
    }
    if (type === 'negative') {
      const r = [10, 20, 50][level], a = rand(-r, r), b = rand(1, r);
      const op = pick(['+', '-']), from = op === '+' ? -Math.abs(a || 3) : Math.min(a, b - 1);
      const bracket = level > 0 && Math.random() < 0.45;
      const res = op === '+' ? from + b : from - b;
      const show = bracket ? `${fmt(from)} ${op === '+' ? '−' : '+'} (−${b})` : `${fmt(from)} ${op === '+' ? '+' : '−'} ${b}`;
      return task({ question: `${show} = □`, answers: [res], signs: true, hint: bracket ? (op === '+' ? 'Minus eine negative Zahl: Du gehst nach rechts.' : 'Plus eine negative Zahl: Du gehst nach links.') : op === '+' ? 'Starte links von der Null und gehe nach rechts.' : 'Gehe auf der Zahlengeraden nach links.', steps: [...(bracket ? [`${show} = ${fmt(from)} ${op === '+' ? '+' : '−'} ${b}`] : []), `${fmt(from)} ${op === '+' ? '+' : '−'} ${b} = ${fmt(res)}`], help: line(from, res - from) });
    }
    const a = rand(2, 9 + 5 * level), b = rand(2, 9), c = rand(2, 9), form = rand(0, level === 0 ? 1 : 2);
    if (form === 0) return task({ question: `${a} + ${b} · ${c} = □`, answers: [a + b * c], signs: true, hint: 'Punktrechnung vor Strichrechnung.', steps: [`${b} · ${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`] });
    if (form === 1) { const s = b * c + a; return task({ question: `${s} − ${b} · ${c} = □`, answers: [a], signs: true, hint: 'Punktrechnung vor Strichrechnung.', steps: [`${b} · ${c} = ${b * c}`, `${s} − ${b * c} = ${a}`] }); }
    return task({ question: `(${a} + ${b}) · ${c} = □`, answers: [(a + b) * c], signs: true, hint: 'Rechne zuerst, was in der Klammer steht.', steps: [`${a} + ${b} = ${a + b}`, `${a + b} · ${c} = ${(a + b) * c}`] });
  }

  function fraction(level) {
    for (;;) {
      let d1 = pick([3, 4, 5, 6, 8, 10]), d2 = d1;
      if (level === 1) d2 = d1 * pick([2, 3]);
      if (level === 2) d2 = pick([2, 3, 4, 5, 6, 8]);
      if (level > 0 && Math.random() < 0.5) [d1, d2] = [d2, d1];
      const n1 = rand(1, d1 - 1), n2 = rand(1, d2 - 1), op = pick(['+', '−']);
      if (gcd(n1, d1) > 1 && level > 0 || gcd(n2, d2) > 1 && level > 0) continue;
      const den = d1 * d2 / gcd(d1, d2), x = n1 * den / d1, y = n2 * den / d2, num = op === '+' ? x + y : x - y;
      if (num <= 0 || num % den === 0 || den > 40) continue;
      const g = gcd(num, den);
      return task({
        kind: 'bruch', question: `[${n1}/${d1}] ${op} [${n2}/${d2}] = [□/□]`, answers: [num / g, den / g],
        hint: d1 === d2 ? 'Der Nenner bleibt gleich. Rechne nur mit den Zählern.' : `Bringe beide Brüche auf den Nenner ${den}.`,
        steps: [...(d1 !== d2 ? [`[${n1}/${d1}] = [${x}/${den}] und [${n2}/${d2}] = [${y}/${den}]`] : []), `[${x}/${den}] ${op} [${y}/${den}] = [${num}/${den}]`, ...(g > 1 ? [`gekürzt: [${num / g}/${den / g}]`] : [])],
        help: { type: 'fraction', a: [x, den], b: [y, den], op },
      });
    }
  }

  function decimal(level) {
    if (level > 0 && Math.random() < 0.35) {
      const a = rand(11, 99) / 10, b = rand(2, 9);
      return task({ question: `${fmt(a)} · ${b} = □`, answers: [round2(a * b)], signs: true, notes: true, hint: 'Rechne erst ohne Komma. Setze es am Ende wieder ein.', steps: [`${Math.round(a * 10)} · ${b} = ${Math.round(a * 10) * b}`, `${fmt(a)} · ${b} = ${fmt(round2(a * b))}`] });
    }
    const places = level === 2 ? 100 : 10, a = rand(places, 20 * places) / places, b = rand(places / 10 + 1, 10 * places) / places, s = round2(a + b);
    const op = pick(['+', '-']), x = op === '+' ? a : s;
    return task({ question: `${fmt(x)} ${op === '+' ? '+' : '−'} ${fmt(b)} = □`, answers: [round2(op === '+' ? a + b : s - b)], signs: true, notes: true, hint: 'Schreibe Komma unter Komma.', help: { type: 'columns', a: x, b, op } });
  }

  // --- Freier Modus: eigene Rechenarten und eigener Zahlenraum
  function grade0(options = {}) {
    const ops = options.operations && options.operations.length ? options.operations : ['+', '-', '*', '/'];
    const max = Math.min(10000, Math.max(10, Math.floor(options.maxNumber) || 100));
    const op = pick(ops), notes = max > 100;
    if (op === '+' || op === '-') {
      const s = rand(2, max), b = rand(1, s - 1), a = s - b;
      if (max > 100) return written(op === '+' ? a : s, op, b);
      const extra = { hint: 'Rechne in kleinen Schritten.', help: op === '+' ? line(a, ...tenJumps(a, b)) : line(s, ...tenJumps(s, -b)) };
      return op === '+' ? plus(a, b, extra) : minus(s, b, extra);
    }
    const a = rand(1, Math.min(max, max > 100 ? 20 : 10)), b = rand(1, Math.min(Math.floor(max / a), max > 100 ? 999 : 10));
    return op === '*' ? times(a, b, { notes }) : divide(a * b, a, { notes });
  }

  const BY_GRADE = { 1: grade1, 2: grade2, 3: grade3, 4: grade4, 5: grade56, 6: grade56 };
  function generateTask(grade, options = {}) {
    if (grade === 0) return grade0(options);
    return (BY_GRADE[grade] || grade1)(Math.min(2, Math.max(0, options.level || 0)));
  }

  function parse(text) {
    const s = String(text).trim().replace(/−/g, '-').replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }

  // entries: one text for every answer place
  function check(t, entries) {
    const v = entries.map(parse);
    if (v.length !== t.answers.length || v.some(Number.isNaN)) return false;
    if (t.kind === 'bruch') return v[1] !== 0 && v[0] * t.answers[1] === v[1] * t.answers[0];
    return v.every((n, i) => Math.abs(n - t.answers[i]) < 1e-9);
  }

  // The complete calculation, e.g. "8 + 5 = 13"
  function solution(t) {
    let i = 0;
    const text = t.question.replace(/□/g, () => fmt(t.answers[i++]));
    return t.unit ? `${text} ${t.unit}` : text;
  }

  window.MathGen = { generateTask, check, solution, fmt };
})();
