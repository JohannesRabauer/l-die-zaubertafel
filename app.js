document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const show = (el, on) => el.classList.toggle('hidden', !on);
  const startScreen = $('start-screen'), gameScreen = $('game-screen'), picturesScreen = $('pictures-screen');
  const startBtn = $('start-btn'), submitBtn = $('submit-btn'), secondBtn = $('solution-btn'), nextBtn = $('next-btn');
  const taskDisplay = $('task-display'), bubble = $('bubble-text'), helpBox = $('help-picture');
  const timerDisplay = $('timer-display'), scoreDisplay = $('score-display'), numberPad = $('number-pad');
  const kreidi = $('kreidi-game');

  const GRADES = [0, 1, 2, 3, 4, 5], MODES = ['uebung', 'punkte', 'zeit', 'frei'];
  const READ_AFTER = 750; // pause after the last stroke
  const PRAISE = ['Super gemacht!', 'Genau richtig!', 'Toll!', 'Klasse!', 'Stark gerechnet!', 'Prima!', 'Das sitzt!'];
  const SLOT_NAMES = { rest: ['das Ergebnis', 'der Rest'], bruch: ['der Zähler', 'der Nenner'] };

  const settings = { grade: null, mode: 'uebung', time: 60, pad: false };
  // phase: off, task, solved, solution, over
  const state = { phase: 'off', task: null, slots: [], active: 0, attempts: 0, tipped: false, confirming: false, done: 0, right: 0, timeLeft: 0, paused: false, row: 0, slips: 0, again: [], recent: [], unlocked: [], record: 0, newRecord: false };
  let corrections = new WeakMap(); // first stroke of a digit -> what the child said it is
  let tafelReady = false, readTimer = null, clock = null, lastTick = 0, announce = '';
  const timers = new Set();

  // Everything that happens later is cancelled when the game is left
  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  }
  function cancel(id) { clearTimeout(id); timers.delete(id); }

  // --- Figures: the symbol is copied, so that every figure can have its own mood
  all('svg.kreidi').forEach(svg => { svg.setAttribute('viewBox', '0 0 120 170'); svg.innerHTML = $('kreidi').innerHTML; });
  all('svg.sponge').forEach(svg => { svg.setAttribute('viewBox', '0 0 100 74'); svg.innerHTML = $('sponge').innerHTML; });
  let moodTimer = null;
  function mood(name, ms) {
    clearTimeout(moodTimer);
    kreidi.classList.remove('happy', 'think', 'cast');
    if (!name) return;
    void kreidi.getBoundingClientRect(); // restart the animation
    kreidi.classList.add(name);
    if (ms) moodTimer = setTimeout(() => kreidi.classList.remove(name), ms);
  }
  function lookAt(svg, x, y) {
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.45), d = Math.hypot(dx, dy) || 1;
    svg.style.setProperty('--px', `${dx / d * 2.6}px`);
    svg.style.setProperty('--py', `${dy / d * 3}px`);
  }
  document.addEventListener('pointermove', e => lookAt(state.phase === 'off' ? $('kreidi-start') : kreidi, e.clientX, e.clientY));
  document.addEventListener('pointerdown', e => lookAt(state.phase === 'off' ? $('kreidi-start') : kreidi, e.clientX, e.clientY));

  // === Start screen ===
  document.documentElement.style.setProperty('--grain', `url(${Tafel.grainUrl()})`);
  loadSettings();
  showStart();

  document.querySelector('.grade-buttons').addEventListener('click', e => {
    const btn = e.target.closest('.grade-btn');
    if (!btn) return;
    settings.grade = Number(btn.dataset.grade);
    Sound.tap();
    updateStart();
    if (settings.grade === 0) $('free-config').scrollIntoView({ block: 'nearest' });
  });
  document.querySelector('.mode-buttons').addEventListener('click', e => {
    const btn = e.target.closest('.mode-btn');
    if (!btn) return;
    settings.mode = btn.dataset.mode;
    Sound.tap();
    updateStart();
    if (settings.mode === 'zeit') $('time-config').scrollIntoView({ block: 'nearest' });
  });
  $('time-config').addEventListener('change', e => { settings.time = Number(e.target.value); updateStart(); });

  startBtn.addEventListener('click', () => {
    if (settings.grade === null && settings.mode !== 'frei') {
      const group = $('grade-group');
      group.classList.remove('ask');
      void group.offsetWidth;
      group.classList.add('ask');
      group.scrollIntoView({ block: 'nearest' });
      document.querySelector('.grade-btn').focus({ preventScroll: true });
      Sound.tap();
      return;
    }
    saveSettings();
    startGame();
  });

  function updateStart() {
    all('.grade-btn').forEach(b => mark(b, Number(b.dataset.grade) === settings.grade));
    all('.mode-btn').forEach(b => mark(b, b.dataset.mode === settings.mode));
    const painting = settings.mode === 'frei';
    $('grade-group').classList.toggle('dim', painting);
    show($('free-config'), settings.grade === 0 && !painting);
    show($('time-config'), settings.mode === 'zeit');
    const missing = settings.grade === null && !painting;
    startBtn.textContent = missing ? 'Wähle deine Klasse' : 'Los geht’s!';
    startBtn.classList.toggle('waiting', missing);
    const record = missing || !['punkte', 'zeit'].includes(settings.mode) ? 0 : Rewards.getHighscore(recordKey());
    $('record-line').textContent = record ? `Dein Rekord: ${record} Punkte` : '';
  }
  function mark(btn, on) { btn.classList.toggle('active', on); btn.setAttribute('aria-pressed', on); }

  function showStart() {
    const stars = Rewards.getStars();
    show(startScreen, true); show(gameScreen, false); show(picturesScreen, false); hideCard();
    show($('ledge'), true); show($('ledge-start'), true); show($('ledge-game'), false);
    $('pictures-btn').querySelector('b').textContent = stars;
    $('start-scene').innerHTML = Pictures.scene(stars);
    updateStart();
  }

  // The 60 second record keeps the name it always had
  function recordKey() {
    const base = `hs_${settings.grade}_${settings.mode}`;
    return settings.mode === 'zeit' && settings.time !== 60 ? `${base}_${settings.time}` : base;
  }

  function saveSettings() {
    try {
      localStorage.setItem('zaubertafel_settings', JSON.stringify({ ...settings, ops: chosenOps(), max: Number($('max-number').value) || 100 }));
    } catch (e) { /* no storage */ }
  }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem('zaubertafel_settings')); } catch (e) { /* damaged or no storage */ }
    if (!s || typeof s !== 'object') return;
    if (GRADES.includes(s.grade)) settings.grade = s.grade;
    if (MODES.includes(s.mode)) settings.mode = s.mode;
    if ([30, 60, 120].includes(s.time)) settings.time = s.time;
    settings.pad = s.pad === true;
    if (Array.isArray(s.ops) && s.ops.length) all('#free-config input[name=op]').forEach(cb => { cb.checked = s.ops.includes(cb.value); });
    if (s.max >= 10 && s.max <= 10000) $('max-number').value = Math.floor(s.max);
    all('#time-config input').forEach(r => { r.checked = Number(r.value) === settings.time; });
  }
  function chosenOps() {
    const ops = all('#free-config input[name=op]:checked').map(cb => cb.value);
    return ops.length ? ops : ['+'];
  }

  // --- Collected drawings
  $('pictures-btn').addEventListener('click', () => { Sound.tap(); showPictures(); });
  $('pictures-back').addEventListener('click', showStart);
  function showPictures() {
    const stars = Rewards.getStars(), next = Pictures.next(stars);
    show(startScreen, false); show(picturesScreen, true); show($('ledge-start'), false); show($('ledge'), false);
    $('pictures-scene').innerHTML = Pictures.scene(stars);
    $('pictures-text').textContent = next
      ? `Du hast ${count(stars, 'Stern', 'Sterne')}. Noch ${count(next.stars - stars, 'Stern', 'Sterne')}, dann malt Kreidi: ${next.name}.`
      : `Du hast ${stars} Sterne. Dein Tafelbild ist fertig!`;
  }
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // --- Sound button
  function updateSound() {
    all('.sound-btn').forEach(b => { b.classList.toggle('muted', !Sound.isOn()); b.setAttribute('aria-label', Sound.isOn() ? 'Ton ausschalten' : 'Ton einschalten'); });
  }
  all('.sound-btn').forEach(b => b.addEventListener('click', () => { Sound.toggle(); updateSound(); Sound.tap(); }));
  updateSound();

  // === Game ===
  function startGame() {
    const painting = settings.mode === 'frei';
    show(startScreen, false); show(gameScreen, true); show($('ledge-start'), false); show($('ledge-game'), true); show($('card'), false);
    gameScreen.classList.toggle('paint-mode', painting);
    gameScreen.classList.toggle('scored', !painting && settings.mode !== 'uebung');
    $('ledge-game').classList.toggle('paint', painting);
    all('.stick.color').forEach(b => show(b, painting));
    show($('tool-magic'), painting); show($('tool-pad'), !painting); show($('tool-tip'), !painting);
    show(taskDisplay, !painting); show(scoreDisplay, !painting && settings.mode !== 'uebung'); show($('star-display'), !painting);
    show(timerDisplay, settings.mode === 'zeit');
    show(document.querySelector('.actions'), !painting);
    $('grade-label').textContent = painting ? 'Malen' : settings.grade === 0 ? 'Frei' : settings.grade === 5 ? 'Klasse 5–6' : `Klasse ${settings.grade}`;

    if (!tafelReady) {
      Tafel.init({ onStart: penDown, onMove: penMove, onEnd: penUp });
      tafelReady = true;
    }
    Tafel.setZones(null);
    Tafel.wash();
    chooseTool($('tool-chalk'));

    Rewards.reset();
    Object.assign(state, { phase: painting ? 'paint' : 'task', task: null, done: 0, right: 0, row: 0, slips: 0, again: [], recent: [], unlocked: [], paused: false, record: Rewards.getHighscore(recordKey()), newRecord: false });
    updateHeader();
    Tafel.resize();
    setPad(settings.pad && !painting);
    if (painting) {
      helpBox.innerHTML = '';
      gameScreen.classList.remove('with-help');
      $('write-here').classList.add('away');
      say('Male, was du willst! Tippe dann auf Zaubern.');
      try { Tafel.load(JSON.parse(localStorage.getItem('zaubertafel_bild')) || { s: [] }); } catch (e) { /* damaged */ }
      return;
    }
    if (settings.mode === 'zeit') {
      state.timeLeft = settings.time;
      startClock();
    }
    nextTask();
  }

  // Leaving always stops the clock and everything that is still planned
  function stopGame() {
    if (state.phase === 'paint') savePainting();
    state.phase = 'off';
    state.paused = false;
    clearInterval(clock);
    clock = null;
    timers.forEach(clearTimeout);
    timers.clear();
    closeMenu();
    mood(null);
    if (tafelReady) { Tafel.stopDance(); Tafel.clear(false); }
  }
  function goHome() { stopGame(); showStart(); }

  $('back-btn').addEventListener('click', () => {
    Sound.tap();
    if (settings.mode === 'punkte' && state.right > 0 && state.phase !== 'over') { showResult(false); return; }
    goHome();
  });

  function savePainting() {
    try { localStorage.setItem('zaubertafel_bild', JSON.stringify(Tafel.save())); } catch (e) { /* full or no storage */ }
  }
  window.addEventListener('pagehide', () => { if (state.phase === 'paint') savePainting(); });

  // --- Clock: runs only while a task is open and visible
  function startClock() {
    lastTick = performance.now();
    updateTimer();
    clearInterval(clock);
    clock = setInterval(() => {
      const now = performance.now(), dt = Math.max(0, now - lastTick) / 1000;
      lastTick = now;
      if (state.phase !== 'task' || state.paused || document.hidden) return;
      const before = Math.ceil(state.timeLeft);
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      const seconds = Math.ceil(state.timeLeft);
      if (seconds !== before) { updateTimer(); if (seconds <= 5 && seconds > 0) Sound.tick(); }
      if (state.timeLeft <= 0) endTime();
    }, 100);
  }
  function updateTimer() {
    const s = Math.ceil(state.timeLeft);
    timerDisplay.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    timerDisplay.classList.toggle('low', s <= 10);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && settings.mode === 'zeit' && state.phase !== 'off' && state.phase !== 'over' && !state.paused) {
      state.paused = true;
      showCard({ title: 'Pause', text: 'Die Uhr steht still.', main: ['Weiter', () => { state.paused = false; hideCard(); }], second: ['Zum Start', goHome], figure: true });
    }
  });

  function updateHeader() {
    const stars = Rewards.getStars(), next = Pictures.next(stars);
    const from = Pictures.LIST.filter(p => p.stars <= stars).reduce((m, p) => Math.max(m, p.stars), 0);
    $('star-display').querySelector('b').textContent = stars;
    $('star-display').querySelector('.star-bar i').style.width = next ? `${(stars - from) / (next.stars - from) * 100}%` : '100%';
    scoreDisplay.textContent = `${Rewards.getScore()} Punkte`;
  }

  // --- Next task
  function nextTask() {
    const index = state.done;
    const due = state.again.findIndex(a => a.at <= index);
    let task;
    if (due >= 0) {
      task = state.again.splice(due, 1)[0].task;
      announce = announce || 'Die kennst du schon. Jetzt klappt sie!';
    } else {
      const options = settings.grade === 0 ? { operations: chosenOps(), maxNumber: Number($('max-number').value) || 100 } : { level: Rewards.getLevel(settings.grade) };
      for (let i = 0; i < 20; i++) {
        task = MathGen.generateTask(settings.grade, options);
        if (!state.recent.includes(task.question)) break;
      }
    }
    state.recent = [task.question, ...state.recent].slice(0, 6);
    Object.assign(state, { phase: 'task', task, attempts: 0, tipped: false, slots: task.answers.map(emptySlot), active: 0 });
    corrections = new WeakMap();
    renderQuestion();
    taskDisplay.classList.toggle('text', task.question.length > 24 && task.kind === 'zahl');
    gameScreen.classList.remove('solution');
    gameScreen.classList.toggle('roomy', task.question.length > 24 || task.kind === 'bruch'); // needs more height
    taskDisplay.classList.toggle('long', task.question.length > 13);
    setHelp('');
    Tafel.setZones(answerZones(task));
    Tafel.clear(false);
    hintWhere();
    buttons({});
    buildPad();
    say(announce || (settings.pad ? 'Tippe die Antwort ein.' : { zahl: 'Schreib die Antwort auf die Tafel!', rest: 'Schreib das Ergebnis und den Rest in die Felder.', bruch: 'Schreib den Zähler nach oben und den Nenner nach unten.' }[task.kind]));
    announce = '';
  }
  // Several boxes have their own labels already
  function hintWhere() {
    $('write-here').classList.toggle('away', settings.pad || state.phase !== 'task' || !state.task || state.task.kind !== 'zahl');
  }
  const emptySlot = () => ({ text: '', items: [], typed: false });

  // Where on the board the answer is written; the space above is for working
  function answerZones(task) {
    return (w, h) => {
      const high = task.notes ? Math.max(Math.min(h * 0.46, 230), Math.min(h * 0.62, 120)) : h;
      const y = h - high, zones = [];
      if (task.notes) zones.push({ id: null, x: 0, y: 0, w, h: y, label: 'Platz zum Rechnen' });
      if (task.kind === 'rest') {
        const cut = w * 0.6;
        zones.push({ id: 's0', x: 0, y, w: cut, h: high, frame: true, label: 'Ergebnis' }, { id: 's1', x: cut, y, w: w - cut, h: high, frame: true, label: 'Rest' });
      } else if (task.kind === 'bruch') {
        const mid = h / 2, half = Math.min(w * 0.3, 150);
        zones.push({ id: 's0', x: 0, y: 0, w, h: mid, label: 'Zähler', bar: [w / 2 - half, w / 2 + half, mid] }, { id: 's1', x: 0, y: mid, w, h: h - mid, label: 'Nenner' });
      } else zones.push({ id: 's0', x: 0, y, w, h: high, frame: true, label: task.notes ? 'Antwort' : '' });
      return zones;
    };
  }

  // □ becomes an answer box, [3/4] a fraction
  function renderQuestion(solved) {
    const t = state.task;
    let i = 0;
    const slot = () => {
      const n = i++, el = document.createElement(solved ? 'span' : 'button');
      el.className = `slot${solved ? ' right' : ''}`;
      el.dataset.slot = n;
      if (solved) el.textContent = MathGen.fmt(t.answers[n]);
      return el;
    };
    const part = text => {
      if (text === '□') return slot();
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    };
    taskDisplay.textContent = '';
    const parts = pieces(t.question, part);
    if (t.kind === 'rest') { // "Rest" and its box stay together
      const pair = document.createElement('span');
      pair.className = 'pair';
      pair.append(...parts.splice(-2));
      parts.push(pair);
    }
    taskDisplay.append(...parts);
    if (t.unit) taskDisplay.append(part(t.unit));
    if (!solved) renderSlots();
  }
  function pieces(text, part) {
    return (text.match(/\[[^\]]+\]|□|[^□[]+/g) || []).filter(s => s.trim()).map(s => {
      if (s[0] !== '[') return part(s.trim());
      const frac = document.createElement('span');
      frac.className = 'frac';
      frac.append(...s.slice(1, -1).split('/').map(part));
      return frac;
    });
  }

  function renderSlots() {
    all('.slot', taskDisplay).forEach((el, n) => {
      const s = state.slots[n];
      el.textContent = '';
      const items = s.typed || !s.items.length ? [...s.text].map(ch => ({ ch, sure: true })) : s.items;
      items.forEach(it => {
        const d = document.createElement('span');
        d.className = `digit${it.sure ? '' : ' unsure'}`;
        d.textContent = MathGen.fmt(it.ch);
        el.append(d);
      });
      el.classList.toggle('typing', settings.pad && state.slots.length > 1 && n === state.active);
      el.setAttribute('aria-label', s.text ? `Gelesen: ${s.text}. Antippen zum Verbessern.` : 'Platz für die Antwort');
    });
  }

  function say(text, steps = []) {
    bubble.textContent = '';
    const p = document.createElement('div');
    p.append(...pieces(text, s => document.createTextNode(` ${s} `)));
    bubble.append(p);
    if (steps.length) {
      const box = document.createElement('div');
      box.className = 'steps';
      steps.forEach(s => {
        const line = document.createElement('span');
        line.append(...pieces(s, x => document.createTextNode(` ${x} `)));
        box.append(line);
      });
      bubble.append(box);
    }
  }
  function setHelp(html) {
    document.querySelector('.side').scrollTop = 0;
    helpBox.innerHTML = html;
    gameScreen.classList.toggle('with-help', !!html);
  }

  function buttons({ submit, second, next }) {
    show(submitBtn, !!submit); show(secondBtn, !!second); show(nextBtn, !!next);
    if (submit) submitBtn.textContent = submit;
    if (second) { secondBtn.textContent = second[0]; secondBtn.onclick = second[1]; }
    submitBtn.classList.toggle('pulse', !!submit);
    if (submit !== 'Ja, stimmt') state.confirming = false;
  }
  const tipButton = () => state.tipped ? ['Lösung zeigen', () => showSolution()] : null;

  // === Writing and reading ===
  function penDown() {
    Sound.writeStart();
    closeMenu();
    cancel(readTimer);
    $('write-here').classList.add('away');
    if (state.phase === 'task' && state.slots.some(s => s.typed)) { state.slots = state.slots.map(emptySlot); renderSlots(); }
  }
  function penMove(x, y, speed) { Sound.writeMove(speed); }
  function penUp() {
    Sound.writeEnd();
    if (state.phase !== 'task') return;
    cancel(readTimer);
    readTimer = later(readBoard, READ_AFTER);
  }

  function readBoard() {
    if (state.phase !== 'task' || Tafel.isWriting()) return;
    const before = state.slots.map(s => s.text).join('|');
    state.slots = state.task.answers.map((a, n) => {
      const r = Recognize.recognize(Tafel.getStrokes(`s${n}`), { signs: state.task.signs });
      r.items.forEach(it => {
        const fix = corrections.get(it.strokes[0]);
        if (fix && fix.strokes === it.strokes.length) { it.ch = fix.ch; it.sure = true; it.p = 1; }
      });
      const text = r.items.map(it => it.ch).join('');
      return { text, items: r.items, typed: false, sure: r.items.length > 0 && r.items.every(it => it.sure) && (r.sure || r.items.some(it => corrections.has(it.strokes[0]))) };
    });
    renderSlots();
    if (state.slots.map(s => s.text).join('|') !== before) Sound.read();
    judgeReading();
  }

  // A right answer counts at once. Anything else is only judged when the child asks for it.
  function judgeReading() {
    const written = state.slots.filter(s => s.text);
    if (!written.length) { buttons({ second: tipButton() }); return; }
    if (written.length < state.slots.length) {
      const open = state.slots.findIndex(s => !s.text);
      say(`Jetzt fehlt noch ${SLOT_NAMES[state.task.kind][open]}.`);
      buttons({ second: tipButton() });
      return;
    }
    if (MathGen.check(state.task, entries()) && state.slots.every(s => s.items.every(it => it.p > 0.5))) {
      readTimer = later(solved, 350);
      return;
    }
    if (state.slots.every(s => s.sure)) say(`Ich lese ${reading()}. Stimmt das? Dann tippe auf Prüfen!`);
    else say(state.slots.some(s => s.items.some(it => !it.sure)) ? 'Die rosa Zahl kann ich nicht gut lesen. Tippe sie an oder schreib sie neu.' : `Ich lese ${reading()}. Ist das richtig gelesen?`);
    mood('think', 1500);
    buttons({ submit: 'Prüfen', second: tipButton() });
  }

  const entries = () => state.slots.map(s => s.text);
  function reading() {
    const e = entries().map(MathGen.fmt);
    return state.task.kind === 'bruch' ? `[${e[0]}/${e[1]}]` : e.join(' Rest ');
  }

  // --- Improving a digit that was read wrongly
  let menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target)) closeMenu(); });

  taskDisplay.addEventListener('click', e => {
    const el = e.target.closest('.slot');
    if (!el || state.phase !== 'task') return;
    const n = Number(el.dataset.slot), s = state.slots[n];
    state.active = n;
    renderSlots();
    if (s.typed || !s.items.length) { if (!settings.pad) say('Schreib auf die Tafel oder tippe unten auf Tippen.'); return; }
    const unsure = s.items.filter(it => !it.sure);
    if (s.items.length === 1 || unsure.length === 1) digitMenu(el, s, unsure[0] || s.items[0]);
    else {
      say('Welche Zahl habe ich falsch gelesen?');
      openMenu(el, s.items.map(it => ({ label: MathGen.fmt(it.ch), run: () => digitMenu(el, s, it) })));
    }
  });

  function digitMenu(el, slot, item) {
    say('Was hast du geschrieben?');
    const options = item.options.filter(o => /\d/.test(o)).map(ch => ({ label: ch, run: () => {
      item.ch = ch; item.sure = true; item.p = 1;
      corrections.set(item.strokes[0], { ch, strokes: item.strokes.length });
      slot.text = slot.items.map(it => it.ch).join('');
      slot.sure = slot.items.every(it => it.sure);
      renderSlots();
      judgeReading();
    } }));
    options.push({ label: '×', name: 'Alles wegwischen', remove: true, run: () => {
      Tafel.clear(true, true);
      Sound.wipe();
      state.slots = state.slots.map(emptySlot);
      renderSlots();
      buttons({ second: tipButton() });
      say('Schreib die Zahl noch einmal.');
    } });
    openMenu(el, options);
  }

  function openMenu(anchor, options) {
    closeMenu();
    menu = document.createElement('div');
    menu.id = 'digit-menu';
    menu.setAttribute('role', 'group');
    menu.setAttribute('aria-label', 'Zahl verbessern');
    options.forEach(o => {
      const b = document.createElement('button');
      b.textContent = o.label;
      if (o.name) b.setAttribute('aria-label', o.name);
      if (o.remove) b.dataset.remove = '';
      b.addEventListener('click', () => { closeMenu(); Sound.tap(); o.run(); });
      menu.append(b);
    });
    document.body.append(menu);
    const a = anchor.getBoundingClientRect(), m = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(6, Math.min(innerWidth - m.width - 6, a.left + a.width / 2 - m.width / 2))}px`;
    menu.style.top = `${Math.min(innerHeight - m.height - 6, a.bottom + 8)}px`;
    menu.querySelector('button').focus({ preventScroll: true });
  }

  // === Typing instead of writing ===
  function setPad(on) {
    settings.pad = on;
    show(numberPad, on);
    $('tool-pad').setAttribute('aria-pressed', on);
    $('surface').classList.toggle('typing', on);
    hintWhere();
  }
  $('tool-pad').addEventListener('click', () => {
    Sound.tap();
    setPad(!settings.pad);
    saveSettings();
    if (state.phase === 'task') { renderSlots(); say(settings.pad ? 'Tippe die Antwort ein.' : 'Schreib die Antwort auf die Tafel!'); }
  });

  function buildPad() {
    const t = state.task;
    const keys = [...'123456789', ...(t.signs ? ['−', '0', ','] : []), 'back', ...(t.signs ? (t.answers.length > 1 ? ['tab'] : ['clear']) : ['0']), 'ok'];
    if (!t.signs && t.answers.length > 1) keys.splice(keys.length - 1, 0, 'tab');
    const names = { back: ['←', 'Letzte Zahl löschen'], clear: ['×', 'Alles löschen'], ok: ['✓', 'Prüfen'], tab: ['→', 'Nächstes Feld'] };
    numberPad.textContent = '';
    keys.forEach(k => {
      const b = document.createElement('button');
      b.textContent = names[k] ? names[k][0] : k;
      if (names[k]) { b.setAttribute('aria-label', names[k][1]); b.className = 'wide'; }
      b.addEventListener('click', () => { Sound.tap(); type(k); });
      numberPad.append(b);
    });
  }

  function type(key) {
    if (state.phase !== 'task') return;
    if (key === 'ok') { submit(); return; }
    if (key === 'tab') { state.active = (state.active + 1) % state.slots.length; renderSlots(); return; }
    cancel(readTimer);
    closeMenu();
    if (!state.slots.every(s => s.typed)) {
      Tafel.clear(false, true);
      state.slots = state.slots.map(() => ({ text: '', items: [], typed: true, sure: true }));
      $('write-here').classList.add('away');
    }
    const s = state.slots[state.active];
    if (key === 'back') s.text = s.text.slice(0, -1);
    else if (key === 'clear') s.text = '';
    else if (key === '−') s.text = s.text.startsWith('-') ? s.text.slice(1) : `-${s.text}`;
    else if (key === ',') { if (!s.text.includes(',') && /\d$/.test(s.text)) s.text += ','; }
    else if (s.text.replace(/\D/g, '').length < 7) s.text += key;
    renderSlots();
    buttons(state.slots.every(x => x.text) ? { submit: 'Prüfen', second: tipButton() } : { second: tipButton() });
  }

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (menu) closeMenu(); else if (!picturesScreen.classList.contains('hidden')) showStart(); return; }
    if (state.phase !== 'task' || state.paused || !$('card').classList.contains('hidden')) return;
    const signs = state.task.signs;
    if (/^\d$/.test(e.key)) type(e.key);
    else if (e.key === 'Backspace') type('back');
    else if (signs && e.key === '-') type('−');
    else if (signs && (e.key === ',' || e.key === '.')) type(',');
    else if (state.slots.length > 1 && (e.key === '/' || e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp')) type('tab');
    else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button:not(#number-pad button)'))) submit();
    else return;
    e.preventDefault();
  });

  // === Checking ===
  submitBtn.addEventListener('click', submit);
  nextBtn.addEventListener('click', () => { Sound.tap(); nextTask(); });

  function submit() {
    if (state.phase !== 'task') return;
    cancel(readTimer);
    closeMenu();
    if (state.slots.some(s => !s.text)) {
      if (state.slots.length > 1 && state.slots.some(s => s.text)) { state.active = state.slots.findIndex(s => !s.text); renderSlots(); say(`Jetzt fehlt noch ${SLOT_NAMES[state.task.kind][state.active]}.`); }
      return;
    }
    if (MathGen.check(state.task, entries())) { solved(); return; }
    // Never call an answer wrong that may only have been read wrongly
    if (!state.confirming && state.slots.some(s => !s.typed && !s.sure)) {
      say(`Ich bin nicht sicher. Hast du ${reading()} geschrieben?`);
      buttons({ submit: 'Ja, stimmt', second: ['Nein', () => {
        Tafel.clear(true, true);
        Sound.wipe();
        state.slots = state.slots.map(emptySlot);
        renderSlots();
        buttons({ second: tipButton() });
        say('Kein Problem. Schreib es noch einmal, schön groß!');
      }] });
      state.confirming = true;
      return;
    }
    missed();
  }

  function missed() {
    const t = state.task, tried = reading(), e = entries();
    state.attempts++;
    Rewards.missed();
    state.row = 0;
    Sound.tryAgain();
    mood('think', 2500);
    if (state.attempts >= (settings.mode === 'zeit' ? 2 : 3)) { showSolution(); return; }
    state.tipped = true;
    let text = `${tried} stimmt noch nicht.`;
    if (t.kind === 'rest' && Number(e[0]) === t.answers[0]) text = 'Das Ergebnis stimmt. Schau dir den Rest noch einmal an.';
    const first = state.attempts > 1 && t.steps.length > 1 ? [t.steps[0]] : [];
    say(`${text} ${first.length ? 'So fängst du an:' : t.hint}`, first);
    setHelp(Help.picture(t.help));
    Tafel.clear(true, true);
    state.slots = state.slots.map(emptySlot);
    renderSlots();
    buttons({ second: tipButton() });
  }

  $('tool-tip').addEventListener('click', () => {
    if (state.phase !== 'task') return;
    Sound.tap();
    state.tipped = true;
    mood('cast', 1400);
    say(state.task.hint);
    setHelp(Help.picture(state.task.help));
    buttons({ submit: state.slots.every(s => s.text) ? 'Prüfen' : '', second: tipButton() });
  });

  function showSolution() {
    const t = state.task;
    cancel(readTimer);
    closeMenu();
    state.phase = 'solution';
    state.done++;
    state.row = 0;
    state.slips++;
    changeLevel();
    state.again.push({ task: t, at: state.done + 3 });
    renderQuestion(true);
    say(t.steps.length ? 'So geht es:' : 'So sieht die Lösung aus. Schau sie dir in Ruhe an.', t.steps);
    setHelp(t.steps.length > 2 || (t.steps.length && t.kind !== 'zahl') ? '' : Help.picture(t.help));
    gameScreen.classList.add('with-help', 'solution');
    Tafel.clear(true);
    buttons({ next: true });
    nextBtn.focus({ preventScroll: true });
  }

  function solved() {
    if (state.phase !== 'task') return;
    const firstTry = state.attempts === 0;
    state.phase = 'solved';
    closeMenu();
    state.done++;
    state.right++;
    const { bonus, streak } = Rewards.solved(firstTry);
    if (firstTry) { state.row++; state.slips = 0; } else { state.row = 0; state.slips++; }
    changeLevel();
    const found = Rewards.addStar();
    if (settings.mode === 'punkte') saveRecord();
    renderQuestion(true);
    buttons({});
    Sound.right(streak);
    mood('happy', 1500);
    const round = state.right % 10 === 0;
    say(round ? `${state.right} Aufgaben geschafft! Weiter so!` : bonus ? `${streak} richtig in einer Reihe! ${settings.mode === 'uebung' ? 'Stark!' : `+${bonus} Punkte extra!`}` : pick(PRAISE));
    Tafel.sparkle(0.5, 0.5, round || bonus ? 60 : 26);
    flyStar();
    later(() => Tafel.clear(true), 350);
    const fast = settings.mode === 'zeit';
    if (found.length && !fast) later(() => showUnlocked(found[0]), 1300);
    else {
      state.unlocked.push(...found);
      later(nextTask, fast ? 950 : 1500);
    }
  }

  // Four right in a row: a bit harder. Two tasks with mistakes: a bit easier.
  function changeLevel() {
    if (settings.grade === 0) return;
    const level = Rewards.getLevel(settings.grade);
    if (state.row >= 4 && level < 2) { Rewards.setLevel(settings.grade, level + 1); state.row = 0; announce = 'Das kannst du gut! Jetzt wird es etwas schwerer.'; }
    else if (state.slips >= 2 && level > 0) { Rewards.setLevel(settings.grade, level - 1); state.slips = 0; }
  }

  function flyStar() {
    const to = $('star-display').querySelector('.icon').getBoundingClientRect();
    const from = (taskDisplay.querySelector('.slot') || taskDisplay).getBoundingClientRect();
    const arrive = () => { updateHeader(); [$('star-display'), scoreDisplay].forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { arrive(); return; }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon fly');
    svg.innerHTML = '<use href="#i-star"/>';
    svg.style.transform = `translate(${from.left + from.width / 2 - 17}px, ${from.top + from.height / 2 - 17}px) scale(1.5)`;
    document.body.append(svg);
    svg.getBoundingClientRect();
    svg.style.transform = `translate(${to.left}px, ${to.top}px) scale(.7) rotate(200deg)`;
    setTimeout(() => { svg.remove(); if (state.phase !== 'off') arrive(); }, 700);
  }

  // === Cards ===
  function showCard({ title, text, main, second, art, figure }) {
    $('card-title').textContent = title;
    const box = $('card-text');
    box.textContent = '';
    [].concat(text).forEach(line => {
      const large = typeof line === 'object';
      const el = document.createElement(large ? 'big' : 'div');
      el.textContent = large ? line.big : line;
      box.append(el);
    });
    $('card-art').innerHTML = art ? Pictures.single(art) : figure ? `<svg class="kreidi happy" viewBox="0 0 120 170" aria-hidden="true">${$('kreidi').innerHTML}</svg>` : '';
    [['card-main', main], ['card-second', second]].forEach(([id, b]) => {
      show($(id), !!b);
      if (b) { $(id).textContent = b[0]; $(id).onclick = () => { Sound.tap(); b[1](); }; }
    });
    show($('card'), true);
    $('ledge').inert = true;
    $('card-main').focus({ preventScroll: true });
  }
  function hideCard() { show($('card'), false); $('ledge').inert = false; }

  function showUnlocked(picture) {
    if (state.phase === 'off') return;
    Sound.unlock();
    showCard({ title: 'Neu auf deiner Tafel!', text: `Kreidi hat für dich gemalt: ${picture.name}.`, art: picture, main: ['Weiter', () => { hideCard(); nextTask(); }] });
  }

  function saveRecord() {
    const score = Rewards.getScore();
    if (score > state.record) {
      state.record = score;
      state.newRecord = true;
      Rewards.saveHighscore(recordKey(), score);
    }
  }

  function endTime() {
    clearInterval(clock);
    clock = null;
    timers.forEach(clearTimeout);
    timers.clear();
    closeMenu();
    state.phase = 'over';
    saveRecord();
    Sound.end();
    showResult(true);
  }

  function showResult(over) {
    const fresh = state.unlocked[0], score = Rewards.getScore();
    const text = [{ big: `${score} Punkte` }, `${count(state.right, 'Aufgabe', 'Aufgaben')} richtig gelöst`];
    if (state.newRecord) text.push('Das ist ein neuer Rekord!');
    else if (state.record) text.push(`Dein Rekord: ${state.record} Punkte`);
    if (fresh) text.push(`Neu auf deinem Tafelbild: ${state.unlocked.map(p => p.name).join(' und ')}`);
    const home = () => { hideCard(); goHome(); };
    showCard({
      title: over ? 'Zeit vorbei!' : 'Gut gerechnet!', text, art: fresh, figure: true,
      main: over ? ['Noch einmal', () => { hideCard(); stopGame(); startGame(); }] : ['Weiterrechnen', hideCard],
      second: ['Zum Start', home],
    });
  }

  // === Tools ===
  function chooseTool(btn) {
    all('.tool-btn.stick, #tool-eraser').forEach(b => { const on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    if (btn.dataset.color) Tafel.setColor(btn.dataset.color); else Tafel.setTool('eraser');
    $('tafel-canvas').classList.toggle('erasing', btn.id === 'tool-eraser');
  }
  all('.stick, #tool-eraser').forEach(btn => btn.addEventListener('click', () => {
    Sound.tap();
    chooseTool(btn);
    if (settings.pad && state.phase === 'task') $('tool-pad').click();
  }));

  $('tool-clear').addEventListener('click', () => {
    if (state.phase !== 'task' && state.phase !== 'paint') return;
    Sound.wipe();
    Tafel.clear(true);
    cancel(readTimer);
    chooseTool($('tool-chalk'));
    if (state.phase === 'paint') return;
    state.slots = state.slots.map(emptySlot);
    renderSlots();
    buttons({ second: tipButton() });
    hintWhere();
  });

  $('tool-magic').addEventListener('click', () => {
    if (state.phase !== 'paint') return;
    if (Tafel.startDance(() => { if (state.phase === 'paint') say('Male weiter oder zaubere noch einmal!'); })) {
      Sound.unlock();
      mood('cast', 3500);
      say('Abrakadabra! Dein Bild tanzt!');
    } else say('Male zuerst etwas, dann kann ich zaubern.');
  });
});
