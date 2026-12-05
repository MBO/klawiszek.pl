/* Żółwik Klawiszek – calm touch-typing game for kids. No timers, no pressure. */
(() => {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  // The save is shared with other games on klawiszek.pl (see klawiszek.js). This game's part:
  //   games.zolwik = { custom: '…', players: { id: progress } }, where progress has the shape of PROFILE_DEFAULTS.
  // New fields only need a default there; a change in meaning needs a new version in klawiszek.js.
  const GAME = 'zolwik';
  // how the keyboard types (Polish letters, symbols, Mac or PC) is shared by all games: keys.js
  const { DIACRITICS, HAS_DIACRITIC, SYMBOL_CODES, SHIFT_SYMBOLS, IGNORE, TOUCH, APPLE, isLetter } = window.KlawiszekKeys;
  const AVATARS = ['🐱', '🐶', '🦊', '🐼', '🐸', '🦄', '🐯', '🐰', '🐨', '🦁', '🐧', '🐙', '🐝', '🦖', '🐬', '🦉'];

  // ---------------------------------------------------------------- storage (one profile per child)
  const PROFILE_DEFAULTS = {
    stars: 0, collected: {},
    lang: 'pl', category: 'animals', level: 1, polish: false, roundLen: 10,
    guess: false, // "🤔 Zgaduję": only the picture, the child recalls the word (chosen in the menu)
    mode: 'words', mathCategory: 'numbers', mathLevel: 1, // mode: words (letters) | math (numbers)
    mathFacts: {}, // 'mul:3:4' -> mistakes on the last try (0, 1, or 2 = needed the hint): fills the number tables
    notebook: '', notebookSize: 1, // "Zeszyt": the child's own free text and its font size (0.6–1.6)
    settings: {
      keyboard: 'always',     // always | error | hidden
      fingerColors: true, hands: true, sound: true, speak: true,
      upper: false, translation: true, breakMin: 20, showSpeed: false,
      requireShift: false,
      kbLayout: 'auto',       // auto | pc | mac – which keyboard is drawn and named in the hints
      voice: { pl: '', en: '' }, // voice name chosen by the parent; '' = automatic
    },
    stats: { words: 0, keys: 0, errors: 0, perChar: {}, ms: 0, chars: 0, days: {}, math: {}, mathRecent: {}, piggy: 0 },
    // math: { add: { ok, err }, ... }; mathRecent: { 'add:1': [1, 0, 1, ...] } last 20 tasks of a level, 1 = solved without the hint
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const newProfile = () => clone(PROFILE_DEFAULTS);
  // a saved profile with defaults for any field it doesn't have yet
  function withDefaults(p) {
    const base = newProfile();
    const out = Object.assign(base, p, {
      settings: Object.assign(base.settings, p.settings),
      stats: Object.assign(base.stats, p.stats),
    });
    // guessing used to be a parent setting; now the child picks it in the menu
    if ('guess' in out.settings) { if (p.guess === undefined) out.guess = !!out.settings.guess; delete out.settings.guess; }
    return out;
  }
  // the shared save with this game's part filled in: every player (also one created in another game) gets progress here
  function loadStore() {
    const s = window.Klawiszek.load();
    const g = s.games[GAME] = Object.assign({ custom: '', players: {} }, s.games[GAME]);
    Object.keys(g.players).forEach(id => { if (!s.players[id]) delete g.players[id]; });
    Object.keys(s.players).forEach(id => { g.players[id] = withDefaults(g.players[id] || {}); });
    return s;
  }
  let store = loadStore();
  const game = () => store.games[GAME];
  const player = () => store.players[store.current]; // name and avatar
  const progressOf = id => game().players[id];
  let data = store.current ? progressOf(store.current) : newProfile();
  function save() { window.Klawiszek.save(store); }

  // ---------------------------------------------------------------- categories
  function customCategory() {
    const items = game().custom.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [pl, en, e] = l.split(';').map(s => (s || '').trim());
      const it = { e: e || '⭐' };
      if (pl) it.pl = pl.toLowerCase();
      if (en) it.en = en.toLowerCase();
      return it;
    }).filter(it => it.pl || it.en);
    return { id: 'custom', name: 'Moje słowa', icon: '⭐', tiers: [4, 6], items };
  }
  function allCategories() {
    const c = customCategory();
    return c.items.length ? [...window.CATEGORIES, c] : window.CATEGORIES;
  }
  const catById = id => allCategories().find(c => c.id === id) || window.CATEGORIES[0];
  const itemKey = (cat, it) => cat.id + ':' + (it.pl || it.en);

  // Two modes share one menu: letters (words) and numbers (Cyfry + math). Each remembers its own category and level.
  const isMath = () => data.mode === 'math';
  function modeCategories() {
    if (isMath()) return [...window.CATEGORIES.filter(c => c.kind === 'digits'), ...window.MATH_CATEGORIES];
    return allCategories().filter(c => c.kind !== 'digits');
  }
  const curCatId = () => isMath() ? data.mathCategory : data.category;
  const curLevel = () => isMath() ? data.mathLevel : data.level;
  const setCat = id => { if (isMath()) data.mathCategory = id; else data.category = id; };
  const setLevel = id => { if (isMath()) data.mathLevel = id; else data.level = id; };
  const currentCat = () => { const cats = modeCategories(); return cats.find(c => c.id === curCatId()) || cats[0]; };
  const isMathCat = cat => cat.kind === 'math';

  const LEVELS = [
    { id: 1, name: 'Krótkie', icon: '🐣' },
    { id: 2, name: 'Średnie', icon: '🐥' },
    { id: 3, name: 'Długie', icon: '🦅' },
    { id: 4, name: 'Wszystko', icon: '🎲' },
    { id: 5, ordered: true }, // only for categories with `order` (name and icon come from the category)
  ];
  const ALL = 4, ORDERED = 5;
  function tierOf(cat, text) {
    const len = cat.kind === 'sentence' ? text.length : text.replace(/ /g, '').length;
    if (len <= cat.tiers[0]) return 1;
    if (len <= cat.tiers[1]) return 2;
    return 3;
  }
  // polish: include words with Polish letters (ą ć ę ł ń ó ś ź ż); the ordered list ignores it
  function pool(cat, level, lang, polish) {
    if (level === ORDERED) {
      if (!cat.order) return [];
      return cat.order.map(pl => cat.items.find(it => it.pl === pl)).filter(it => it && it[lang]);
    }
    return cat.items.filter(it => {
      const t = it[lang];
      if (!t) return false;
      const d = HAS_DIACRITIC.test(t);
      if (d && !polish) return false;
      return level === ALL || tierOf(cat, t) === level;
    });
  }

  // ---------------------------------------------------------------- keyboard model
  const ROWS = [
    [['Backquote', '`'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0'], ['Minus', '-'], ['Equal', '='], ['Backspace', '⌫', 2]],
    [['Tab', 'Tab', 1.5], ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'], ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
    [['CapsLock', 'Caps', 1.8], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter', 2.2]],
    [['ShiftLeft', 'Shift', 2.3], ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'], ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'Shift', 2.7]],
    [['ControlLeft', 'Ctrl', 1.5], ['MetaLeft', '⊞', 1.2], ['AltLeft', 'Alt', 1.3], ['Space', 'spacja', 6.7], ['AltRight', 'AltGr', 1.8], ['ControlRight', 'Ctrl', 1.5]],
  ];
  // Mac: fn, control, option, command around the space bar; Enter is "return"
  const MAC_BOTTOM = [['Fn', 'fn', 1.1], ['ControlLeft', 'control', 1.4], ['AltLeft', '⌥ option', 1.5], ['MetaLeft', '⌘ cmd', 1.7], ['Space', 'spacja', 5.2], ['MetaRight', '⌘ cmd', 1.7], ['AltRight', '⌥ option', 1.5]];
  const rowsFor = mac => mac ? [ROWS[0], ROWS[1], ROWS[2].map(k => k[0] === 'Enter' ? ['Enter', 'return', 2.2] : k), ROWS[3], MAC_BOTTOM] : ROWS;
  const FINGER = {};
  const assign = (f, codes) => codes.split(' ').forEach(c => { FINGER[c] = f; });
  // ⌘ keys are pressed with the thumbs on a Mac; the Windows key with the little finger
  const setLayoutFingers = mac => { FINGER.MetaLeft = mac ? 'L1' : 'L5'; FINGER.MetaRight = 'R1'; FINGER.Fn = 'L5'; };
  assign('L5', 'Backquote Digit1 Tab KeyQ CapsLock KeyA ShiftLeft KeyZ ControlLeft MetaLeft');
  assign('L4', 'Digit2 KeyW KeyS KeyX');
  assign('L3', 'Digit3 KeyE KeyD KeyC');
  assign('L2', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB');
  assign('R2', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM');
  assign('R3', 'Digit8 KeyI KeyK Comma');
  assign('R4', 'Digit9 KeyO KeyL Period');
  assign('R5', 'Digit0 Minus Equal Backspace KeyP BracketLeft BracketRight Backslash Semicolon Quote Enter Slash ShiftRight ControlRight');
  assign('L1', 'AltLeft');
  assign('R1', 'Space AltRight');
  const FINGER_NAME = {
    L5: 'mały palec lewej ręki', L4: 'palec serdeczny lewej ręki', L3: 'palec środkowy lewej ręki', L2: 'palec wskazujący lewej ręki', L1: 'kciuk lewej ręki',
    R5: 'mały palec prawej ręki', R4: 'palec serdeczny prawej ręki', R3: 'palec środkowy prawej ręki', R2: 'palec wskazujący prawej ręki', R1: 'kciuk prawej ręki',
  };
  const caseMatters = () => data.settings.requireShift;
  // on a phone or tablet without a mouse the on-screen keyboard is the way to type
  if (TOUCH) document.body.classList.add('touch');
  // Apple devices get the Mac keyboard: ⌘ and ⌥ option keys, Polish letters with the right Option.
  // The parent panel can change it.
  const isMacKb = () => data.settings.kbLayout === 'mac' || (data.settings.kbLayout !== 'pc' && APPLE);
  // the key for Polish letters, as named in the hints (name) and drawn on the keys (key)
  const ALT = () => isMacKb() ? { name: 'prawy Option', key: '⌥ option', sym: '⌥' } : { name: 'prawy Alt', key: 'AltGr', sym: 'AltGr' };

  // What must be pressed to type character c?  -> { code, altgr, shift, base }
  const keyFor = c => window.KlawiszekKeys.keyFor(c, caseMatters());
  const matches = (expected, key) => window.KlawiszekKeys.matches(expected, key, caseMatters());

  // polish: show Polish letters on the AltGr keys; digitsOnly: just the number row 1–0 (numbers mode)
  function buildKeyboard(polish, digitsOnly) {
    const kb = $('#keyboard');
    kb.innerHTML = '';
    kb.classList.toggle('digits-only', !!digitsOnly);
    const alt = {}; Object.entries(DIACRITICS).forEach(([d, b]) => { alt['Key' + b.toUpperCase()] = d; });
    const showAlt = code => alt[code] && polish;
    const mac = isMacKb();
    setLayoutFingers(mac);
    kb.classList.toggle('mac', mac);
    const rows = digitsOnly ? [ROWS[0].filter(([code]) => code.startsWith('Digit'))] : rowsFor(mac);
    rows.forEach(row => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      row.forEach(([code, label, w]) => {
        const k = document.createElement('div');
        k.className = 'key f-' + (FINGER[code] || 'none');
        if (label.length > 1) k.classList.add('mod');
        if (code === 'KeyF' || code === 'KeyJ') k.classList.add('bump');
        k.dataset.code = code;
        k.style.flexGrow = w || 1;
        k.innerHTML = `<span class="lbl">${label}</span>` + (showAlt(code) ? `<span class="alt">${alt[code]}</span>` : '');
        r.appendChild(k);
      });
      kb.appendChild(r);
    });
  }

  // ---------------------------------------------------------------- hands (SVG)
  const HAND_FINGERS = [ // left hand geometry; right hand is mirrored
    { f: 5, x: 6, y: 58, w: 26, h: 72, key: 'A' },
    { f: 4, x: 36, y: 30, w: 28, h: 98, key: 'S' },
    { f: 3, x: 68, y: 16, w: 28, h: 110, key: 'D' },
    { f: 2, x: 100, y: 32, w: 28, h: 96, key: 'F' },
  ];
  function handSVG(side) {
    const W = 170;
    const mx = (x, w) => side === 'L' ? x : W - x - w;
    let s = `<svg viewBox="0 0 ${W} 200" aria-hidden="true">`;
    const bx = side === 'L' ? 122 : W - 122; // thumb base (hidden under the palm), tip points up and outwards
    const rot = side === 'L' ? 38 : -38;
    s += `<rect id="fg-${side}1" class="finger thumb" x="${bx - 15}" y="118" width="30" height="62" rx="15" transform="rotate(${rot} ${bx} 176)"/>`;
    HAND_FINGERS.forEach(fd => {
      s += `<rect id="fg-${side}${fd.f}" class="finger" x="${mx(fd.x, fd.w)}" y="${fd.y}" width="${fd.w}" height="${fd.h}" rx="14"/>`;
    });
    s += `<rect class="palm" x="${mx(4, 128)}" y="104" width="128" height="88" rx="34"/>`;
    HAND_FINGERS.forEach(fd => {
      const key = side === 'L' ? fd.key : ({ A: ';', S: 'L', D: 'K', F: 'J' })[fd.key];
      s += `<text class="fkey" x="${mx(fd.x, fd.w) + fd.w / 2}" y="${fd.y + 22}">${key}</text>`;
    });
    s += `<text class="hand-label" x="${mx(4, 128) + 64}" y="158">${side === 'L' ? 'lewa' : 'prawa'}</text>`;
    return s + '</svg>';
  }
  function buildHands() {
    $('#hand-L').innerHTML = handSVG('L');
    $('#hand-R').innerHTML = handSVG('R');
  }

  // ---------------------------------------------------------------- sound & speech
  let actx = null;
  function tone(freq, dur, type = 'sine', vol = 0.06, delay = 0) {
    if (!data.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime + delay;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* no audio */ }
  }
  const sndOk = () => tone(740, 0.08, 'sine', 0.05);
  const sndOops = () => { tone(300, 0.12, 'triangle', 0.05); tone(250, 0.16, 'triangle', 0.04, 0.09); };
  const sndWord = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.06, i * 0.09));

  // Polish voices guess the grammatical case of digits ("plus 5" -> "pięciu"), so numbers are spelled out for them
  const PL_ONES = ['zero', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć',
    'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście', 'siedemnaście', 'osiemnaście', 'dziewiętnaście'];
  const PL_TENS = ['', '', 'dwadzieścia', 'trzydzieści', 'czterdzieści', 'pięćdziesiąt', 'sześćdziesiąt', 'siedemdziesiąt', 'osiemdziesiąt', 'dziewięćdziesiąt'];
  const PL_HUNDREDS = ['', 'sto', 'dwieście', 'trzysta', 'czterysta', 'pięćset', 'sześćset', 'siedemset', 'osiemset', 'dziewięćset'];
  function plNumber(n) {
    if (n === 1000) return 'tysiąc';
    if (!(n >= 0 && n < 1000)) return String(n);
    if (n < 20) return PL_ONES[n];
    const parts = [PL_HUNDREDS[Math.floor(n / 100)]];
    const rest = n % 100;
    if (rest >= 20) parts.push(PL_TENS[Math.floor(rest / 10)], rest % 10 ? PL_ONES[rest % 10] : '');
    else if (rest) parts.push(PL_ONES[rest]);
    return parts.filter(Boolean).join(' ');
  }

  // Voices: speak only with a voice of the right language. The browser's default voice reading
  // English with Polish pronunciation (or the other way round) sounds wrong, so then we stay quiet.
  const normLang = v => (v.lang || '').toLowerCase().replace('_', '-');
  function voicesFor(lang, ignoreChoice) {
    if (!window.speechSynthesis) return [];
    const pre = lang === 'en' ? 'en' : 'pl', exact = lang === 'en' ? 'en-gb' : 'pl-pl';
    const chosen = ignoreChoice ? '' : data.settings.voice[lang];
    return speechSynthesis.getVoices().filter(v => normLang(v).startsWith(pre))
      // the parent's choice first, then the exact locale, then voices that work offline
      .sort((a, b) => (b.name === chosen) - (a.name === chosen) || (normLang(b) === exact) - (normLang(a) === exact) || b.localService - a.localService);
  }
  let voicesReady = false; // getVoices() is empty until the browser has loaded its voices
  function voicesLoaded() {
    if (!window.speechSynthesis || voicesReady || speechSynthesis.getVoices().length) { voicesReady = true; return Promise.resolve(); }
    return new Promise(r => {
      const t = setTimeout(r, 1500);
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); r(); }, { once: true });
    });
  }
  if (window.speechSynthesis) {
    const onVoices = () => {
      voicesReady = true;
      if (screen === 'menu') renderMenu();
      if (screen === 'parent') renderVoices();
    };
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', onVoices);
    else speechSynthesis.onvoiceschanged = onVoices;
  }

  // Resolves when the voice has finished (or right away when it is off or missing), so the game can wait for it.
  function speak(text, lang, queue, always) {
    if ((!data.settings.speak && !always) || !window.speechSynthesis || !text) return Promise.resolve();
    if (lang !== 'en') text = text.replace(/\d+/g, d => plNumber(+d));
    const sayWith = (list, i) => {
      const v = list[i];
      if (!v) return Promise.resolve(); // no (working) voice for this language
      return new Promise(resolve => {
        // safety net: some browsers never fire onend
        const cap = setTimeout(resolve, Math.min(12000, 2000 + text.length * 120));
        try {
          if (!queue && i === 0) speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.voice = v; u.lang = v.lang; u.rate = 0.85;
          u.onend = () => { clearTimeout(cap); resolve(); };
          u.onerror = e => {
            clearTimeout(cap);
            // stopped on purpose -> done; a broken voice (e.g. an online one while offline) -> try the next one
            if (e && (e.error === 'canceled' || e.error === 'interrupted')) resolve();
            else resolve(sayWith(list, i + 1));
          };
          speak.last = u; // keep a reference: Chrome can drop events of garbage-collected utterances
          speechSynthesis.speak(u);
        } catch (e) { clearTimeout(cap); resolve(); }
      });
    };
    return voicesLoaded().then(() => sayWith(voicesFor(lang), 0));
  }

  // ---------------------------------------------------------------- screens
  let screen = 'menu';
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + id));
    screen = id;
    window.scrollTo(0, 0);
  }
  const toMenu = () => { leaveNotebook(); renderMenu(); show('menu'); };

  // ---------------------------------------------------------------- helpers
  function plural(n, one, few, many) {
    if (n === 1) return one;
    const d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && !(t >= 12 && t <= 14)) ? few : many;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // who is playing and their stars, in one chip: "🐱 Ola · ⭐ 12" (the menu's switcher and the game's top bar)
  const playerChip = () => `<span class="pl-avatar">${player().avatar}</span> <span class="pl-name">${esc(player().name)}</span>`
    + ` <span class="pl-stars"><span class="pl-dot">· </span>⭐ <b>${data.stars}</b></span>`;
  const playerLabel = () => `${player().name}, ${data.stars} ${plural(data.stars, 'gwiazdka', 'gwiazdki', 'gwiazdek')}`;
  const renderGameChip = () => { $('#game-player').innerHTML = playerChip(); };

  // ---------------------------------------------------------------- menu
  function renderMenu() {
    if (!store.current) return;
    const pb = $('#btn-player');
    pb.innerHTML = playerChip() + ' <small>▾</small>';
    pb.setAttribute('aria-label', playerLabel() + ' – zmień gracza');
    const math = isMath();
    $('#hello').innerHTML = `Cześć, <b>${esc(player().name)}</b>! 👋 ${math ? 'Co dziś liczymy?' : 'Co dziś piszemy?'}`;
    $$('#mode-seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === (math ? 'math' : 'words')));
    $('#h-lang').textContent = math ? '1. Po jakiemu czytamy?' : '1. Po jakiemu piszemy?';
    $('#h-level').textContent = math ? '3. Jak trudne?' : '3. Jakie słowa?';
    $('#h-len').textContent = math ? '4. Ile zadań?' : '4. Ile słów?';
    $$('#lang-seg button').forEach(b => b.classList.toggle('on', b.dataset.lang === data.lang));
    // tell when words won't be read aloud because the browser has no voice for this language
    const noVoice = data.settings.speak && window.speechSynthesis && voicesReady && !voicesFor(data.lang).length;
    $('#voice-note').hidden = !noVoice;
    if (noVoice) $('#voice-note').textContent = `🔇 Ta przeglądarka nie ma ${data.lang === 'en' ? 'angielskiego' : 'polskiego'} głosu, więc ${math ? 'zadania' : 'słowa'} nie będą czytane na głos. Jak dodać głos – w panelu „Dla rodzica”.`;
    $$('#len-seg button').forEach(b => b.classList.toggle('on', +b.dataset.len === data.roundLen));

    // categories of this mode that have something to type in this language
    const cats = modeCategories().filter(c => isMathCat(c) || c.items.some(it => it[data.lang]));
    // fall back to the first category when the chosen one has nothing in this language (or "Moje słowa" was emptied)
    if (!cats.some(c => c.id === curCatId())) setCat(cats[0].id);
    const grid = $('#cat-grid');
    grid.innerHTML = '';
    cats.forEach(cat => {
      const b = document.createElement('button');
      b.className = 'cat' + (cat.id === curCatId() ? ' on' : '');
      let prog = '';
      if (hasTable(cat)) {
        const [got, all] = tableProgress(cat);
        prog = `<span class="cat-prog" title="Tabliczka: ${got}/${all}"><span style="width:${Math.round(100 * got / all)}%"></span></span>`;
      } else if (!isMathCat(cat) && cat.kind !== 'sentence') {
        const items = cat.items.filter(it => it[data.lang]);
        const got = items.filter(it => data.collected[itemKey(cat, it)]).length;
        prog = `<span class="cat-prog"><span style="width:${Math.round(100 * got / items.length)}%"></span></span>`;
      }
      b.innerHTML = `<span class="cat-icon">${cat.icon}</span><span class="cat-name">${cat.name}</span>` +
        (cat.desc ? `<span class="cat-desc">${cat.desc}</span>` : '') + prog;
      b.onclick = () => { setCat(cat.id); save(); renderMenu(); };
      grid.appendChild(b);
    });

    const cat = currentCat();
    const row = $('#level-row');
    row.innerHTML = '';
    let firstAvail = null;
    (cat.levels || LEVELS).forEach(l => {
      if (l.ordered && !cat.order) return;
      const n = isMathCat(cat) ? Infinity : pool(cat, l.id, data.lang, data.polish).length;
      if (n && !firstAvail) firstAvail = l.id;
      const b = document.createElement('button');
      b.className = 'level' + (l.id === curLevel() ? ' on' : '');
      b.disabled = n === 0;
      let small;
      if (isMathCat(cat)) small = 'np. ' + esc(l.example);
      else {
        const unit = cat.kind === 'sentence' ? plural(n, 'zdanie', 'zdania', 'zdań') : plural(n, 'słowo', 'słowa', 'słów');
        small = `${n} ${unit}${l.ordered ? ', cała lista' : ''}`;
      }
      const name = l.ordered ? cat.orderName || 'Po kolei' : l.name, icon = l.ordered ? cat.orderIcon || '🔢' : l.icon;
      b.innerHTML = `<span class="lv-icon">${icon}</span><span>${name}</span><small>${small}</small>`;
      b.onclick = () => { setLevel(l.id); save(); renderMenu(); };
      row.appendChild(b);
    });
    // Polish letters switch: English words and numbers have none, so it is only shown for Polish words
    $('#polish-seg').classList.toggle('hidden', data.lang !== 'pl' || math);
    $$('#polish-seg button').forEach(b => b.classList.toggle('on', (b.dataset.polish === '1') === !!data.polish));
    $('#guess-seg').classList.toggle('hidden', !canGuess(cat));
    $$('#guess-seg button').forEach(b => b.classList.toggle('on', (b.dataset.guess === '1') === !!data.guess));
    const playable = isMathCat(cat) ? cat.levels.some(l => l.id === curLevel()) : pool(cat, curLevel(), data.lang, data.polish).length > 0;
    // fewer words than the round length: say the round will be shorter (each word comes once)
    const have = isMathCat(cat) || curLevel() === ORDERED ? Infinity : pool(cat, curLevel(), data.lang, data.polish).length;
    const short = have > 0 && have < data.roundLen;
    $('#len-note').hidden = !short;
    if (short) $('#len-note').textContent = `Tu ${have === 1 ? 'jest' : have < 5 ? 'są' : 'jest'} ${have} ${cat.kind === 'sentence' ? plural(have, 'zdanie', 'zdania', 'zdań') : plural(have, 'słowo', 'słowa', 'słów')} – każde będzie raz.`;
    $('#btn-start').disabled = !playable && !firstAvail;
    if (!playable && firstAvail) { setLevel(firstAvail); save(); renderMenu(); }
  }

  $('#mode-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.mode = b.dataset.mode; save(); renderMenu(); };
  $('#lang-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.lang = b.dataset.lang; save(); renderMenu(); };
  $('#polish-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.polish = b.dataset.polish === '1'; save(); renderMenu(); };
  $('#guess-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.guess = b.dataset.guess === '1'; save(); renderMenu(); };
  // guessing needs a picture to guess from: not for sentences, and numbers hide the answer anyway
  const canGuess = cat => !isMathCat(cat) && cat.kind !== 'sentence' && !isMath();
  $('#len-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.roundLen = +b.dataset.len; save(); renderMenu(); };
  $('#btn-start').onclick = () => startRound();
  $('#btn-album').onclick = openAlbum;
  $('#btn-notebook').onclick = () => openNotebook();
  $('#btn-games').onclick = () => openGames();
  // no other games to show (e.g. all still in preview): no button, the bar looks as before
  $('#btn-games').hidden = !(window.KLAWISZEK_GAMES || []).some(g => !g.home);
  $('#btn-parent').onclick = () => openGate();
  $('#btn-player').onclick = () => openProfiles();
  $$('[data-back]').forEach(b => { b.onclick = toMenu; });

  // ---------------------------------------------------------------- game state
  const G = {
    cat: null, words: [], idx: 0, item: null, target: '', pos: 0,
    errHere: 0, errWord: 0, locked: true, ready: false, wordStart: 0,
    results: [], newOnes: [], lastBreak: Date.now(), lastTyped: 0, breakOpen: false, step: 0, ordered: false,
  };

  function startRound() {
    G.cat = currentCat();
    G.ordered = curLevel() === ORDERED && !!G.cat.order;
    G.guess = !!data.guess && canGuess(G.cat); // fixed for the whole round
    if (isMathCat(G.cat)) {
      // practise the gaps: tasks from the number table that needed the hint, had a mistake or were
      // never tried come up more often (at most half of a round are "💡" ones, so it stays fun)
      const cat = G.cat, tries = (a, b) => inTable(cat, a, b) ? factTries(cat, a, b) : 0;
      G.words = window.makeMathTasks(cat, curLevel(), data.roundLen, {
        weight: (a, b) => { const t = tries(a, b); return t === undefined ? GAP_WEIGHT.new : GAP_WEIGHT[t]; },
        tough: (a, b) => tries(a, b) >= MATH_HINT_AT,
        maxTough: Math.ceil(data.roundLen / 2),
      });
      G.words.forEach(it => { it.again = tries(it.a, it.b) >= MATH_HINT_AT; });
    } else if (G.ordered) {
      // the whole list, in its order (round length is ignored)
      G.words = pool(G.cat, ORDERED, data.lang, true);
    } else {
      const p = shuffle(pool(G.cat, curLevel(), data.lang, data.polish).slice());
      // new (not yet collected) words first, so the album keeps growing
      p.sort((a, b) => (!!data.collected[itemKey(G.cat, a)]) - (!!data.collected[itemKey(G.cat, b)]));
      // each word once: a short list gives a shorter round (a repeated word brings no new sticker)
      G.words = shuffle(p.slice(0, data.roundLen));
    }
    if (!G.words.length) return; // nothing to play (the start button is disabled then, but Enter still lands here)
    buildKeyboard(data.lang === 'pl' && !isMath(), isMath());
    beginGame();
  }

  function beginGame() {
    G.idx = 0; G.results = []; G.newOnes = [];
    const lvl = isMathCat(G.cat) && G.cat.levels.find(l => l.id === curLevel());
    $('#ready-cat').textContent = G.cat.icon + ' ' + G.cat.name + (lvl ? ' ' + lvl.name : '');
    polishTip();
    $('#screen-game').insertBefore($('.kb-area'), $('#ov-ready'));
    buildHands(); applyVisibility();
    show('game');
    renderProgress();
    renderGameChip();
    showWord(true);
    latch.shift = latch.alt = false; showLatch();
    G.ready = false; G.locked = true;
    $('#ov-ready').classList.add('show');
  }

  // Round with Polish letters: a reminder on the ready card how to type them (right Alt + letter),
  // with examples taken from this round's words.
  const PL_KEYS = { ą: 'A', ć: 'C', ę: 'E', ł: 'L', ń: 'N', ó: 'O', ś: 'S', ź: 'X', ż: 'Z' };
  function polishTip() {
    const el = $('#ready-pl');
    const found = data.lang !== 'pl' || isMathCat(G.cat) ? []
      : Object.keys(PL_KEYS).filter(ch => G.words.some(w => String(w.pl || '').toLowerCase().includes(ch)));
    el.hidden = !found.length;
    if (!found.length) return;
    const k = t => '<span class="kbd small">' + t + '</span>', A = ALT();
    el.innerHTML = (TOUCH
      ? 'W tych słowach są polskie litery. Stuknij ' + k(A.key) + ', a potem literę:'
      : 'W tych słowach są polskie litery. Trzymaj <b>' + A.name + '</b> i naciśnij literę:')
      // guessing: a general example, so the tip doesn't give away letters of the hidden words
      + '<br>' + (G.guess ? ['ą'] : found.slice(0, 3)).map(ch => '<span class="pl-ex">' + k(A.key) + ' + ' + k(PL_KEYS[ch]) + ' = <b>' + ch + '</b></span>').join(' ');
  }

  function applyVisibility() {
    const s = data.settings;
    document.body.classList.toggle('no-colors', !s.fingerColors);
    $('#keyboard').classList.toggle('hidden', s.keyboard === 'hidden' && !TOUCH);
    // numbers mode: only the number row, no hands; on touch the hands make room for the keys
    $$('.hand').forEach(h => h.classList.toggle('hidden', !s.hands || isMath() || TOUCH));
    $('.kb-area').classList.toggle('digits-only', isMath());
  }

  function renderProgress() {
    $('#progress').innerHTML = G.words.map((w, i) =>
      `<span class="dot ${i < G.idx ? 'done' : i === G.idx ? 'cur' : ''}">${i < G.idx ? '⭐' : ''}</span>`).join('');
  }

  function pictureHTML(item, lang) {
    const kind = G.cat.kind;
    if (item.color) return `<div class="swatch" style="background:${item.color}"></div>`;
    if (item.n !== undefined && kind === 'numwords') {
      return `<div class="num-big">${item.n}</div>` + (item.n > 0 && item.n <= 10 ? objects(item.n) : '');
    }
    if (item.n !== undefined) return item.n === 0 ? `<div class="emoji">🧺</div><div class="pic-note">pusty koszyk</div>` : objects(item.n);
    if (item.wpl) return `<div class="num-words">${esc(lang === 'en' ? item.wen : item.wpl)}</div>`;
    return `<div class="emoji${kind === 'sentence' ? ' pair' : ''}">${item.e || '⭐'}</div>`;
  }
  const OBJ = ['🍎', '🐞', '⭐', '🎈', '🐟', '🌸', '🍓', '🐥', '🍪', '⚽'];
  function objects(n) {
    const o = OBJ[n % OBJ.length];
    return `<div class="objects n${n}">${Array.from({ length: n }, () => `<span>${o}</span>`).join('')}</div>`;
  }

  // ---------------------------------------------------------------- math tasks
  // The answer is hidden: after 2 mistakes in a task a hint appears, after 3 on one digit the digit is shown.
  const MATH_HINT_AT = 2, MATH_REVEAL_AT = 3;
  const OP_WORD = { pl: { '+': 'plus', '−': 'minus', '×': 'razy' }, en: { '+': 'plus', '−': 'minus', '×': 'times' } };
  const IS = () => data.lang === 'en' ? 'is' : 'to';
  function mathQuestion(it) {
    if (it.op === 'clock') return data.lang === 'en' ? 'What time is it?' : 'Która godzina?';
    if (it.op === 'money') return data.lang === 'en' ? 'How much money is here?' : 'Ile tu jest pieniędzy?';
    if (it.op === 'miss') {
      const what = data.lang === 'en' ? 'what' : 'ile', c = it.a + it.b;
      const q = it.gap === 'a' ? `${what} plus ${it.b} ${IS()} ${c}?` : `${it.a} plus ${what} ${IS()} ${c}?`;
      return q[0].toUpperCase() + q.slice(1);
    }
    return `${it.a} ${OP_WORD[data.lang][it.op]} ${it.b}`;
  }
  function mathSolved(it) {
    if (it.op === 'clock') return clockSentence(it.a, it.b, data.lang);
    if (it.op === 'money') return (data.lang === 'en' ? 'Altogether: ' : 'Razem: ') + moneyWords(it.a, it.b, data.lang) + '.';
    if (it.op === 'miss') return `${it.a} plus ${it.b} ${IS()} ${it.a + it.b}`; // the whole equation
    return `${mathQuestion(it)} ${IS()} ${it.pl}`;
  }
  const icons = (n, o, cls) => Array.from({ length: n }, () => `<span${cls ? ` class="${cls}"` : ''}>${o}</span>`).join('');
  function mathPicture(it, solved, hint) {
    if (it.op === 'clock') return clockPicture(it, solved, hint);
    if (it.op === 'money') return moneyPicture(it, solved, hint);
    if (it.op === 'miss') {
      const ans = `<span class="eq-ans${solved ? ' solved' : ''}">${solved ? it.pl : '?'}</span>`;
      return `<div class="equation">${it.gap === 'a' ? ans : it.a} + ${it.gap === 'a' ? it.b : ans} = ${it.a + it.b}</div>` +
        (hint ? `<div class="math-hint">${missHint(it)}</div>` : '');
    }
    return `<div class="equation">${it.a} ${it.op} ${it.b} = <span class="eq-ans${solved ? ' solved' : ''}">${solved ? it.pl : '?'}</span></div>` +
      (hint ? `<div class="math-hint">${mathHint(it)}</div>` : '');
  }
  // ---------------------------------------------------------------- money
  // Coins and notes (values in grosze). The child types the total; "zł" and "gr" fill in by themselves.
  const COIN_MM = { 1: 15.5, 2: 17.5, 5: 19.5, 10: 16.5, 20: 18.5, 50: 20.5, 100: 23, 200: 21.5, 500: 24 }; // real sizes
  const coinLook = v => v <= 5 ? 'copper' : v <= 100 ? 'silver' : v === 200 ? 'bi2' : 'bi5';
  function moneyPiece(v) {
    if (v >= 1000) return `<span class="note n${v / 100}"><b>${v / 100}</b><small>zł</small></span>`;
    return `<span class="coin ${coinLook(v)}" style="--d:${COIN_MM[v]}"><b>${v >= 100 ? v / 100 : v}</b><small>${v >= 100 ? 'zł' : 'gr'}</small></span>`;
  }
  function moneyWords(zl, gr, lang) {
    if (lang === 'en') return [zl ? `${zl} ${zl === 1 ? 'zloty' : 'zlotys'}` : '', gr ? `${gr} ${gr === 1 ? 'grosz' : 'groszy'}` : ''].filter(Boolean).join(' and ');
    return [zl ? `${plNumber(zl)} ${plural(zl, 'złoty', 'złote', 'złotych')}` : '', gr ? `${plNumber(gr)} ${plural(gr, 'grosz', 'grosze', 'groszy')}` : ''].filter(Boolean).join(' i ');
  }
  function moneyHint(it) {
    const desc = (x, y) => y - x;
    const zl = it.coins.filter(v => v >= 100).sort(desc).map(v => v / 100), gr = it.coins.filter(v => v < 100).sort(desc);
    const lines = [];
    if (zl.length) lines.push(`${gr.length ? 'Najpierw złote' : 'Dodaj złote'}: ${zl.join(' + ')} zł`);
    if (gr.length) lines.push(`${zl.length ? 'Potem grosze' : 'Dodaj grosze'}: ${gr.join(' + ')} gr`);
    if (zl.length && gr.length) lines.push('Złote i grosze liczymy osobno 🙂');
    else lines.push('Zacznij od największych 🙂');
    return lines.map(l => `<p>${l}</p>`).join('');
  }
  function moneyPicture(it, solved, hint) {
    // with the hint the coins line up from the biggest, which makes counting easier
    const coins = hint ? it.coins.slice().sort((x, y) => y - x) : it.coins;
    return `<div class="money">${coins.map(moneyPiece).join('')}</div>` +
      (solved ? `<div class="clock-ans">${it.pl}</div>` : hint ? `<div class="math-hint">${moneyHint(it)}</div>` : '');
  }

  // missing number: show what we have and the empty places up to the result; bigger numbers: count up or subtract
  function missHint({ a, b, gap }) {
    const c = a + b, known = gap === 'a' ? b : a, missing = c - known;
    if (c <= 10) return `<div class="hint-objs">${icons(known, '🍎')}${icons(missing, '⚪', 'empty')}</div>` +
      `<p>Jest ${known} 🍎, a ma być ${c}. Ile kółek brakuje?</p>`;
    return `<p>Licz w górę od ${known} do ${c} 🙂</p><p>albo odejmij: ${c} − ${known} = ?</p>`;
  }
  function mathHint({ a, b, op }) {
    if (op === '+') {
      if (a + b <= 10) return `<div class="hint-objs">${icons(a, '🍎')}<b>+</b>${icons(b, '🍏')}</div><p>Policz wszystkie jabłka 🙂</p>`;
      const toTen = 10 - (a % 10);
      if (a + b <= 20 && a < 10 && b > toTen) return `<p>${a} + ${toTen} = 10, a potem jeszcze + ${b - toTen}</p>`;
      const tens = b - (b % 10), ones = b % 10;
      if (tens && ones) return `<p>${a} + ${tens} = ${a + tens}, a potem jeszcze + ${ones}</p>`;
      return `<p>Najpierw dziesiątki, potem jedności 🙂</p>`;
    }
    if (op === '−') {
      if (a <= 10) return `<div class="hint-objs">${icons(a - b, '🍎')}${icons(b, '🍎', 'gone')}</div><p>Ile jabłek zostało?</p>`;
      const ones = a % 10;
      if (b < 10 && ones && b > ones) return `<p>${a} − ${ones} = ${a - ones}, a potem jeszcze − ${b - ones}</p>`;
      const tens = b - (b % 10), bOnes = b % 10;
      if (tens && bOnes) return `<p>${a} − ${tens} = ${a - tens}, a potem jeszcze − ${bOnes}</p>`;
      return `<p>Policz w tył od ${a} 🙂</p>`;
    }
    // ×: a groups of b
    if (a <= 5 && b <= 5) return `<div class="hint-groups">${Array.from({ length: a }, () => `<span class="grp">${icons(b, '🍓')}</span>`).join('')}</div><p>${a} ${a === 1 ? 'grupa' : a < 5 ? 'grupy' : 'grup'} po ${b} 🍓</p>`;
    if (a <= 5) return `<p>${Array.from({ length: a }, () => b).join(' + ')}</p>`;
    if (b <= 5) return `<p>${Array.from({ length: b }, () => a).join(' + ')}</p>`;
    return `<p>${a} × 5 = ${a * 5}, a potem dodaj jeszcze ${b - 5} × ${a}</p>`;
  }
  // ---------------------------------------------------------------- clock
  // Analog clock: a = hour (1–12), b = minutes. The child types "315" for 3:15 – the colon fills in by itself.
  const PL_HOUR = ['', 'pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta', 'szósta', 'siódma', 'ósma', 'dziewiąta', 'dziesiąta', 'jedenasta', 'dwunasta'];
  const PL_HOUR_GEN = ['', 'pierwszej', 'drugiej', 'trzeciej', 'czwartej', 'piątej', 'szóstej', 'siódmej', 'ósmej', 'dziewiątej', 'dziesiątej', 'jedenastej', 'dwunastej'];
  const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
  const enNumber = n => n < 20 ? EN_ONES[n] : EN_TENS[Math.floor(n / 10)] + (n % 10 ? '-' + EN_ONES[n % 10] : '');
  const nextHour = h => h % 12 + 1;
  // as on a digital clock: "trzecia piętnaście", "three fifteen"
  function clockDigital(h, m, lang) {
    if (lang === 'en') return m === 0 ? `${enNumber(h)} o'clock` : `${enNumber(h)} ${m < 10 ? 'oh ' : ''}${enNumber(m)}`;
    return m === 0 ? `godzina ${PL_HOUR[h]}` : `${PL_HOUR[h]} ${m < 10 ? 'zero ' : ''}${plNumber(m)}`;
  }
  // the everyday way: "kwadrans po trzeciej", "wpół do czwartej", "quarter to four"
  function clockSaying(h, m, lang) {
    const n = nextHour(h);
    if (lang === 'en') {
      if (m === 0) return `${enNumber(h)} o'clock`;
      if (m === 15) return `quarter past ${enNumber(h)}`;
      if (m === 30) return `half past ${enNumber(h)}`;
      if (m === 45) return `quarter to ${enNumber(n)}`;
      return m < 30 ? `${enNumber(m)} past ${enNumber(h)}` : `${enNumber(60 - m)} to ${enNumber(n)}`;
    }
    if (m === 0) return `godzina ${PL_HOUR[h]}`;
    if (m === 15) return `kwadrans po ${PL_HOUR_GEN[h]}`;
    if (m === 30) return `wpół do ${PL_HOUR_GEN[n]}`;
    if (m === 45) return `za kwadrans ${PL_HOUR[n]}`;
    return m < 30 ? `${plNumber(m)} po ${PL_HOUR_GEN[h]}` : `za ${plNumber(60 - m)} ${PL_HOUR[n]}`;
  }
  function clockSentence(h, m, lang) {
    if (lang === 'en') return m === 0 ? `It's ${clockDigital(h, m, 'en')}.` : `It's ${clockDigital(h, m, 'en')}, ${clockSaying(h, m, 'en')}.`;
    return m === 0 ? `Jest ${clockDigital(h, m, 'pl')}.` : `Jest ${clockDigital(h, m, 'pl')}, czyli ${clockSaying(h, m, 'pl')}.`;
  }
  function clockSVG(h, m, hint) {
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [(r * Math.cos(a)).toFixed(1), (r * Math.sin(a)).toFixed(1)]; };
    const line = (deg, r1, r2, cls) => { const [x1, y1] = pt(deg, r1), [x2, y2] = pt(deg, r2); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`; };
    let s = `<svg class="clock-face${hint ? ' hint' : ''}" viewBox="-125 -125 250 250" role="img" aria-label="zegar">`;
    s += '<circle r="101" class="cf-rim"/>';
    for (let i = 0; i < 60; i++) s += line(i * 6, i % 5 ? 92 : 85, 97, i % 5 ? 'cf-tick' : 'cf-tick5');
    for (let n = 1; n <= 12; n++) { const [x, y] = pt(n * 30, 71); s += `<text x="${x}" y="${y}" class="cf-num">${n}</text>`; }
    // hint: the minutes around the dial (00, 05, 10 …)
    if (hint) for (let i = 0; i < 12; i++) { const [x, y] = pt(i * 30, 114); s += `<text x="${x}" y="${y}" class="cf-mins">${String(i * 5).padStart(2, '0')}</text>`; }
    s += line((h % 12 + m / 60) * 30, -8, 47, 'cf-hour');
    s += line(m * 6, -12, 80, 'cf-minute');
    return s + '<circle r="6" class="cf-pin"/></svg>';
  }
  function clockHint(h, m) {
    const hour = m === 0 ? `Krótka wskazówka (godziny) pokazuje <b>${h}</b>.`
      : `Krótka wskazówka (godziny) minęła już <b>${h}</b> – więc godzina <b>${h}</b>.`;
    const steps = range(5, m, 5);
    const count = steps.length <= 4 ? steps.join(', ') : `5, 10, 15 … ${m}`;
    const min = m === 0 ? 'Długa wskazówka (minuty) stoi na <b>12</b> – pełna godzina, czyli <b>00</b> minut.'
      : `Długa wskazówka (minuty) stoi na <b>${m / 5}</b> – licz co 5: ${count} = <b>${m}</b> minut.`;
    return `<p>${hour}</p><p>${min}</p>`;
  }
  function clockPicture(it, solved, hint) {
    return `<div class="clock">${clockSVG(it.a, it.b, hint)}</div>` +
      (solved ? `<div class="clock-ans">${it.pl} <small>${esc(clockSaying(it.a, it.b, data.lang))}</small></div>`
        : hint ? `<div class="math-hint clock-hint">${clockHint(it.a, it.b)}</div>` : '');
  }

  // Number tables (the math "album"): every task with both numbers 1–10 is a cell that fills in once
  // it is solved without the hint. Subtraction keeps only cells with a non-negative result.
  const factKey = (catId, a, b) => `${catId}:${a}:${b}`;
  // The clock has its own table: hours 1–12 (rows) × :00 :15 :30 :45 (columns).
  const range = (lo, hi, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  const tableRows = cat => cat.op === 'money' ? [] : cat.op === 'clock' ? range(1, 12) : range(1, 10);
  const tableCols = cat => cat.op === 'money' ? [] : cat.op === 'clock' ? range(0, 45, 15) : range(1, 10);
  const hasTable = cat => isMathCat(cat) && cat.op !== 'money';
  const inTable = (cat, a, b) => tableRows(cat).includes(a) && tableCols(cat).includes(b) && (cat.op !== '−' || b <= a);
  function tableFacts(cat) {
    const out = [];
    for (const a of tableRows(cat)) for (const b of tableCols(cat)) if (inTable(cat, a, b)) out.push([a, b]);
    return out;
  }
  const factTries = (cat, a, b) => data.mathFacts[factKey(cat.id, a, b)]; // undefined = not tried yet
  const mastered = (cat, a, b) => { const t = factTries(cat, a, b); return t !== undefined && t < MATH_HINT_AT; };
  const newLabel = cat => cat.op === 'clock' ? 'Nowe na zegarze' : 'Nowe w tabliczce';
  const tableProgress = cat => { const f = tableFacts(cat); return [f.filter(([a, b]) => mastered(cat, a, b)).length, f.length]; };

  // how often a task comes up, by its cell: 0 = solved without a mistake, 1 = one mistake, 2 = needed the hint
  const GAP_WEIGHT = { 0: 1, 1: 4, 2: 8, new: 2 };

  const MATH_START = ['Ile to jest? 🤔', 'Policz spokojnie 🐢', 'Nie ma pośpiechu 🙂', 'Pomyśl i wpisz wynik ✏️'];
  const MISS_START = ['Jakiej liczby brakuje? 🧩', 'Co trzeba dodać? 🤔', 'Znajdź brakujący kawałek 🧩', 'Spokojnie, pomyśl 🐢'];
  const MONEY_START = ['Ile tu jest pieniędzy? 💰', 'Policz monety i banknoty 🪙', 'Wpisz same cyfry – „zł” i „gr” wstawią się same 🙂', 'Spokojnie, licz po kolei 🐢'];
  const CLOCK_START = ['Która godzina? 🕐', 'Popatrz na wskazówki 👀', 'Krótka wskazówka – godziny, długa – minuty 🐢', 'Dwukropek wstawi się sam 🙂'];
  const MATH_AGAIN = ['To zadanie już znasz – ostatnio z podpowiedzią. Teraz spróbuj bez niej 💪', 'Znowu to zadanie! Teraz pójdzie lepiej 🙂', 'Pamiętasz je? Spokojnie, pomyśl 🐢'];

  function showWord(silent) {
    const lang = data.lang;
    G.item = G.words[G.idx];
    G.target = G.item[lang];
    G.pos = 0; G.errHere = 0; G.errWord = 0; G.wordStart = 0;
    const pic = $('#picture');
    pic.innerHTML = G.item.math ? mathPicture(G.item, false, false) : pictureHTML(G.item, lang);
    pic.classList.remove('pop'); void pic.offsetWidth; pic.classList.add('pop');
    const other = lang === 'en' ? G.item.pl : G.item.en;
    const kind = G.cat.kind;
    const showTr = data.settings.translation && other && other !== G.target && kind !== 'digits' && !G.item.math;
    $('#translation').textContent = showTr ? (lang === 'en' ? 'po polsku: ' : 'po angielsku: ') + other : '';
    renderWord();
    say(G.item.math ? pick(G.item.again ? MATH_AGAIN : G.item.op === 'clock' ? CLOCK_START : G.item.op === 'money' ? MONEY_START : G.item.op === 'miss' ? MISS_START : MATH_START)
      : G.ordered && G.cat.orderTip ? G.cat.orderTip(G.idx)
      : kind === 'sentence' ? pick(['Całe zdanie! Spokojnie, słowo po słowie 🐢', 'Pamiętaj o spacji między słowami 👍', 'Na końcu zdania jest kropka.'])
      : pick(START_MSG));
    updateKeyHints();
    if (!silent && !G.guess) speakCurrent(); // guessing: the word is read only once it is typed
  }
  const START_MSG = ['Nie ma pośpiechu 🙂', 'Powoli i dokładnie – tak piszą mistrzowie!', 'Patrz na ekran, palce same znajdą drogę 👀', 'Masz mnóstwo czasu 🐢', 'Spokojnie, krok po kroku.'];
  const OK_MSG = ['Brawo!', 'Super!', 'Pięknie!', 'Świetnie!', 'Ekstra!', 'Tak trzymaj!', 'Wspaniale!', 'Mistrzowsko!'];
  function speakCurrent() {
    if (!G.item) return;
    speak(G.item.math ? mathQuestion(G.item) : G.target, data.lang);
  }

  function renderWord() {
    const up = data.settings.upper && !caseMatters(); // when Shift is required, show real capitals
    const math = !!G.item.math;
    const guess = G.guess || math;
    const revealAt = math ? MATH_REVEAL_AT : 1; // a hidden character is shown after this many mistakes on it
    const w = $('#word');
    w.innerHTML = '';
    let group = document.createElement('span');
    group.className = 'wgroup';
    w.appendChild(group);
    [...G.target].forEach((ch, i) => {
      const s = document.createElement('span');
      let shown = up ? ch.toUpperCase() : ch;
      s.className = 'ch';
      if (ch === ' ' && math) shown = '\u00a0';
      else if (ch === ' ') { s.classList.add('space'); shown = '␣'; }
      if (i < G.pos) s.classList.add('done');
      else if (i === G.pos) s.classList.add('cur');
      else s.classList.add('todo');
      if (guess && i >= G.pos && !(i === G.pos && G.errHere >= revealAt) && ch !== ' ' && ch !== '.' && !(math && /\D/.test(ch))) { s.classList.add('hiddench'); shown = '?'; }
      if (math && /\D/.test(ch)) s.classList.add('fixed');
      s.textContent = shown;
      group.appendChild(s);
      if (ch === ' ' && i < G.target.length - 1) {
        group = document.createElement('span');
        group.className = 'wgroup';
        w.appendChild(group);
      }
    });
    w.classList.toggle('long', G.target.length > 9 && G.target.length <= 16);
    w.classList.toggle('sentence', G.target.length > 16);
  }

  function clearKeyHints() {
    $$('.key.target, .key.target2').forEach(k => k.classList.remove('target', 'target2'));
    $$('.finger.active').forEach(f => f.classList.remove('active'));
  }
  const keyEl = code => document.querySelector(`.key[data-code="${code}"]`);
  function updateKeyHints() {
    clearKeyHints();
    const s = data.settings;
    if (G.pos >= G.target.length) return;
    if ((G.item.math && G.errHere < MATH_REVEAL_AT) || (G.guess && G.errHere < 1)) {
      // don't give the answer away: no key or finger hints until the digit (or, when guessing, the letter) is revealed
      $('#keyboard').classList.toggle('hidden', s.keyboard === 'hidden' && !TOUCH);
      return;
    }
    const showKb = s.keyboard === 'always' || (s.keyboard !== 'hidden' && G.errHere > 0) || G.errHere >= 3;
    const kf = keyFor(G.target[G.pos]);
    if (!kf) return;
    $('#keyboard').classList.toggle('hidden', !(TOUCH || s.keyboard !== 'hidden' || G.errHere >= 3));
    const fingers = [];
    if (kf.code === 'Space') fingers.push('L1', 'R1'); else fingers.push(FINGER[kf.code]);
    const shiftCode = FINGER[kf.code][0] === 'L' ? 'ShiftRight' : 'ShiftLeft';
    if (showKb) {
      const k = keyEl(kf.code); if (k) k.classList.add('target');
      if (kf.altgr) keyEl('AltRight').classList.add('target2');
      if (kf.shift) keyEl(shiftCode).classList.add('target2');
    }
    if (kf.altgr) fingers.push('R1');
    if (kf.shift) fingers.push(shiftCode === 'ShiftRight' ? 'R5' : 'L5');
    if (showKb || G.errHere > 0) fingers.forEach(f => { const el = document.getElementById('fg-' + f); if (el) el.classList.add('active'); });
  }

  function say(msg, cls) {
    const b = $('#bubble');
    b.innerHTML = msg;
    b.className = 'bubble' + (cls ? ' ' + cls : '');
    const m = $('#mascot');
    m.classList.remove('wiggle'); void m.offsetWidth; m.classList.add('wiggle');
  }

  function hintFor(c, pressed) {
    const kf = keyFor(c);
    const shown = data.settings.upper && !caseMatters() ? c.toUpperCase() : c;
    if (TOUCH) return touchHint(c, kf, shown, pressed);
    if (c === ' ') return 'Teraz <b>spacja</b> – naciśnij ją kciukiem 👍';
    if (c === '.') return 'Teraz <b>kropka</b> – prawy palec serdeczny, w dół od L 👉';
    if (!kf) return `Szukamy znaku „<b>${esc(shown)}</b>”.`;
    const finger = FINGER_NAME[FINGER[kf.code]];
    const shiftSide = FINGER[kf.code][0] === 'L' ? 'prawy' : 'lewy';
    if (kf.altgr) {
      const base = kf.base.toUpperCase();
      const A = ALT();
      if (kf.shift) return `Wielkie „<b>${esc(c)}</b>”: przytrzymaj <b>Shift</b> i <b>${A.name}</b>, potem naciśnij <b>${base}</b>.`;
      const pre = pressed && pressed.toLowerCase() === kf.base ? 'Prawie! To polska litera. ' : '';
      return `${pre}Przytrzymaj <b>${A.name}</b> (${A.sym}) kciukiem i naciśnij <b>${base}</b> – wyjdzie „<b>${esc(shown)}</b>”.`;
    }
    if (kf.shift && isLetter(c)) {
      const pre = pressed && pressed === c.toLowerCase() ? 'Prawie! Potrzebna wielka litera. ' : '';
      return `${pre}Przytrzymaj <b>${shiftSide} Shift</b> małym palcem i naciśnij <b>${c}</b>.`;
    }
    if (kf.shift) return `„<b>${esc(c)}</b>” – przytrzymaj <b>Shift</b> drugą ręką i naciśnij klawisz. Palec: ${finger}.`;
    return `Szukamy „<b>${esc(shown)}</b>” – ${finger} ${FINGER[kf.code][0] === 'L' ? '👈' : '👉'}`;
  }

  function touchHint(c, kf, shown, pressed) {
    if (c === ' ') return 'Teraz <b>spacja</b> 👇';
    if (!kf) return `Szukamy znaku „<b>${esc(shown)}</b>”.`;
    if (kf.altgr) {
      const base = kf.base.toUpperCase();
      const A = ALT();
      if (kf.shift) return `Wielkie „<b>${esc(c)}</b>”: dotknij <b>Shift</b> i <b>${A.key}</b>, a potem <b>${base}</b>.`;
      const pre = pressed && pressed.toLowerCase() === kf.base ? 'Prawie! To polska litera. ' : '';
      return `${pre}Dotknij <b>${A.key}</b>, a potem <b>${base}</b> – wyjdzie „<b>${esc(shown)}</b>”.`;
    }
    if (kf.shift && isLetter(c)) {
      const pre = pressed && pressed === c.toLowerCase() ? 'Prawie! Potrzebna wielka litera. ' : '';
      return `${pre}Dotknij <b>Shift</b>, a potem <b>${c}</b>.`;
    }
    if (kf.shift) return `„<b>${esc(c)}</b>” – dotknij <b>Shift</b>, a potem klawisz.`;
    return `Szukamy „<b>${esc(shown)}</b>” 👀`;
  }

  // ---------------------------------------------------------------- typing
  document.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
      if (e.key === 'Enter') {
        if (e.target.id === 'gate-a') $('#gate-ok').click();
        if (e.target.id === 'new-name') $('#new-ok').click();
      }
      return;
    }
    if ($('#ov-profiles.show') || $('#ov-gate.show') || $('#ov-games.show')) {
      if (e.key === 'Escape' && store.current) closeOverlays();
      return;
    }
    if (screen === 'end') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startRound(); }
      else if (e.key === 'Escape') toMenu();
      return;
    }
    if (screen === 'menu') {
      if (e.key === 'Enter') { e.preventDefault(); startRound(); }
      return;
    }
    if ((screen === 'album' || screen === 'parent' || screen === 'notebook') && e.key === 'Escape') { toMenu(); return; }
    if (screen !== 'game') return;

    press(e.key, e.code, e);
  });

  // one key in the game: from the real keyboard (e = its event) or a tap on the on-screen keyboard (e = null)
  function press(key, code, e) {
    const stop = () => { if (e) e.preventDefault(); };
    if (key === 'Escape') { quitGame(); return; }
    if (G.breakOpen) { if (key === ' ' || key === 'Enter') { stop(); closeBreak(); } return; }
    if (!G.ready) { if (key === ' ') { stop(); startTyping(); } return; }
    if (IGNORE.has(key) || (e && ((e.ctrlKey && !e.altKey) || e.metaKey))) return;
    if (key.length > 1 && !['Enter', 'Backspace', 'Tab'].includes(key)) return;
    stop();
    if (G.locked || (e && e.repeat)) return;

    const expected = G.target[G.pos];
    G.lastTyped = Date.now();
    if (!G.wordStart) G.wordStart = performance.now();
    const math = !!G.item.math;
    if (matches(expected, key)) {
      if (!math) stat(expected, true); // math mistakes are about counting, not typing, so they stay out of the letter stats
      G.pos++; G.errHere = 0;
      if (math) while (G.pos < G.target.length && /\D/.test(G.target[G.pos])) G.pos++; // ":", "zł", "gr" fill in by themselves
      sndOk();
      flashKey(code, 'good');
      renderWord();
      if (G.pos >= G.target.length) { wordDone(); return; }
      if (G.target[G.pos - 1] === ' ' || Math.random() < 0.12) say(pick(['Dobrze!', 'Tak jest!', 'Ładnie!', '👍', 'Super!']));
      else if ($('#bubble').classList.contains('oops')) say(pick(['Jest! 🙂', 'Udało się!', 'Właśnie tak!']));
      updateKeyHints();
    } else {
      if (key === 'Backspace') { say('Nie trzeba niczego kasować 🙂 ' + (math ? '' : hintFor(expected)), 'oops'); return; }
      if (math && G.item.op === 'clock' && /^[:.,\-]$/.test(key)) { say('Dwukropek nie jest potrzebny – wstawia się sam 🙂 Wpisz same cyfry.'); return; }
      if (math && G.item.op === 'money' && key.length === 1 && !/\d/.test(key)) { say('Wpisz same cyfry – „zł” i „gr” wstawią się same 🙂'); return; }
      if (math && !/^\d$/.test(key)) { say('Wpisz wynik cyframi 🔢', 'oops'); return; }
      if (!math) stat(expected, false);
      G.errHere++; G.errWord++;
      sndOops();
      flashKey(code, 'bad');
      renderWord();
      const w = $('#word .ch.cur'); if (w) w.classList.add('shake');
      if (math) {
        if (G.errHere >= MATH_REVEAL_AT) say('Pomogę ci! ' + hintFor(expected), 'oops');
        else if (G.errWord >= MATH_HINT_AT) {
          if (G.errWord === MATH_HINT_AT) $('#picture').innerHTML = mathPicture(G.item, false, true);
          say(pick(['Popatrz na podpowiedź 👀', 'Spokojnie, podpowiedź jest nad wynikiem 🐢']), 'oops');
        } else say(pick(['Nic nie szkodzi! Policz jeszcze raz 🙂', 'Spróbuj jeszcze raz 🐢', 'Spokojnie, pomyśl jeszcze chwilkę 🤔']), 'oops');
        updateKeyHints();
        return;
      }
      const hint = hintFor(expected, key);
      const lead = G.errHere >= 3 ? 'Pomogę ci! ' : hint.startsWith('Prawie') ? '' : pick(['Nic nie szkodzi! ', 'Spróbuj jeszcze raz. ', 'Spokojnie 🐢 ', '']);
      say(lead + hint, 'oops');
      updateKeyHints();
    }
  }

  function startTyping() {
    // the break clock counts typing time only: after 5+ minutes away from the game it starts afresh
    if (Date.now() - G.lastTyped > 5 * 60000) G.lastBreak = Date.now();
    G.lastTyped = Date.now();
    G.ready = true; G.locked = false;
    $('#ov-ready').classList.remove('show');
    showWord(false);
  }
  // the ready screen also starts with a tap or click (there is no Space on a phone)
  $('#ov-ready').addEventListener('click', () => { if (screen === 'game' && !G.ready && !G.breakOpen) startTyping(); });

  // ---------------------------------------------------------------- on-screen keyboard (phones and tablets)
  // Shift and AltGr are "sticky": tap AltGr, then A gives "ą" – the same order as on a real keyboard.
  const latch = { shift: false, alt: false };
  const SYMBOL_OF = Object.fromEntries(Object.entries(SYMBOL_CODES).map(([c, code]) => [code, c]));
  const SHIFT_OF = Object.fromEntries(Object.entries(SHIFT_SYMBOLS).map(([c, code]) => [code, c]));
  function showLatch() {
    ['ShiftLeft', 'ShiftRight'].forEach(c => { const k = keyEl(c); if (k) k.classList.toggle('latched', latch.shift); });
    const a = keyEl('AltRight'); if (a) a.classList.toggle('latched', latch.alt);
  }
  // the character a tapped key gives (null: a key that types nothing, like Ctrl)
  function tapChar(code) {
    if (code === 'Backspace' || code === 'Enter' || code === 'Tab') return code;
    if (code.startsWith('Key')) {
      const base = code.slice(3).toLowerCase();
      const pl = Object.keys(DIACRITICS).find(d => DIACRITICS[d] === base);
      const c = latch.alt && pl ? pl : base;
      return latch.shift ? c.toUpperCase() : c;
    }
    if (latch.shift && SHIFT_OF[code]) return SHIFT_OF[code];
    if (code.startsWith('Digit')) return code.slice(5);
    return SYMBOL_OF[code] || null;
  }
  $('#keyboard').addEventListener('pointerdown', e => {
    // with a mouse the child types on the real keyboard; taps (and pens) type on the screen
    if (!TOUCH && e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    const k = e.target.closest && e.target.closest('.key');
    if (!k || screen !== 'game') return;
    e.preventDefault();
    const code = k.dataset.code;
    if (code === 'ShiftLeft' || code === 'ShiftRight') { latch.shift = !latch.shift; showLatch(); return; }
    if (code === 'AltRight') { latch.alt = !latch.alt; showLatch(); return; }
    const c = tapChar(code);
    if (c === null) return;
    latch.shift = latch.alt = false; showLatch();
    press(c, code, null);
  });

  function flashKey(code, cls) {
    const k = keyEl(code); if (!k) return;
    k.classList.remove('good', 'bad'); void k.offsetWidth; k.classList.add(cls);
    setTimeout(() => k.classList.remove(cls), 450);
  }

  function stat(ch, ok) {
    const st = data.stats;
    const c = ch.toLowerCase();
    st.perChar[c] = st.perChar[c] || { ok: 0, err: 0 };
    if (ok) { st.perChar[c].ok++; st.keys++; } else { st.perChar[c].err++; st.errors++; }
  }

  function wordDone() {
    G.locked = true;
    clearKeyHints();
    const math = !!G.item.math;
    const key = itemKey(G.cat, G.item);
    const albumItem = !math && G.cat.kind !== 'sentence';
    let isNew = albumItem && !data.collected[key];
    if (albumItem) data.collected[key] = true;
    data.stars++;
    const st = data.stats;
    if (math) {
      // per operation: solved with no mistakes (ok) or with some (err); typing speed stays about words only
      const m = st.math[G.cat.id] = st.math[G.cat.id] || { ok: 0, err: 0 };
      if (G.errWord === 0) m.ok++; else m.err++;
      // number table cell: remember how the last try went; a cell is new when it is first solved without the hint
      const { a, b } = G.item, tries = Math.min(G.errWord, MATH_HINT_AT);
      const was = mastered(G.cat, a, b);
      if (inTable(G.cat, a, b)) data.mathFacts[factKey(G.cat.id, a, b)] = tries;
      if (G.cat.op === 'money') st.piggy += a * 100 + b;
      isNew = inTable(G.cat, a, b) && tries < MATH_HINT_AT && !was;
      // the level's last 20 tasks, for "% solved without the hint"
      const rk = G.cat.id + ':' + curLevel();
      const recent = st.mathRecent[rk] = st.mathRecent[rk] || [];
      recent.push(tries < MATH_HINT_AT ? 1 : 0);
      if (recent.length > 20) recent.shift();
      $('#picture').innerHTML = mathPicture(G.item, true, G.errWord >= MATH_HINT_AT);
    } else {
      st.words++;
      st.chars += G.target.length;
      st.ms += Math.min(performance.now() - G.wordStart, 120000);
    }
    const day = new Date().toISOString().slice(0, 10);
    st.days[day] = (st.days[day] || 0) + 1;
    save();
    G.results.push({ item: G.item, text: !math || G.item.op === 'clock' || G.item.op === 'money' ? G.target
      : G.item.op === 'miss' ? G.item.q.replace('?', G.target) : `${G.item.q} = ${G.target}`, perfect: G.errWord === 0 });
    if (isNew) G.newOnes.push(G.item);
    renderGameChip();
    $('#word').classList.add('celebrate');
    sndWord();
    confetti(G.errWord === 0);
    say((isNew ? (math ? `🎁 ${newLabel(G.cat)}! ` : '🎁 Nowa naklejka! ') : '') + pick(OK_MSG) + ' ⭐', 'yay');
    // move on after the celebration AND after the voice has finished reading (so it isn't cut off)
    const step = ++G.step;
    const text = math ? mathSolved(G.item) : G.target;
    const spoken = data.settings.speak ? wait(150).then(() => speak(text, data.lang)).then(() => wait(300)) : Promise.resolve();
    Promise.all([wait(G.target.length > 16 ? 1900 : 1500), spoken]).then(() => {
      if (step !== G.step) return; // the game was left meanwhile
      $('#word').classList.remove('celebrate');
      G.idx++;
      renderProgress();
      if (G.idx >= G.words.length) { endRound(); return; }
      if (data.settings.breakMin && Date.now() - G.lastBreak > data.settings.breakMin * 60000) { openBreak(); return; }
      showWord(false);
      G.locked = false;
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function openBreak() { G.breakOpen = true; $('#ov-break').classList.add('show'); speak('Czas na małą przerwę!', 'pl'); }
  function closeBreak() {
    G.breakOpen = false; G.lastBreak = Date.now();
    $('#ov-break').classList.remove('show');
    showWord(false); G.locked = false;
  }
  $('#btn-break-done').onclick = closeBreak;

  function quitGame() {
    G.locked = true; G.ready = false;
    // cancel the pending "next word" step, otherwise it would still fire after leaving the game
    G.step++;
    $('#word').classList.remove('celebrate');
    G.breakOpen = false;
    $('#ov-ready').classList.remove('show');
    $('#ov-break').classList.remove('show');
    if (window.speechSynthesis) speechSynthesis.cancel();
    toMenu();
  }
  $('#btn-quit').onclick = quitGame;
  $('#btn-say').onclick = e => { e.currentTarget.blur(); speakCurrent(); };

  // ---------------------------------------------------------------- end of round
  function endRound() {
    show('end');
    const n = G.results.length;
    const name = ', ' + player().name;
    $('#end-title').textContent = pick(['Brawo', 'Super', 'Wspaniale', 'Świetna robota']) + name + '!';
    if (isMathCat(G.cat)) $('#end-sub').innerHTML = `Rozwiązałeś/aś <b>${n}</b> ${plural(n, 'zadanie', 'zadania', 'zadań')} i zdobyłeś/aś <b>${n}</b> ⭐`;
    else {
      const unit = G.cat.kind === 'sentence' ? plural(n, 'zdanie', 'zdania', 'zdań') : plural(n, 'słowo', 'słowa', 'słów');
      $('#end-sub').innerHTML = `Napisałeś/aś <b>${n}</b> ${unit} i zdobyłeś/aś <b>${n}</b> ⭐`;
    }
    $('#end-words').innerHTML = G.results.map(r =>
      `<div class="end-word ${r.perfect ? 'perfect' : ''}" title="${r.perfect ? 'Bez ani jednej pomyłki!' : ''}">
        <span class="ew-pic">${r.item.color ? `<span class="mini-swatch" style="background:${r.item.color}"></span>` : (r.item.e || (r.item.n !== undefined ? r.item.n : '🔢'))}</span>
        <span>${esc(data.settings.upper && !caseMatters() ? r.text.toUpperCase() : r.text)}</span>${r.perfect ? '<span class="sparkle">✨</span>' : ''}</div>`).join('');
    $('#end-new').innerHTML = !G.newOnes.length ? ''
      : isMathCat(G.cat) ? `<p class="new-stickers">🎁 ${newLabel(G.cat)}: ${G.newOnes.map(i => esc(i.q)).join(', ')}</p>`
      : `<p class="new-stickers">🎁 Nowe naklejki w albumie: ${G.newOnes.map(i => i.e || (i.color ? '🎨' : '🔢')).join(' ')}</p>`;
    // a round without a single mistake: invite (never push) to try the same words by guessing
    $('#end-guess').hidden = !(!G.guess && canGuess(G.cat) && n >= 3 && G.results.every(r => r.perfect));
    sndWord();
    setTimeout(() => confetti(true), 200);
  }
  $('#btn-again').onclick = startRound;
  // the same words again, now by guessing (and guessing stays on in the menu for the next rounds)
  $('#btn-guess').onclick = () => {
    data.guess = true; save();
    const items = G.results.map(r => r.item);
    G.guess = true;
    G.words = G.ordered ? items : shuffle(items.slice());
    buildKeyboard(data.lang === 'pl', false);
    beginGame();
  };
  $('#btn-menu').onclick = toMenu;

  // ---------------------------------------------------------------- confetti
  function confetti(big) {
    const box = $('#confetti');
    const n = big ? 36 : 20;
    const bits = ['⭐', '✨', '🎉', '💛', '🟢', '🔵', '🟣', '🟠'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.textContent = pick(bits);
      s.style.left = (50 + (Math.random() - 0.5) * 30) + '%';
      s.style.top = '38%';
      s.style.setProperty('--dx', ((Math.random() - 0.5) * 900) + 'px');
      s.style.setProperty('--dy', (-150 - Math.random() * 300) + 'px');
      s.style.setProperty('--r', ((Math.random() - 0.5) * 720) + 'deg');
      s.style.animationDelay = (Math.random() * 0.15) + 's';
      box.appendChild(s);
      setTimeout(() => s.remove(), 1700);
    }
  }

  // ---------------------------------------------------------------- notebook ("Zeszyt"): free typing, nothing to get right
  const NB_EMOJI = ['🙂', '😀', '😂', '😍', '😎', '🤔', '😴', '😢', '❤️', '💜', '⭐', '🌈', '☀️', '🌧️', '❄️', '🌸',
    '🐢', '🐱', '🐶', '🦄', '🐰', '🦊', '🐸', '🦖', '🍓', '🍕', '🍦', '🎂', '⚽', '🎈', '🎁', '🏠', '🚀', '👍', '👋', '🎉'];
  const NB_SIZES = [0.6, 0.8, 1, 1.25, 1.6];
  const nb = $('#notebook');
  let nbTimer = 0;
  function nbSave() { clearTimeout(nbTimer); nbTimer = 0; if (data.notebook !== nb.value) { data.notebook = nb.value; save(); } }
  function nbSize() { nb.style.setProperty('--nb', data.notebookSize); }
  $('#emoji-bar').innerHTML = NB_EMOJI.map(e => `<button type="button" tabindex="-1">${e}</button>`).join('');

  function openNotebook() {
    nb.value = data.notebook || '';
    nbSize();
    if (!TOUCH) {
      // the same keyboard and hands as in the game: they mirror what is pressed, so key, colour and finger connect
      $('#nb-kb').appendChild($('.kb-area'));
      clearKeyHints();
      buildKeyboard(true, false); buildHands();
      document.body.classList.toggle('no-colors', !data.settings.fingerColors);
      $('#keyboard').classList.remove('hidden');
      $('.kb-area').classList.remove('digits-only');
      $$('.hand').forEach(h => h.classList.toggle('hidden', !data.settings.hands));
    }
    show('notebook');
    nb.focus();
    nb.setSelectionRange(nb.value.length, nb.value.length);
    nb.scrollTop = nb.scrollHeight;
  }
  function leaveNotebook() {
    if (screen !== 'notebook') return;
    nbSave(); unlightAll();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  nb.addEventListener('input', () => { clearTimeout(nbTimer); nbTimer = setTimeout(nbSave, 600); });

  // mirror: the keys being pressed now (and their fingers) light up
  const lit = new Map(); // code -> timer that unlights it (a missing keyup must not leave a key lit)
  function renderLit() {
    $$('.key.lit, .finger.lit').forEach(el => el.classList.remove('lit'));
    lit.forEach((t, code) => {
      const k = keyEl(code); if (k) k.classList.add('lit');
      const fs = code === 'Space' ? ['L1', 'R1'] : [FINGER[code]];
      fs.forEach(f => { const el = f && document.getElementById('fg-' + f); if (el) el.classList.add('lit'); });
    });
  }
  const unlight = code => { clearTimeout(lit.get(code)); lit.delete(code); };
  function mirrorKey(code, down) {
    if (!code) return;
    unlight(code);
    if (down) {
      // AltGr on Windows also sends a left Ctrl: that one is not really pressed
      if (code === 'AltRight') unlight('ControlLeft');
      const hold = /^(Shift|Alt|Control|Meta)/.test(code);
      lit.set(code, setTimeout(() => { lit.delete(code); renderLit(); }, hold ? 5000 : 500));
    }
    renderLit();
  }
  function unlightAll() { [...lit.keys()].forEach(unlight); renderLit(); }
  nb.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); toMenu(); return; }
    if (!TOUCH) mirrorKey(e.code, true);
  });
  nb.addEventListener('keyup', e => { if (!TOUCH) mirrorKey(e.code, false); });
  nb.addEventListener('blur', unlightAll);

  // an emoji goes in where the cursor is (pointerdown + preventDefault: the page keeps the focus and the cursor)
  $('#emoji-bar').addEventListener('pointerdown', e => e.preventDefault());
  $('#emoji-bar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const em = b.textContent;
    if (nb.value.length + em.length > nb.maxLength) return;
    nb.focus();
    nb.setRangeText(em, nb.selectionStart, nb.selectionEnd, 'end');
    nbSave();
  });
  $('#nb-say').onclick = () => {
    const text = nb.value.trim();
    if (text) speak(text, 'pl', false, true);
    nb.focus();
  };
  const nbStep = d => {
    const cur = NB_SIZES.indexOf(data.notebookSize);
    const i = Math.max(0, Math.min(NB_SIZES.length - 1, (cur < 0 ? 2 : cur) + d));
    data.notebookSize = NB_SIZES[i]; save(); nbSize(); nb.focus();
  };
  $('#nb-smaller').onclick = () => nbStep(-1);
  $('#nb-bigger').onclick = () => nbStep(1);
  $('#nb-clear').onclick = () => {
    if (nb.value.trim() && !confirm('Zacząć nową kartkę? To, co jest napisane, zniknie.')) { nb.focus(); return; }
    nb.value = ''; nbSave(); nb.focus();
  };

  // ---------------------------------------------------------------- album
  let albumCat = 'animals';
  function openAlbum() {
    // open on the stickers (or number table) of what the child is practising now
    if (currentCat().kind !== 'sentence') albumCat = currentCat().id;
    else if (isMath() !== !!window.MATH_CATEGORIES.find(c => c.id === albumCat)) albumCat = '';
    renderAlbum();
    show('album');
  }
  function renderAlbum() {
    const tabs = $('#album-tabs');
    // two groups in the same order as the menu (Cyfry belong to Liczby); the current mode comes first
    const letters = allCategories().filter(c => c.kind !== 'sentence' && c.kind !== 'digits');
    const numbers = [...window.CATEGORIES.filter(c => c.kind === 'digits'), ...window.MATH_CATEGORIES];
    const groups = [['🔤 Litery', letters], ['🔢 Liczby', numbers]];
    if (isMath()) groups.reverse();
    const cats = [...groups[0][1], ...groups[1][1]];
    if (!cats.find(c => c.id === albumCat)) albumCat = cats[0].id;
    tabs.innerHTML = '';
    groups.forEach(([title, list]) => {
      tabs.insertAdjacentHTML('beforeend', `<span class="tab-group">${title}</span>`);
      list.forEach(c => addTab(c));
    });
    function addTab(c) {
      const [got, all] = hasTable(c) ? tableProgress(c) : isMathCat(c) ? [0, 0] : [c.items.filter(it => data.collected[itemKey(c, it)]).length, c.items.length];
      const b = document.createElement('button');
      b.className = 'tab' + (c.id === albumCat ? ' on' : '');
      b.innerHTML = `${c.icon} ${c.name} <small>${c.op === 'money' ? '🐷 ' + (window.moneyText(data.stats.piggy) || '0 zł') : got + '/' + all}</small>`;
      b.onclick = () => { albumCat = c.id; renderAlbum(); };
      tabs.appendChild(b);
    }
    const grid = $('#album-grid');
    grid.innerHTML = '';
    const mathCat = window.MATH_CATEGORIES.find(c => c.id === albumCat);
    grid.classList.toggle('math', !!mathCat);
    $('#album-hint').textContent = mathCat && mathCat.op === 'money'
      ? 'Każda policzona kwota wpada do skarbonki.'
      : mathCat && mathCat.op === 'clock'
      ? 'Każda godzina odczytana bez podpowiedzi wpisuje się do zegara. Kliknij godzinę, żeby ją usłyszeć.'
      : mathCat
      ? 'Każde zadanie rozwiązane bez podpowiedzi wpisuje się do tabliczki. Kliknij liczbę, żeby ją usłyszeć.'
      : 'Kliknij naklejkę, żeby usłyszeć słowo po polsku i po angielsku.';
    if (mathCat && mathCat.op === 'money') { renderPiggy(grid, mathCat); return; }
    if (mathCat) { renderNumberTable(grid, mathCat); return; }
    const cat = catById(albumCat);
    cat.items.forEach(it => {
      const got = !!data.collected[itemKey(cat, it)];
      const d = document.createElement('button');
      d.className = 'sticker' + (got ? ' got' : '');
      let pic = it.color ? `<span class="mini-swatch big" style="background:${it.color}"></span>` : (it.e || `<b class="sticker-num">${it.pl}</b>`);
      if (cat.kind === 'numwords') pic = `<b class="sticker-num">${it.n}</b>`;
      d.innerHTML = `<span class="st-pic">${pic}</span><span class="st-word">${got ? esc(it.pl || it.en) : '?'}</span>` +
        (got && it.en && it.pl && it.en !== it.pl ? `<span class="st-en">${esc(it.en)}</span>` : '');
      d.onclick = () => {
        if (!got) { d.classList.remove('nope'); void d.offsetWidth; d.classList.add('nope'); return; }
        if (it.pl) speak(it.pl, 'pl');
        if (it.en && it.en !== it.pl) speak(it.en, 'en', true);
      };
      grid.appendChild(d);
    });
  }

  // how many tasks of each level the child solves without the hint (last 20)
  function levelStatsHTML(cat) {
    return '<div class="mt-levels">' + cat.levels.map(l => {
      const r = data.stats.mathRecent[cat.id + ':' + l.id];
      if (!r || !r.length) return `<div class="mt-level"><span>${l.icon} ${esc(l.name)}</span><small>jeszcze nie ćwiczone</small></div>`;
      const pct = Math.round(100 * r.reduce((s, x) => s + x, 0) / r.length);
      return `<div class="mt-level"><span>${l.icon} ${esc(l.name)}</span><span class="pbar-mini"><span style="width:${pct}%"></span></span>` +
        `<b>${pct}%</b><small>bez podpowiedzi (ostatnie ${r.length} ${plural(r.length, 'zadanie', 'zadania', 'zadań')})</small></div>`;
    }).join('') + '</div>';
  }

  // money has no table: a piggy bank with all the money counted so far, plus the level stats
  function renderPiggy(box, cat) {
    const total = data.stats.piggy;
    const zl = Math.floor(total / 100), gr = total % 100;
    const shown = window.moneyText(total) || '0 zł';
    box.innerHTML = `<div class="piggy"><button class="piggy-pig" title="Posłuchaj">🐷</button>` +
      `<p class="piggy-sum">${shown}</p><p class="hint-small">Tyle pieniędzy już policzyłeś/aś!</p></div>` + levelStatsHTML(cat);
    box.querySelector('.piggy-pig').onclick = () =>
      speak(total ? (data.lang === 'en' ? 'In the piggy bank: ' : 'W skarbonce: ') + moneyWords(zl, gr, data.lang) : (data.lang === 'en' ? 'The piggy bank is empty.' : 'Skarbonka jest jeszcze pusta.'), data.lang);
  }

  // number table: rows = first number, columns = second; a cell shows the result once solved
  function renderNumberTable(box, cat) {
    const [got, all] = tableProgress(cat);
    const clock = cat.op === 'clock';
    // the missing-number table looks like the addition one: the cell shows the sum
    const RES = { '+': (a, b) => a + b, miss: (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, clock: (a, b) => `${a}:${String(b).padStart(2, '0')}` };
    const sign = cat.op === 'miss' ? '+' : cat.op;
    let h = `<p class="mt-summary">${cat.icon} ${cat.tableName}: <b>${got}</b> z ${all} ${got === all ? '🏆' : ''}</p>`;
    h += `<div class="mt-wrap"><table class="mtable${clock ? ' clock' : ''}"><tr><th class="mt-op">${clock ? '🕐' : cat.op === 'miss' ? '🧩' : cat.op}</th>`;
    for (const b of tableCols(cat)) h += `<th>${clock ? ':' + String(b).padStart(2, '0') : b}</th>`;
    h += '</tr>';
    for (const a of tableRows(cat)) {
      h += `<tr><th>${a}</th>`;
      for (const b of tableCols(cat)) {
        if (!inTable(cat, a, b)) { h += '<td class="na"></td>'; continue; }
        const t = factTries(cat, a, b);
        const cls = t === undefined ? 'todo' : ['c0', 'c1', 'c2'][t];
        const shown = t === undefined ? '·' : t >= MATH_HINT_AT ? '💡' : RES[cat.op](a, b);
        h += `<td class="${cls}" data-a="${a}" data-b="${b}" title="${clock ? RES.clock(a, b) : `${a} ${sign} ${b}`}">${shown}</td>`;
      }
      h += '</tr>';
    }
    h += '</table></div>';
    h += `<p class="mt-legend"><span class="c0">⭐</span> bez pomyłki <span class="c1">✓</span> z jedną pomyłką <span class="c2">💡</span> z podpowiedzią – jeszcze raz! <span class="todo">·</span> jeszcze nie</p>`;
    h += levelStatsHTML(cat);
    box.innerHTML = h;
    box.querySelector('.mtable').onclick = e => {
      const td = e.target.closest('td[data-a]');
      if (!td) return;
      const a = +td.dataset.a, b = +td.dataset.b;
      if (!mastered(cat, a, b)) { td.classList.remove('nope'); void td.offsetWidth; td.classList.add('nope'); return; }
      speak(mathSolved({ a, b, op: cat.op, pl: String(RES[cat.op](a, b)) }), data.lang);
    };
  }

  // ---------------------------------------------------------------- other games (games.js)
  // Żółwik is home: the other games are always open, with nothing to unlock first – a child who
  // already types (or plays on a new computer, without the save) can go straight there.
  function openGames() {
    const list = $('#games-list');
    list.innerHTML = '';
    (window.KLAWISZEK_GAMES || []).filter(g => !g.home).forEach(g => {
      const t = document.createElement(g.ready ? 'a' : 'div');
      t.className = 'game-tile' + (g.ready ? '' : ' soon');
      if (g.ready) t.href = g.page;
      t.innerHTML = `<span class="gt-icon">${g.icon}</span><b></b><small></small>`;
      t.querySelector('b').textContent = g.name;
      t.querySelector('small').textContent = g.ready ? g.desc : 'Wkrótce!';
      // on a phone or tablet: say up front that this game has no on-screen keyboard (it is not locked)
      if (g.ready && g.keyboard && TOUCH) {
        const k = document.createElement('span');
        k.className = 'gt-kb';
        k.textContent = '⌨️ Potrzebna prawdziwa klawiatura';
        t.appendChild(k);
      }
      list.appendChild(t);
    });
    $('#ov-games').classList.add('show');
  }
  $('#games-close').onclick = closeOverlays;

  // ---------------------------------------------------------------- profiles (siblings & friends)
  let newAvatar = AVATARS[0];
  function closeOverlays() { $$('.overlay.show').forEach(o => { if (o.id !== 'ov-ready' && o.id !== 'ov-break') o.classList.remove('show'); }); }
  function openProfiles(createOnly) {
    const ov = $('#ov-profiles');
    const ids = Object.keys(store.players);
    const first = ids.length === 0;
    $('#prof-title').innerHTML = first ? 'Cześć! Jestem Żółwik. 🐢' : 'Kto dziś pisze?';
    $('#prof-intro').innerHTML = first ? 'Będziemy razem uczyć się pisać na klawiaturze – <b>powoli i bez pośpiechu</b>.<br>Jak masz na imię? Wybierz też swoje zwierzątko.' : '';
    const list = $('#prof-list');
    list.innerHTML = '';
    ids.forEach(id => {
      const p = store.players[id];
      const b = document.createElement('button');
      b.className = 'prof' + (id === store.current ? ' on' : '');
      b.innerHTML = `<span class="prof-av">${p.avatar}</span><b>${esc(p.name)}</b><small>⭐ ${progressOf(id).stars}</small>`;
      b.onclick = () => switchProfile(id);
      list.appendChild(b);
    });
    const showForm = first || createOnly === true;
    $('#prof-form').classList.toggle('open', showForm);
    $('#btn-prof-add').style.display = showForm ? 'none' : '';
    $('#prof-close').style.display = first ? 'none' : '';
    const used = new Set(ids.map(id => store.players[id].avatar));
    newAvatar = AVATARS.find(a => !used.has(a)) || AVATARS[0];
    renderAvatarPicker();
    $('#new-name').value = '';
    ov.classList.add('show');
    if (showForm) setTimeout(() => $('#new-name').focus(), 50);
  }
  function renderAvatarPicker() {
    const box = $('#avatar-pick');
    box.innerHTML = '';
    AVATARS.forEach(a => {
      const b = document.createElement('button');
      b.className = 'av' + (a === newAvatar ? ' on' : '');
      b.textContent = a;
      b.onclick = () => { newAvatar = a; renderAvatarPicker(); };
      box.appendChild(b);
    });
  }
  function switchProfile(id) {
    store.current = id;
    data = progressOf(id);
    save();
    closeOverlays();
    toMenu();
    speak(`Cześć ${player().name}!`, 'pl');
  }
  $('#btn-prof-add').onclick = () => { $('#prof-form').classList.add('open'); $('#btn-prof-add').style.display = 'none'; setTimeout(() => $('#new-name').focus(), 50); };
  $('#prof-close').onclick = closeOverlays;
  $('#new-ok').onclick = () => {
    const name = $('#new-name').value.trim();
    if (!name) { const i = $('#new-name'); i.classList.add('shake'); setTimeout(() => i.classList.remove('shake'), 400); i.focus(); return; }
    const p = newProfile();
    // a new sibling starts with the same parent settings as the current child
    if (store.current) p.settings = clone(data.settings);
    const id = 'p' + Date.now();
    store.players[id] = { name, avatar: newAvatar };
    game().players[id] = p;
    switchProfile(id);
  };

  // ---------------------------------------------------------------- parent gate + panel
  let gateAns = 0;
  function openGate() {
    const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
    gateAns = a * b;
    $('#gate-q').textContent = `${a} × ${b}`;
    $('#gate-a').value = '';
    $('#ov-gate').classList.add('show');
    setTimeout(() => $('#gate-a').focus(), 50);
  }
  $('#gate-ok').onclick = () => {
    if (+$('#gate-a').value === gateAns) { $('#ov-gate').classList.remove('show'); renderParent(); show('parent'); }
    else { $('#gate-a').value = ''; $('#gate-a').classList.add('shake'); setTimeout(() => $('#gate-a').classList.remove('shake'), 400); }
  };
  $('#gate-cancel').onclick = () => $('#ov-gate').classList.remove('show');

  const SETTINGS_UI = [
    { k: 'name', label: 'Imię', type: 'text' },
    { k: 'avatar', label: 'Zwierzątko gracza', type: 'select', opts: AVATARS.map(a => [a, a]) },
    { k: 'keyboard', label: 'Klawiatura na ekranie', type: 'select', opts: [['always', 'zawsze pokazuj następny klawisz'], ['error', 'podpowiadaj tylko po błędzie'], ['hidden', 'ukryta (po 3 błędach i tak pomoże)']] },
    { k: 'kbLayout', label: 'Układ klawiatury', type: 'select', opts: [['auto', `automatycznie (to urządzenie: ${APPLE ? 'Mac' : 'Windows / PC'})`], ['pc', 'Windows / PC (AltGr)'], ['mac', 'Mac, iPad, iPhone (⌘ i ⌥ option)']] },
    { k: 'fingerColors', label: 'Kolorowe strefy palców na klawiaturze', type: 'bool' },
    { k: 'hands', label: 'Pokazuj dłonie z podpowiedzią palca', type: 'bool' },
    { k: 'sound', label: 'Dźwięki', type: 'bool' },
    { k: 'speak', label: 'Czytaj słowa na głos (głos z przeglądarki)', type: 'bool' },
    { k: 'upper', label: 'Pokazuj słowa WIELKIMI LITERAMI', type: 'bool' },
    { k: 'requireShift', label: 'Wymagaj Shift przy wielkich literach', type: 'bool' },
    { k: 'translation', label: 'Pokazuj tłumaczenie (PL ↔ EN) pod obrazkiem', type: 'bool' },
    { k: 'breakMin', label: 'Przypomnienie o przerwie', type: 'select', num: true, opts: [[0, 'wyłączone'], [10, 'co 10 minut'], [15, 'co 15 minut'], [20, 'co 20 minut'], [30, 'co 30 minut']] },
    { k: 'showSpeed', label: 'Pokazuj tempo pisania w statystykach (tylko tutaj)', type: 'bool' },
  ];
  function renderParent() {
    const pl = $('#players');
    pl.innerHTML = '';
    const ids = Object.keys(store.players);
    ids.forEach(id => {
      const p = store.players[id];
      const row = document.createElement('div');
      row.className = 'player-row' + (id === store.current ? ' on' : '');
      row.innerHTML = `<span class="prof-av small">${p.avatar}</span><b>${esc(p.name)}</b><small>⭐ ${progressOf(id).stars}</small><span class="grow"></span>`;
      if (id !== store.current) {
        const sw = document.createElement('button'); sw.className = 'btn soft small'; sw.textContent = 'Pokaż ustawienia';
        sw.onclick = () => { store.current = id; data = progressOf(id); save(); renderParent(); };
        row.appendChild(sw);
      } else row.insertAdjacentHTML('beforeend', '<span class="hint-small">ustawienia i postępy poniżej ↓</span>');
      if (ids.length > 1) {
        const del = document.createElement('button'); del.className = 'btn danger small'; del.textContent = 'Usuń';
        del.onclick = () => {
          if (!confirm(`Usunąć gracza ${p.name} razem z jego postępami?`)) return;
          // the player leaves every game on klawiszek.pl
          delete store.players[id];
          Object.values(store.games).forEach(g => { if (g.players) delete g.players[id]; });
          if (store.current === id) { store.current = Object.keys(store.players)[0]; data = progressOf(store.current); }
          save(); renderParent();
        };
        row.appendChild(del);
      }
      pl.appendChild(row);
    });
    $('#settings-for').textContent = player().avatar + ' ' + player().name;
    $('#stats-for').textContent = player().avatar + ' ' + player().name;

    const box = $('#settings');
    box.innerHTML = '';
    SETTINGS_UI.forEach(s => {
      const row = document.createElement('label');
      row.className = 'set-row';
      const top = s.k === 'name' || s.k === 'avatar';
      const val = top ? player()[s.k] : data.settings[s.k];
      let input;
      if (s.type === 'bool') { input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!val; }
      else if (s.type === 'text') { input = document.createElement('input'); input.value = val || ''; input.maxLength = 20; }
      else { input = document.createElement('select'); s.opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(val)) o.selected = true; input.appendChild(o); }); }
      if (s.k === 'avatar') input.classList.add('emoji-select');
      input.onchange = () => {
        let v = s.type === 'bool' ? input.checked : input.value;
        if (s.num) v = +v;
        if (top) { v = String(v).trim(); if (!v) return; player()[s.k] = v; } else data.settings[s.k] = v;
        save();
        if (top) renderParent(); else { renderStats(); renderVoices(); }
      };
      row.innerHTML = `<span>${s.label}</span>`;
      row.appendChild(input);
      box.appendChild(row);
    });
    $('#custom-words').value = game().custom;
    $('#custom-msg').textContent = '';
    renderStats();
    renderVoices();
  }
  // which voices the browser offers, with a test button – helps tell a missing voice from a bug
  function renderVoices() {
    const box = $('#voices');
    if (!window.speechSynthesis) { box.innerHTML = '<p>Ta przeglądarka nie umie czytać na głos.</p>'; return; }
    const SAMPLE = { pl: 'Cześć! Tak brzmi polski głos.', en: 'Hello! This is the English voice.' };
    box.innerHTML = '';
    [['pl', '<span class="badge">PL</span> Polski'], ['en', '<span class="badge en">EN</span> Angielski']].forEach(([lang, label]) => {
      const vs = voicesFor(lang);
      const row = document.createElement('div');
      row.className = 'voice-row';
      row.innerHTML = `<b>${label}:</b> `;
      const chosen = data.settings.voice[lang] || '';
      const have = vs.some(v => v.name === chosen);
      if (vs.length) {
        // the chosen voice is tried first; the others stay as a backup if it fails
        const sel = document.createElement('select');
        sel.className = 'grow';
        const auto = voicesFor(lang, true)[0];
        const opts = [['', `automatycznie (${auto.name})`]]
          .concat(vs.slice().sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.name, v.name + (v.localService ? '' : ' 🌐')]));
        opts.forEach(([v, t]) => {
          const o = document.createElement('option');
          o.value = v; o.textContent = t;
          if (v === (have ? chosen : '')) o.selected = true;
          sel.appendChild(o);
        });
        sel.onchange = () => {
          data.settings.voice = Object.assign({}, data.settings.voice, { [lang]: sel.value });
          save();
          renderVoices();
          speak(SAMPLE[lang], lang);
        };
        row.appendChild(sel);
      } else {
        row.insertAdjacentHTML('beforeend', `<span class="grow">${voicesReady ? '❌ brak głosu' : '⏳ sprawdzam…'}</span>`);
      }
      const test = document.createElement('button');
      test.className = 'btn soft small';
      test.textContent = '🔊 Test';
      test.disabled = !vs.length || !data.settings.speak;
      test.title = data.settings.speak ? '' : 'Czytanie na głos jest wyłączone w ustawieniach';
      test.onclick = () => speak(SAMPLE[lang], lang);
      row.appendChild(test);
      box.appendChild(row);
      if (chosen && voicesReady && !have) {
        const warn = document.createElement('p');
        warn.className = 'hint-small';
        warn.textContent = `Wybrany głos „${chosen}” jest niedostępny w tej przeglądarce – gra używa innego.`;
        box.appendChild(warn);
      }
    });
  }
  function renderStats() {
    const st = data.stats;
    const total = st.keys + st.errors;
    const acc = total ? Math.round(100 * st.keys / total) : 0;
    const hard = Object.entries(st.perChar)
      .filter(([, v]) => v.err > 0)
      .map(([c, v]) => [c, v.err / (v.ok + v.err), v.err])
      .sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 10);
    const albumCats = allCategories().filter(c => c.kind !== 'sentence');
    const allItems = albumCats.reduce((n, c) => n + c.items.length, 0);
    const got = albumCats.reduce((n, c) => n + c.items.filter(it => data.collected[itemKey(c, it)]).length, 0);
    const days = Object.keys(st.days).length;
    const cpm = st.ms ? Math.round(st.chars / (st.ms / 60000)) : 0;
    const mathLines = window.MATH_CATEGORIES.filter(c => st.math[c.id]).map(c => {
      const m = st.math[c.id];
      return `${c.icon} ${c.name}: <b>${m.ok}</b>/${m.ok + m.err}`;
    });
    $('#stats').innerHTML = `
      <div class="stat-grid">
        <div><b>${st.words}</b><span>napisanych słów</span></div>
        <div><b>${acc}%</b><span>trafień za 1. razem</span></div>
        <div><b>${got}/${allItems}</b><span>naklejek w albumie</span></div>
        <div><b>${days}</b><span>${plural(days, 'dzień', 'dni', 'dni')} ćwiczeń</span></div>
        ${data.settings.showSpeed ? `<div><b>${cpm}</b><span>znaków na minutę (średnio)</span></div>` : ''}
      </div>
      <p><b>Litery do poćwiczenia:</b> ${hard.length ? hard.map(([c, r]) => `<span class="kbd small">${c === ' ' ? '␣' : esc(c)}</span> <small>${Math.round(r * 100)}% błędów</small>`).join(' &nbsp; ') : 'brak – świetnie! 🎉'}</p>
      ${mathLines.length ? `<p><b>Liczby (zadania bez pomyłki):</b> ${mathLines.join(' &nbsp; ')}</p>` : ''}`;
  }
  $('#btn-save-custom').onclick = () => {
    game().custom = $('#custom-words').value;
    save();
    const n = customCategory().items.length;
    $('#custom-msg').textContent = `Zapisano ✓ (${n} ${plural(n, 'słowo', 'słowa', 'słów')})`;
    renderStats();
  };
  $('#btn-reset').onclick = () => {
    if (!confirm(`Na pewno wyzerować gwiazdki, album i statystyki gracza ${player().name}? Ustawienia zostaną.`)) return;
    data.stars = 0; data.collected = {}; data.mathFacts = {}; data.stats = clone(PROFILE_DEFAULTS.stats);
    save(); renderStats();
  };

  // ---------------------------------------------------------------- backup to a file
  $('#btn-export').onclick = () => {
    const blob = new Blob([window.Klawiszek.toFile(store)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `klawiszek-postepy-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('#backup-msg').textContent = 'Zapisano ✓';
  };
  $('#btn-import').onclick = () => $('#import-file').click();
  $('#import-file').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    file.text().then(text => {
      const loaded = window.Klawiszek.fromFile(text);
      if (!loaded) { $('#backup-msg').textContent = 'To nie jest plik z postępami z klawiszek.pl (albo pochodzi z innej wersji gry).'; return; }
      const names = Object.values(loaded.players).map(p => p.avatar + ' ' + p.name).join(', ');
      if (!confirm(`Wczytać postępy z pliku (${names || 'brak graczy'})? Zastąpią to, co jest teraz w tej przeglądarce.`)) return;
      window.Klawiszek.save(loaded);
      store = loadStore();
      data = store.current ? progressOf(store.current) : newProfile();
      save();
      if (!store.current) { openProfiles(true); return; }
      renderParent();
      $('#backup-msg').textContent = 'Wczytano ✓';
    });
  };

  // ---------------------------------------------------------------- init
  if (TOUCH) $('#ov-ready .press').innerHTML = 'Gotowe? <b>Dotknij ekranu</b> 👆';
  if (store.current) { save(); renderMenu(); }
  else openProfiles(true);
  // once the browser has (or hasn't) loaded its voices, the menu can say if one is missing
  voicesLoaded().then(() => { voicesReady = true; if (screen === 'menu' && store.current) renderMenu(); });
})();
