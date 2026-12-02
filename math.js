/*
 * Liczby: zadania matematyczne generowane na bieżąco (tryb „🔢 Liczby”).
 * Zegar: odczytywanie godziny z tarczy – dziecko wpisuje cyfry, dwukropek wstawia się sam.
 *
 * Każda kategoria:
 *   op      – działanie: '+', '−', '×', 'miss' (brakująca liczba: 3 + ? = 7) albo 'clock' (zegar)
 *   levels  – poziomy trudności: id, nazwa, ikona, przykład pokazywany w menu,
 *             gen – funkcja losująca parę liczb [a, b] (wynik nigdy nie jest ujemny)
 *
 * Zadanie to zwykłe „słowo” do napisania: pl/en = wynik, więc gra pisze go cyfra po cyfrze.
 */
(() => {
  const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  // draw pairs until one fits the rule
  const draw = (gen, ok) => { for (;;) { const p = gen(); if (ok(p)) return p; } };

  // sums for addition and the missing number (both numbers ≥ 1)
  const SUM_TO_10 = () => draw(() => [rnd(1, 9), rnd(1, 9)], ([a, b]) => a + b <= 10);
  const SUM_TO_20 = () => draw(() => [rnd(1, 19), rnd(1, 19)], ([a, b]) => a + b > 10 && a + b <= 20);
  const SUM_TO_100 = () => draw(() => [rnd(2, 98), rnd(2, 98)], ([a, b]) => a + b > 20 && a + b <= 100);

  window.MATH_CATEGORIES = [
    {
      id: 'add', name: 'Dodawanie', tableName: 'Tabliczka dodawania', icon: '➕', kind: 'math', op: '+',
      levels: [
        { id: 1, name: 'do 10', icon: '🐣', example: '3 + 4', gen: SUM_TO_10 },
        { id: 2, name: 'do 20', icon: '🐥', example: '8 + 5', gen: SUM_TO_20 },
        { id: 3, name: 'do 100', icon: '🦅', example: '34 + 25', gen: SUM_TO_100 },
      ],
    },
    {
      // a + b = c with one addend hidden: the bridge between adding and subtracting
      id: 'miss', name: 'Brakująca liczba', tableName: 'Tabliczka brakującej liczby', icon: '🧩', kind: 'math', op: 'miss',
      levels: [
        { id: 1, name: 'do 10', icon: '🐣', example: '3 + ? = 7', gen: SUM_TO_10 },
        { id: 2, name: 'do 20', icon: '🐥', example: '8 + ? = 13', gen: SUM_TO_20 },
        { id: 3, name: 'do 100', icon: '🦅', example: '25 + ? = 60', gen: SUM_TO_100 },
      ],
    },
    {
      id: 'sub', name: 'Odejmowanie', tableName: 'Tabliczka odejmowania', icon: '➖', kind: 'math', op: '−',
      levels: [
        { id: 1, name: 'do 10', icon: '🐣', example: '9 − 4', gen: () => { const a = rnd(2, 10); return [a, rnd(1, a)]; } },
        { id: 2, name: 'do 20', icon: '🐥', example: '15 − 7', gen: () => { const a = rnd(11, 20); return [a, rnd(2, a)]; } },
        { id: 3, name: 'do 100', icon: '🦅', example: '63 − 28', gen: () => { const a = rnd(21, 100); return [a, rnd(2, a)]; } },
      ],
    },
    {
      id: 'mul', name: 'Mnożenie', tableName: 'Tabliczka mnożenia', icon: '✖️', kind: 'math', op: '×',
      levels: [
        { id: 1, name: 'do 5 × 5', icon: '🐣', example: '3 × 4', gen: () => [rnd(1, 5), rnd(1, 5)] },
        { id: 2, name: 'do 10 × 10', icon: '🦅', example: '7 × 8', gen: () => draw(() => [rnd(2, 10), rnd(2, 10)], ([a, b]) => a > 5 || b > 5) },
      ],
    },
    {
      // reading an analog clock: a = hour (1–12), b = minutes; the child types the digits, the colon fills in by itself
      id: 'clock', name: 'Zegar', tableName: 'Godziny na zegarze', icon: '🕐', kind: 'math', op: 'clock',
      levels: [
        { id: 1, name: 'Pełne godziny', icon: '🐣', example: '3:00', gen: () => [rnd(1, 12), 0] },
        { id: 2, name: 'I wpół do', icon: '🐥', example: '3:30', gen: () => [rnd(1, 12), 30 * rnd(0, 1)] },
        { id: 3, name: 'Kwadranse', icon: '🦉', example: '3:15', gen: () => [rnd(1, 12), 15 * rnd(0, 3)] },
        { id: 4, name: 'Co 5 minut', icon: '🦅', example: '3:25', gen: () => [rnd(1, 12), 5 * rnd(0, 11)] },
      ],
    },
  ];

  // the clock emoji closest to the time: 🕐–🕛 full hours, 🕜–🕧 half past
  const clockEmoji = (h, m) => m < 15 ? String.fromCodePoint(0x1F550 + h - 1)
    : m < 45 ? String.fromCodePoint(0x1F55C + h - 1) : String.fromCodePoint(0x1F550 + h % 12);

  const RESULT = {
    '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b,
    clock: (h, m) => `${h}:${String(m).padStart(2, '0')}`,
  };

  // n tasks for one round, without repeating the same task (unless the level has too few).
  // opts.weight(a, b) – how much more often a task should come up (default 1 = all equal);
  // opts.tough(a, b) + opts.maxTough – at most that many "tough" tasks in one round.
  window.makeMathTasks = (cat, levelId, n, opts = {}) => {
    const level = cat.levels.find(l => l.id === levelId) || cat.levels[0];
    const weight = opts.weight || (() => 1), tough = opts.tough || (() => false);
    const maxTough = opts.maxTough === undefined ? n : opts.maxTough;
    // the tasks this level can give (small levels: all of them; big ones: a good sample)
    const cands = new Map();
    for (let i = 0; i < 400; i++) { const [a, b] = level.gen(); cands.set(`${a} ${cat.op} ${b}`, [a, b]); }
    let pool = [...cands.values()].map(([a, b]) => ({ a, b, w: weight(a, b), t: tough(a, b) }));
    const picked = [];
    let toughCount = 0;
    while (picked.length < n && pool.length) {
      let allowed = toughCount < maxTough ? pool : pool.filter(c => !c.t);
      if (!allowed.length) allowed = pool; // only tough ones left: better than a short round
      let r = Math.random() * allowed.reduce((s, c) => s + c.w, 0), c = allowed[0];
      for (const x of allowed) { r -= x.w; if (r < 0) { c = x; break; } }
      picked.push(c);
      if (c.t) toughCount++;
      pool = pool.filter(x => x !== c);
    }
    // level with fewer different tasks than the round: repeat some
    while (picked.length < n && picked.length) picked.push(picked[Math.floor(Math.random() * picked.length)]);
    for (let i = picked.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [picked[i], picked[j]] = [picked[j], picked[i]]; }
    return picked.map(({ a, b }) => {
      if (cat.op === 'miss') {
        // which number is hidden: more often the second one (3 + ? = 7 is the easier form)
        const gap = Math.random() < 0.35 ? 'a' : 'b', ans = String(gap === 'a' ? a : b);
        const q = gap === 'a' ? `? + ${b} = ${a + b}` : `${a} + ? = ${a + b}`;
        return { pl: ans, en: ans, math: true, op: 'miss', a, b, gap, q, e: cat.icon };
      }
      const ans = String(RESULT[cat.op](a, b));
      const q = cat.op === 'clock' ? ans : `${a} ${cat.op} ${b}`;
      return { pl: ans, en: ans, math: true, op: cat.op, a, b, q, e: cat.op === 'clock' ? clockEmoji(a, b) : cat.icon };
    });
  };
})();
