/*
 * The chalk drawings that a child collects with stars. All of them belong to one big
 * picture (1000 x 420). Each drawing is made in a box of 100 x 100 and placed at `at`.
 */
(function () {
  const W = '#fbf8ee', Y = '#ffe07a', P = '#ffb3cf', B = '#a9dcff', G = '#bff0b0', O = '#ffc58f';
  const l = (d, color = W, extra = '') => `<path pathLength="1" d="${d}" stroke="${color}" ${extra}/>`;
  const f = (d, color) => `<path class="fill" d="${d}" fill="${color}"/>`; // chalk rubbed flat
  const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const eye = (x, y, r = 2.4) => `<circle class="dot" cx="${x}" cy="${y}" r="${r}" fill="${W}"/>`;
  const petals = (x, y, r, color) => [0, 72, 144, 216, 288].map(a => { const q = a * Math.PI / 180, px = x + Math.sin(q) * r, py = y - Math.cos(q) * r; return f(c(px, py, r * 0.7), color) + l(c(px, py, r * 0.7), color); }).join('');

  const LIST = [
    { stars: 3, id: 'sonne', name: 'die Sonne', at: [865, 12, 1.15], move: 'turn', art: f(c(50, 50, 21), Y) + l(c(50, 50, 21), Y) + l([0, 45, 90, 135, 180, 225, 270, 315].map(a => { const q = a * Math.PI / 180; return `M${(50 + Math.cos(q) * 29).toFixed(1)} ${(50 + Math.sin(q) * 29).toFixed(1)}L${(50 + Math.cos(q) * 43).toFixed(1)} ${(50 + Math.sin(q) * 43).toFixed(1)}`; }).join(''), Y) },
    { stars: 8, id: 'haus', name: 'das Haus', at: [112, 158, 1.5], art: f('M18 44H82V96H18z', O) + l('M18 44V96H82V44', O) + f('M8 46L50 10L92 46z', P) + l('M8 46L50 10L92 46z', P) + l('M42 96V70H58V96') + l('M26 54h13v13h-13zM32.500 54v13M26 60.500h13M62 54h13v13h-13zM68.500 54v13M62 60.500h13', Y) + l('M70 26V12H78V34', P) + l('M75 7c-5-4 5-6 0-11', W, 'class="smoke"') },
    { stars: 15, id: 'blume', name: 'die Blume', at: [282, 262, 0.8], move: 'sway', art: l('M50 96C48 78 50 66 50 52M50 80C40 80 34 74 32 66C42 66 48 70 50 80M50 86C60 84 66 78 68 70C58 72 52 76 50 86', G) + petals(50, 34, 15, P) + f(c(50, 34, 8), Y) + l(c(50, 34, 8), Y) },
    { stars: 24, id: 'baum', name: 'der Baum', at: [322, 170, 1.75], art: l('M43 96C46 82 45 72 44 60M58 96C55 82 56 72 57 60M36 97H66', O) + f('M50 62C30 68 14 56 20 42C8 32 18 14 34 18C40 2 64 2 68 17C86 14 94 32 82 42C88 56 70 68 50 62z', G) + l('M50 62C30 68 14 56 20 42C8 32 18 14 34 18C40 2 64 2 68 17C86 14 94 32 82 42C88 56 70 68 50 62', G) + [[34, 36], [52, 26], [66, 40], [48, 48]].map(([x, y]) => f(c(x, y, 4), P) + l(c(x, y, 4), P)).join('') },
    { stars: 34, id: 'schmetterling', name: 'der Schmetterling', at: [262, 176, 0.72], move: 'flutter', art: f('M48 48C28 14 6 22 12 40C16 52 34 54 48 50zM52 48C72 14 94 22 88 40C84 52 66 54 52 50z', B) + l('M48 48C28 14 6 22 12 40C16 52 34 54 48 50C32 54 20 66 28 76C36 84 46 70 49 56', B) + l('M52 48C72 14 94 22 88 40C84 52 66 54 52 50C68 54 80 66 72 76C64 84 54 70 51 56', B) + l('M50 40V72M50 40C46 32 42 28 37 27M50 40C54 32 58 28 63 27') + l(c(26, 37, 5) + c(74, 37, 5), Y) },
    { stars: 45, id: 'katze', name: 'die Katze', at: [24, 262, 0.95], move: 'nod', art: f('M34 58C22 70 20 88 28 96H68C76 88 74 70 62 58z', O) + l('M34 58C22 70 20 88 28 96H68C76 88 74 70 62 58M68 94C84 96 90 84 82 74', O) + f('M26 40L26 14L40 24H56L70 14V40C70 54 60 60 48 60C36 60 26 54 26 40z', O) + l('M26 40L26 14L40 24H56L70 14V40C70 54 60 60 48 60C36 60 26 54 26 40', O) + eye(39, 39) + eye(57, 39) + l('M45 46H51L48 49zM48 49C47 53 43 53 42 51M48 49C49 53 53 53 54 51', P) + l('M32 46L16 43M32 50L17 52M64 46L80 43M64 50L79 52') + l('M42 96V84M54 96V84', O) },
    { stars: 57, id: 'wolke', name: 'die Wolke', at: [640, 6, 1.35], move: 'drift', art: f('M24 66C8 66 6 46 22 44C22 26 46 20 54 34C68 26 84 36 80 48C94 50 92 66 78 66z', W) + l('M24 66C8 66 6 46 22 44C22 26 46 20 54 34C68 26 84 36 80 48C94 50 92 66 78 66z') },
    { stars: 70, id: 'schnecke', name: 'die Schnecke', at: [196, 316, 0.7], move: 'creep', art: l('M8 88C24 92 70 92 84 86C94 80 92 62 88 56C84 50 76 54 76 62C76 76 66 82 58 82', G) + f(c(42, 58, 26), P) + l('M42 58C42 54 48 54 49 59C50 67 38 69 34 61C30 49 44 43 53 49C66 58 58 78 42 80C22 82 12 62 20 46C28 30 54 28 64 46C70 58 66 74 58 82', P) + l('M86 55L90 40M80 54L78 40', G) + eye(90, 38) + eye(78, 38) },
    { stars: 85, id: 'drachen', name: 'der Papierdrachen', at: [470, 14, 1.15], move: 'sway', art: f('M50 4L76 34L50 78L24 34z', B) + l('M50 4L76 34L50 78L24 34zM50 4V78M24 34H76', B) + l('M50 78C62 84 40 92 52 104C60 112 44 120 50 130', Y) + l('M50 88l-9-5v9zl9-4v9zM50 108l-9-5v9zl9-4v9z', P) + eye(42, 26) + eye(58, 26) + l('M42 42C46 50 54 50 58 42') },
    { stars: 100, id: 'igel', name: 'der Igel', at: [628, 300, 0.85], move: 'creep', art: f('M18 82C10 60 24 34 48 34C70 34 78 52 80 66L94 76C92 82 84 84 78 84H18z', O) + l('M80 66L94 76C92 82 84 84 78 84H18C10 60 24 34 48 34C70 34 78 52 80 66', O) + l('M20 62L8 56M23 50L12 40M32 41L24 28M43 36L40 21M55 35L57 20M66 40L73 27M30 60L22 52M42 54L36 44M54 52L52 41M34 72L25 67M47 68L40 60M59 66L56 56', W) + eye(80, 71) + eye(94, 76, 3) + l('M30 84V91M42 84V91M62 84V91M72 84V91', O) },
    { stars: 120, id: 'regenbogen', name: 'der Regenbogen', at: [540, 122, 2.3], art: [P, O, Y, G, B].map((col, i) => l(`M${4 + i * 5} 92C${6 + i * 5} ${28 + i * 6} ${94 - i * 5} ${28 + i * 6} ${96 - i * 5} 92`, col)).join('') },
    { stars: 140, id: 'fisch', name: 'der Fisch im Teich', at: [712, 292, 1.1], move: 'swim', art: f('M2 66C10 40 90 40 98 66C94 98 8 98 2 66z', B) + l('M2 66C10 40 90 40 98 66C94 98 8 98 2 66', B) + l('M16 84c5-4 9-4 14 0s9 4 14 0M58 90c5-4 9-4 14 0', B) + f('M32 64C44 48 62 52 70 64C62 76 44 78 32 64z', O) + l('M32 64C44 48 62 52 70 64C62 76 44 78 32 64L20 54V74z', O) + eye(60, 61) + l('M50 56C46 62 46 66 50 72', O) },
    { stars: 165, id: 'rakete', name: 'die Rakete', at: [18, 14, 1.35], move: 'float', art: f('M50 4C68 18 70 46 64 68H36C30 46 32 18 50 4z', W) + l('M50 4C68 18 70 46 64 68H36C30 46 32 18 50 4') + f(c(50, 34, 9), B) + l(c(50, 34, 9), B) + l('M35 48C22 56 20 68 22 78L37 68M65 48C78 56 80 68 78 78L63 68', P) + f('M40 70C38 84 46 86 50 98C54 86 62 84 60 70z', Y) + l('M40 70C38 84 46 86 50 98C54 86 62 84 60 70', Y) },
    { stars: 190, id: 'schloss', name: 'das Schloss', at: [805, 122, 1.8], art: f('M12 96V40H30V52H70V40H88V96z', P) + l('M12 96V40H30V96M70 96V40H88V96M30 58V52H36V58H44V52H52V58H58V52H64V58H70M12 96H88', P) + f('M8 40L21 14L34 40zM66 40L79 14L92 40z', B) + l('M8 40L21 14L34 40zM66 40L79 14L92 40z', B) + l('M21 14V2L32 6L21 10M79 14V2L90 6L79 10', Y) + l('M41 96V80C41 68 59 68 59 80V96', O) + l('M18 50H24V60H18zM76 50H82V60H76z', Y) },
    { stars: 220, id: 'einhorn', name: 'das Einhorn', at: [482, 226, 1.35], move: 'nod', art: f('M34 58C44 54 60 54 68 58C74 70 72 78 70 80H36C30 74 30 64 34 58z', W) + l('M70 60C74 68 73 76 72 80V97H65V80H42V97H35V78C29 70 30 62 34 56C32 48 30 42 27 40L16 44C10 44 9 38 13 35L26 24C32 20 40 22 43 30C46 42 50 54 58 55C64 55 68 56 70 60') + l('M29 22L22 5L36 20', Y) + l('M37 21C46 20 50 28 48 34C54 36 56 44 54 50', P) + l('M41 26C46 30 46 36 47 42', B) + l('M70 60C80 58 84 66 80 74C78 80 84 84 90 82M71 62C78 64 78 70 76 78', P) + eye(27, 31) },
    { stars: 250, id: 'drache', name: 'der Drache', at: [196, 0, 1.35], move: 'float', art: f('M30 44L10 42C3 41 3 33 10 32L24 30C28 16 47 15 52 28C57 40 54 48 62 56C70 64 82 62 88 52C93 74 78 90 58 88C40 86 34 72 40 58C40 52 36 46 30 44z', G) + l('M30 44L10 42C3 41 3 33 10 32L24 30C28 16 47 15 52 28C57 40 54 48 62 56C70 64 82 62 88 52C93 74 78 90 58 88C40 86 34 72 40 58C40 52 36 46 30 44', G) + l('M88 52L81 47L97 41L95 59z', G) + f('M60 54C58 34 70 18 92 16C84 25 88 32 80 37C82 46 74 48 72 60z', P) + l('M60 54C58 34 70 18 92 16C84 25 88 32 80 37C82 46 74 48 72 60', P) + l('M36 20L34 9L43 16M47 18L51 8L53 21M55 33L63 32L57 40', Y) + eye(36, 29, 3) + eye(9, 36, 1.5) + l('M12 42L15 47L18 42.500L21 47L24 43') + l('M46 87V97H54M66 87V97H74', G) + l('M47 66C50 72 58 74 64 72M46 74C50 80 60 82 66 79', Y) + l('M1 40C-7 38-6 33-13 33M0 44C-7 45-8 50-14 49', O) },
  ];

  const GROUND = 'M-900 380C-600 330-240 410 0 372C120 344 230 352 340 364S600 372 720 352S920 340 1000 360C1300 410 1600 330 1900 372';

  function item(p, state) {
    const [x, y, s] = p.at;
    return `<g class="pic ${state}" data-id="${p.id}" transform="translate(${x} ${y}) scale(${s})" style="--s:${s}"><g class="move ${p.move || ''}">${p.art}</g></g>`;
  }

  // The big picture: found drawings, the next one as a dotted shadow
  function scene(stars, options = {}) {
    const next = LIST.find(p => p.stars > stars);
    const order = ['regenbogen', 'wolke', 'sonne', 'schloss', 'baum', 'haus'];
    const rank = p => { const i = order.indexOf(p.id); return i < 0 ? 99 : i; };
    const body = LIST.slice().sort((a, b) => rank(a) - rank(b)).map(p => p.stars <= stars ? item(p, 'found') : p === next && !options.plain ? item(p, 'next') : '').join('');
    const count = LIST.filter(p => p.stars <= stars).length;
    return `<svg class="scene" viewBox="0 -8 1000 408" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Tafelbild mit ${count} von ${LIST.length} Zeichnungen"><path class="ground" d="${GROUND}" pathLength="1"/>${body}</svg>`;
  }

  function single(p) {
    return `<svg class="scene single" viewBox="-8 -14 116 ${p.id === 'drachen' ? 150 : 122}" aria-hidden="true">${`<g class="pic new" data-id="${p.id}" style="--s:1"><g class="move ${p.move || ''}">${p.art}</g></g>`}</svg>`;
  }

  window.Pictures = {
    LIST, scene, single,
    count: stars => LIST.filter(p => p.stars <= stars).length,
    next: stars => LIST.find(p => p.stars > stars) || null,
    unlockedBetween: (before, after) => LIST.filter(p => p.stars > before && p.stars <= after),
  };
})();
