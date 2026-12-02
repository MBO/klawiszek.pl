/*
 * Liczby: zadania matematyczne generowane na bieżąco (tryb „🔢 Liczby”).
 * Zegar: odczytywanie godziny z tarczy – dziecko wpisuje cyfry, dwukropek wstawia się sam.
 *
 * Każda kategoria:
 *   op      – działanie: '+', '−', '×', 'miss' (brakująca liczba: 3 + ? = 7), 'clock' (zegar) albo 'money' (liczenie pieniędzy)
 *   levels  – poziomy trudności: id, nazwa, ikona, przykład pokazywany w menu,
 *             gen – funkcja losująca parę liczb [a, b] (wynik nigdy nie jest ujemny)
 *
 * Zadanie to zwykłe „słowo” do napisania: pl/en = wynik, więc gra pisze go cyfra po cyfrze.
 */
(() => {
  const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  // draw pairs until one fits the rule
  const draw = (gen, ok) => { for (;;) { const p = gen(); if (ok(p)) return p; } };

  // Polish money in grosze: coins 1 gr – 5 zł, notes 10 – 500 zł
  const GR = [1, 2, 5, 10, 20, 50], ZL = [100, 200, 500], NOTES = [1000, 2000, 5000, 10000, 20000, 50000];
  const sum = list => list.reduce((s, v) => s + v, 0);
  const pickN = (list, lo, hi) => Array.from({ length: rnd(lo, hi) }, () => list[rnd(0, list.length - 1)]);
  const grUnder100 = c => sum(c.filter(v => v < 100)) < 100;
  const under1000 = c => sum(c) < 100000; // totals stay below 1000 zł (read aloud as words)
  // "1 zł 11 gr", "35 zł", "17 gr"
  const moneyText = total => {
    const zl = Math.floor(total / 100), gr = total % 100;
    return [zl ? `${zl} zł` : '', gr ? `${gr} gr` : ''].filter(Boolean).join(' ');
  };
  window.moneyText = moneyText;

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
    {
      // counting money: coins and notes are shown, the child types the total; "zł" and "gr" fill in by themselves.
      // Values are in grosze. Grosze never add up to a whole złoty, so there is nothing to carry.
      id: 'money', name: 'Pieniądze', tableName: 'Skarbonka', icon: '💰', kind: 'math', op: 'money',
      levels: [
        { id: 1, name: 'Grosze', icon: '🐣', example: '5 gr + 2 gr', gen: () => draw(() => pickN(GR, 2, 4), c => sum(c) < 100) },
        { id: 2, name: 'Złotówki', icon: '🐥', example: '2 zł + 1 zł', gen: () => pickN(ZL, 2, 5) },
        { id: 3, name: 'Złote i grosze', icon: '🦉', example: '1 zł + 5 gr', gen: () => draw(() => [...pickN(ZL, 1, 3), ...pickN(GR, 1, 3)], grUnder100) },
        { id: 4, name: 'Banknoty', icon: '🦁', example: '20 zł + 10 zł', gen: () => draw(() => [...pickN(NOTES, 1, 3), ...pickN(ZL, 0, 2)], under1000) },
        { id: 5, name: 'Wszystko', icon: '🦅', example: '50 zł + 2 zł + 5 gr', gen: () => draw(() => [...pickN(NOTES, 1, 2), ...pickN(ZL, 1, 2), ...pickN(GR, 1, 3)], c => grUnder100(c) && under1000(c)) },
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
    if (cat.op === 'money') {
      // a handful of coins/notes; the same set of coins only once per round
      const out = [], seen = new Set();
      for (let i = 0; out.length < n && i < n * 80; i++) {
        const coins = level.gen(), key = coins.slice().sort((x, y) => y - x).join(',');
        if (seen.has(key) && i < n * 60) continue;
        seen.add(key);
        const total = sum(coins), ans = moneyText(total);
        out.push({ pl: ans, en: ans, math: true, op: 'money', coins, a: Math.floor(total / 100), b: total % 100, q: ans, e: '💰' });
      }
      return out;
    }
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
