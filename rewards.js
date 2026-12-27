/* Points, series, records and the stars that a child keeps. */
(function () {
  const PROGRESS = 'zaubertafel_fortschritt';
  let score = 0, streak = 0;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* no storage */ }
  }

  // { stars, levels: { grade: 0-2 } }
  function progress() {
    const p = read(PROGRESS) || {};
    const stars = Number.isFinite(p.stars) && p.stars > 0 ? Math.floor(p.stars) : 0;
    return { stars, levels: p.levels && typeof p.levels === 'object' ? p.levels : {} };
  }

  window.Rewards = {
    reset() { score = 0; streak = 0; },
    // A solved task: 10 points, and a bonus for a series
    solved(firstTry) {
      streak = firstTry ? streak + 1 : 0;
      const bonus = !firstTry ? 0 : streak === 10 ? 20 : streak === 5 ? 10 : streak === 3 ? 5 : 0;
      score += 10 + bonus;
      return { points: 10 + bonus, bonus, streak };
    },
    missed() { streak = 0; },
    getScore: () => score,
    getStreak: () => streak,
    getStars: () => progress().stars,
    // Returns the drawings that were unlocked by this star
    addStar() {
      const p = progress(), before = p.stars;
      p.stars++;
      write(PROGRESS, p);
      return Pictures.unlockedBetween(before, p.stars);
    },
    getLevel(grade) {
      const l = progress().levels[grade];
      return [0, 1, 2].includes(l) ? l : 0;
    },
    setLevel(grade, level) {
      const p = progress();
      p.levels[grade] = Math.min(2, Math.max(0, level));
      write(PROGRESS, p);
    },
    saveHighscore: write,
    getHighscore(key) {
      const v = read(key);
      return Number.isFinite(v) && v > 0 ? v : 0;
    },
  };
})();
