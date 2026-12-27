/* All sounds are made by the browser, there are no audio files. */
(function () {
  const KEY = 'zaubertafel_ton';
  let ac = null, out = null, on = true, scratch = null, noise = null;
  try { on = localStorage.getItem(KEY) !== 'aus'; } catch (e) { /* no storage */ }

  // Browsers only allow sound after a tap
  function ready() {
    if (!on) return false;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }

  function tone(freq, at, length, volume = 0.2, type = 'sine') {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + length + 0.05);
  }

  function rush(freq, length, volume, q = 0.8) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = noise; s.loop = true;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + length * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t); s.stop(t + length + 0.05);
  }

  // Chalk on the board: louder with faster strokes
  function writeStart() {
    if (!ready() || scratch) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true;
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.1;
    g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(out);
    s.start();
    scratch = { s, f, g };
    tone(190, 0, 0.05, 0.08, 'triangle');
  }
  function writeMove(speed) {
    if (!scratch) return;
    const t = ac.currentTime;
    scratch.g.gain.cancelScheduledValues(t);
    scratch.g.gain.setTargetAtTime(Math.min(0.11, 0.02 + speed * 0.05), t, 0.02);
    scratch.g.gain.setTargetAtTime(0, t + 0.07, 0.03);
    scratch.f.frequency.setTargetAtTime(2200 + speed * 700, t, 0.03);
  }
  function writeEnd() {
    if (!scratch) return;
    const { s, g } = scratch;
    scratch = null;
    g.gain.setTargetAtTime(0, ac.currentTime, 0.02);
    s.stop(ac.currentTime + 0.15);
  }

  const play = fn => (...args) => { if (ready()) fn(...args); };
  window.Sound = {
    writeStart, writeMove, writeEnd,
    tap: play(() => tone(520, 0, 0.07, 0.09, 'triangle')),
    read: play(() => tone(880, 0, 0.09, 0.06)),
    wipe: play(() => rush(700, 0.45, 0.13)),
    right: play((streak = 0) => { const up = Math.pow(1.06, Math.min(streak, 6)); [523, 659, 784, 1047].forEach((f, i) => tone(f * up, i * 0.07, 0.35, 0.14)); }),
    tryAgain: play(() => { tone(392, 0, 0.2, 0.1); tone(349, 0.13, 0.3, 0.1); }),
    unlock: play(() => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, 0.6, 0.12))),
    tick: play(() => tone(700, 0, 0.05, 0.07, 'triangle')),
    end: play(() => [784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.4, 0.13))),
    isOn: () => on,
    toggle() {
      on = !on;
      if (!on) writeEnd();
      try { localStorage.setItem(KEY, on ? 'an' : 'aus'); } catch (e) { /* no storage */ }
      return on;
    },
  };
})();
