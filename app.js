/* Żółwik Klawiszek – calm touch-typing game for kids. No timers, no pressure. */
(() => {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const STORE = 'zolwik-klawiszek-v2';
  const OLD_STORE = 'zolwik-klawiszek-v1';
  const DIACRITICS = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'x', 'ż': 'z' };
  const HAS_DIACRITIC = /[ąćęłńóśźż]/i;
  const LESSONS = window.LESSONS;
  const AVATARS = ['🐱', '🐶', '🦊', '🐼', '🐸', '🦄', '🐯', '🐰', '🐨', '🦁', '🐧', '🐙', '🐝', '🦖', '🐬', '🦉'];

  // ---------------------------------------------------------------- storage (one profile per child)
  const PROFILE_DEFAULTS = {
    name: '', avatar: '🐱', stars: 0, collected: {}, lessons: {},
    lang: 'pl', category: 'warmup', level: 1, roundLen: 10,
    settings: {
      keyboard: 'always',     // always | error | hidden
      fingerColors: true, hands: true, sound: true, speak: true,
      upper: false, translation: true, guess: false, breakMin: 20, showSpeed: false,
      requireShift: false, unlockAll: false,
    },
    stats: { words: 0, keys: 0, errors: 0, perChar: {}, ms: 0, chars: 0, days: {} },
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  function fillProfile(d) {
    const base = clone(PROFILE_DEFAULTS);
    if (!d) return base;
    return Object.assign(base, d, {
      settings: Object.assign(base.settings, d.settings || {}),
      stats: Object.assign(base.stats, d.stats || {}),
      lessons: d.lessons || {},
    });
  }
  function loadStore() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* ignore */ }
    if (s && s.profiles) {
      Object.keys(s.profiles).forEach(id => { s.profiles[id] = fillProfile(s.profiles[id]); });
      if (!s.profiles[s.current]) s.current = Object.keys(s.profiles)[0] || null;
      s.custom = s.custom || '';
      return s;
    }
    // migrate the single-player save from the first version
    let old = null;
    try { old = JSON.parse(localStorage.getItem(OLD_STORE)); } catch (e) { /* ignore */ }
    if (old) {
      const p = fillProfile(old);
      const custom = p.custom || '';
      delete p.custom;
      if (!p.name) p.name = 'Gracz';
      return { current: 'p1', profiles: { p1: p }, custom };
    }
    return { current: null, profiles: {}, custom: '' };
  }
  let store = loadStore();
  let data = store.current ? store.profiles[store.current] : fillProfile(null);
  function save() { try { localStorage.setItem(STORE, JSON.stringify(store)); } catch (e) { /* ignore */ } }

  // ---------------------------------------------------------------- categories
  function customCategory() {
    const items = (store.custom || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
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
  const itemKey = (cat, it) => (it._cat || cat.id) + ':' + (it.pl || it.en);

  const LEVELS = [
    { id: 1, name: 'Krótkie', icon: '🐣' },
    { id: 2, name: 'Średnie', icon: '🐥' },
    { id: 3, name: 'Długie', icon: '🦅' },
    { id: 4, name: 'Z polskimi literami', icon: 'ą ż' },
    { id: 5, name: 'Wszystko', icon: '🎲' },
  ];
  function tierOf(cat, text) {
    const len = cat.kind === 'sentence' ? text.length : text.replace(/ /g, '').length;
    if (len <= cat.tiers[0]) return 1;
    if (len <= cat.tiers[1]) return 2;
    return 3;
  }
  function pool(cat, level, lang) {
    return cat.items.filter(it => {
      const t = it[lang];
      if (!t) return false;
      const d = HAS_DIACRITIC.test(t);
      if (level === 5) return true;
      if (level === 4) return d;
      return !d && tierOf(cat, t) === level;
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
  const FINGER = {};
  const assign = (f, codes) => codes.split(' ').forEach(c => { FINGER[c] = f; });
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
  const HOME = { L5: 'a', L4: 's', L3: 'd', L2: 'f', R2: 'j', R3: 'k', R4: 'l', R5: ';' };
  const SYMBOL_CODES = { ' ': 'Space', '-': 'Minus', '=': 'Equal', ',': 'Comma', '.': 'Period', ';': 'Semicolon', "'": 'Quote', '/': 'Slash', '`': 'Backquote', '[': 'BracketLeft', ']': 'BracketRight' };
  const SHIFT_SYMBOLS = { '!': 'Digit1', '?': 'Slash', ':': 'Semicolon', '"': 'Quote', '_': 'Minus', '+': 'Equal', '(': 'Digit9', ')': 'Digit0' };
  const codeToChar = code => {
    if (/^Key[A-Z]$/.test(code)) return code[3].toLowerCase();
    if (/^Digit\d$/.test(code)) return code[5];
    if (code === 'Space') return ' ';
    if (code === 'Period') return '.';
    return null;
  };
  const isLetter = c => c.toLowerCase() !== c.toUpperCase();
  const caseMatters = () => G.forceShift || data.settings.requireShift;

  // What must be pressed to type character c?  -> { code, altgr, shift, base }
  function keyFor(c) {
    const lc = c.toLowerCase();
    const shift = isLetter(c) && c !== lc && caseMatters();
    if (DIACRITICS[lc]) return { code: 'Key' + DIACRITICS[lc].toUpperCase(), altgr: true, shift, base: DIACRITICS[lc] };
    if (/[a-z]/.test(lc)) return { code: 'Key' + lc.toUpperCase(), shift };
    if (/[0-9]/.test(c)) return { code: 'Digit' + c };
    if (SYMBOL_CODES[c]) return { code: SYMBOL_CODES[c] };
    if (SHIFT_SYMBOLS[c]) return { code: SHIFT_SYMBOLS[c], shift: true };
    return null;
  }
  const matches = (expected, key) => (isLetter(expected) && !caseMatters()) ? key.toLowerCase() === expected.toLowerCase() : key === expected;

  // known: Set of characters the child has learned (lesson mode) or null (everything available)
  // polish: show Polish letters on the AltGr keys (when known is null)
  function buildKeyboard(known, fresh, polish) {
    const kb = $('#keyboard');
    kb.innerHTML = '';
    const alt = {}; Object.entries(DIACRITICS).forEach(([d, b]) => { alt['Key' + b.toUpperCase()] = d; });
    const showAlt = code => alt[code] && (known ? known.has(alt[code]) : polish);
    ROWS.forEach(row => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      row.forEach(([code, label, w]) => {
        const k = document.createElement('div');
        k.className = 'key f-' + (FINGER[code] || 'none');
        if (label.length > 1) k.classList.add('mod');
        if (code === 'KeyF' || code === 'KeyJ') k.classList.add('bump');
        const ch = codeToChar(code);
        if (known && ch !== null && !known.has(ch) && !(alt[code] && known.has(alt[code]))) k.classList.add('locked');
        if (fresh && ((ch !== null && fresh.includes(ch)) || (alt[code] && fresh.includes(alt[code])))) k.classList.add('fresh');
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

  function speak(text, lang, queue) {
    if (!data.settings.speak || !window.speechSynthesis || !text) return;
    try {
      if (!queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'en' ? 'en-GB' : 'pl-PL';
      const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(lang === 'en' ? 'en' : 'pl'));
      if (v) u.voice = v;
      u.rate = 0.85;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();

  // ---------------------------------------------------------------- screens
  let screen = 'menu';
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + id));
    screen = id;
    window.scrollTo(0, 0);
  }
  const toMenu = () => { renderMenu(); show('menu'); };

  // ---------------------------------------------------------------- helpers
  function plural(n, one, few, many) {
    if (n === 1) return one;
    const d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && !(t >= 12 && t <= 14)) ? few : many;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const keyLabel = c => c === ' ' ? 'spacja' : c === '.' ? '.' : c.toUpperCase();

  // ---------------------------------------------------------------- lessons
  const lessonDone = i => !!(data.lessons[LESSONS[i].id] && data.lessons[LESSONS[i].id].done);
  const lessonUnlocked = i => data.settings.unlockAll || i === 0 || lessonDone(i - 1) || lessonDone(i);
  function nextLessonIndex() {
    const i = LESSONS.findIndex((l, k) => !lessonDone(k));
    return i === -1 ? LESSONS.length - 1 : i;
  }
  function knownSet(li) {
    const s = new Set(' ');
    LESSONS.slice(0, li + 1).forEach(l => [...l.keys].forEach(c => s.add(c)));
    return s;
  }
  function lessonCandidates() {
    const out = [];
    window.CATEGORIES.forEach(cat => {
      if (cat.kind === 'sentence') return;
      cat.items.forEach(it => { if (it.pl && !it.drill) out.push(Object.assign({}, it, { _cat: cat.id, _kind: cat.kind || null })); });
    });
    window.LESSON_WORDS.forEach(it => out.push(Object.assign({}, it, { _cat: 'lesson', _kind: null, noAlbum: true })));
    const seen = new Set();
    return out.filter(it => !seen.has(it.pl) && seen.add(it.pl));
  }
  function makeDrills(fresh, known, n) {
    const letters = [...known].filter(c => c !== ' ' && c !== '.');
    const out = [];
    if (fresh.length) {
      out.push(fresh.map(c => c.repeat(fresh.length > 3 ? 2 : 3)).join(' '));
      if (fresh.length > 1) out.push(fresh.slice(0, 3).join('') + ' ' + fresh.slice(0, 3).reverse().join(''));
      fresh.forEach(c => {
        const k = keyFor(c);
        const h = k && HOME[FINGER[k.code]];
        if (h && h !== c && known.has(h)) out.push(`${h}${c}${h} ${h}${c}${h}`);
      });
    }
    let guard = 0;
    while (new Set(out).size < n && guard++ < 80) {
      const groups = [];
      const g = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < g; i++) {
        const len = 2 + Math.floor(Math.random() * 2);
        let w = fresh.length ? pick(fresh) : pick(letters);
        while (w.length < len) w += pick(Math.random() < 0.5 && fresh.length ? fresh : letters);
        groups.push(shuffle([...w]).join(''));
      }
      out.push(groups.join(' '));
    }
    const uniq = [...new Set(out)];
    const icon = c => { const k = keyFor(c); return k && FINGER[k.code] && FINGER[k.code][0] === 'R' ? '👉' : '👈'; };
    return uniq.slice(0, n).map(t => ({ pl: t, en: t, e: fresh.length === 1 ? icon(fresh[0]) : '🤲', drill: true }));
  }
  function lessonItems(li) {
    const L = LESSONS[li];
    if (L.sentences) {
      const cat = window.CATEGORIES.find(c => c.id === 'sentences');
      let p = cat.items.filter(it => it.pl).map(it => Object.assign({}, it, { _cat: 'sentences', _kind: 'sentence', noAlbum: true }));
      if (!L.shift) p = p.filter(it => it.pl.length <= 16);
      return shuffle(p).slice(0, 8);
    }
    const known = knownSet(li);
    const fresh = [...L.keys].filter(c => c !== ' ');
    const fits = lessonCandidates().filter(it => [...it.pl].every(c => known.has(c)));
    const withNew = shuffle(fits.filter(it => fresh.some(c => it.pl.includes(c))));
    const review = shuffle(fits.filter(it => !fresh.some(c => it.pl.includes(c))));
    let words = withNew.slice(0, 6);
    if (words.length < 6) words = words.concat(review.slice(0, 6 - words.length));
    words.sort((a, b) => a.pl.length - b.pl.length);
    const drills = makeDrills(fresh, known, Math.max(4, 10 - words.length));
    return [...drills, ...words];
  }

  function renderPath() {
    const box = $('#path');
    box.innerHTML = '';
    const cur = nextLessonIndex();
    const done = LESSONS.filter((l, i) => lessonDone(i)).length;
    $('#path-progress').innerHTML = `Ukończone lekcje: <b>${done}</b> z ${LESSONS.length}` + (done === LESSONS.length ? ' 🏆 Cała ścieżka przebyta!' : '');
    let row = null;
    LESSONS.forEach((L, i) => {
      if (L.group) {
        const section = document.createElement('div');
        section.className = 'path-section';
        section.innerHTML = `<h2>${L.group}</h2>`;
        row = document.createElement('div');
        row.className = 'path-row';
        section.appendChild(row);
        box.appendChild(section);
      }
      const b = document.createElement('button');
      const unlocked = lessonUnlocked(i), isDone = lessonDone(i);
      const rec = data.lessons[L.id];
      const isCur = i === cur && !isDone;
      b.className = 'stone' + (isDone ? ' done' : '') + (isCur ? ' current' : '') + (unlocked ? '' : ' locked');
      const ks = [...L.keys].filter(c => c !== ' ');
      const label = L.sentences ? (L.shift ? 'Abc.' : 'abc.') : ks.length > 3 ? ks[0] + '–' + ks[ks.length - 1] : ks.map(keyLabel).join(' ');
      b.innerHTML = (isCur ? '<span class="stone-turtle">🐢</span>' : '') +
        `<span class="stone-num">${i + 1}</span><span class="stone-keys">${esc(label)}</span>` +
        `<span class="stone-state">${isDone ? (rec.perfect ? '🌟' : '⭐') : unlocked ? '▶' : '🔒'}</span>`;
      b.title = L.tip;
      b.onclick = () => {
        if (!unlocked) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; }
        startLesson(i);
      };
      row.appendChild(b);
    });
  }

  // ---------------------------------------------------------------- menu
  function renderMenu() {
    if (!store.current) return;
    $('#menu-stars').textContent = data.stars;
    $('#btn-player').innerHTML = `<span class="pl-avatar">${data.avatar}</span> ${esc(data.name)} <small>▾</small>`;
    $('#hello').innerHTML = `Cześć, <b>${esc(data.name)}</b>! 👋 Co dziś piszemy?`;
    $$('#lang-seg button').forEach(b => b.classList.toggle('on', b.dataset.lang === data.lang));
    $$('#len-seg button').forEach(b => b.classList.toggle('on', +b.dataset.len === data.roundLen));

    const ni = nextLessonIndex();
    const done = LESSONS.filter((l, i) => lessonDone(i)).length;
    const L = LESSONS[ni];
    $('#path-next').innerHTML = done === LESSONS.length
      ? 'Cała ścieżka przebyta! 🏆 Możesz powtarzać dowolne lekcje.'
      : `Następna: <b>lekcja ${ni + 1}</b> – ${L.sentences ? (L.shift ? 'zdania z wielką literą' : 'krótkie zdania') : 'nowe klawisze ' + [...L.keys].filter(c => c !== ' ').map(c => `<span class="kbd small">${keyLabel(c)}</span>`).join('')}`;
    $('#path-bar span').style.width = Math.round(100 * done / LESSONS.length) + '%';

    if (!catById(data.category).items.some(it => it[data.lang])) data.category = 'warmup';
    const grid = $('#cat-grid');
    grid.innerHTML = '';
    allCategories().forEach(cat => {
      const items = cat.items.filter(it => it[data.lang]);
      if (!items.length) return;
      const got = items.filter(it => data.collected[itemKey(cat, it)]).length;
      const b = document.createElement('button');
      b.className = 'cat' + (cat.id === data.category ? ' on' : '');
      const showProg = cat.id !== 'warmup' && cat.kind !== 'sentence';
      b.innerHTML = `<span class="cat-icon">${cat.icon}</span><span class="cat-name">${cat.name}</span>` +
        (cat.desc ? `<span class="cat-desc">${cat.desc}</span>` : '') +
        (showProg ? `<span class="cat-prog"><span style="width:${Math.round(100 * got / items.length)}%"></span></span>` : '');
      b.onclick = () => { data.category = cat.id; save(); renderMenu(); };
      grid.appendChild(b);
    });

    const cat = catById(data.category);
    const row = $('#level-row');
    row.innerHTML = '';
    let firstAvail = null;
    LEVELS.forEach(l => {
      if (l.id === 4 && data.lang === 'en') return;
      const n = pool(cat, l.id, data.lang).length;
      if (n && !firstAvail) firstAvail = l.id;
      const b = document.createElement('button');
      b.className = 'level' + (l.id === data.level ? ' on' : '');
      b.disabled = n === 0;
      const unit = cat.kind === 'sentence' ? plural(n, 'zdanie', 'zdania', 'zdań') : plural(n, 'słowo', 'słowa', 'słów');
      b.innerHTML = `<span class="lv-icon">${l.icon}</span><span>${l.name}</span><small>${n} ${unit}</small>`;
      b.onclick = () => { data.level = l.id; save(); renderMenu(); };
      row.appendChild(b);
    });
    if (!pool(cat, data.level, data.lang).length && firstAvail) { data.level = firstAvail; save(); renderMenu(); }
  }

  $('#lang-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.lang = b.dataset.lang; if (data.lang === 'en' && data.level === 4) data.level = 1; save(); renderMenu(); };
  $('#len-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.roundLen = +b.dataset.len; save(); renderMenu(); };
  $('#btn-start').onclick = () => startRound();
  $('#btn-path').onclick = () => { renderPath(); show('path'); };
  $('#btn-album').onclick = () => { renderAlbum(); show('album'); };
  $('#btn-parent').onclick = () => openGate();
  $('#btn-player').onclick = () => openProfiles();
  $$('[data-back]').forEach(b => { b.onclick = toMenu; });

  // ---------------------------------------------------------------- game state
  const G = {
    mode: 'free', li: 0, cat: null, words: [], idx: 0, item: null, target: '', pos: 0,
    errHere: 0, errWord: 0, locked: true, ready: false, wordStart: 0, forceShift: false,
    results: [], newOnes: [], lastBreak: Date.now(), lastTyped: 0, breakOpen: false, nextTimer: 0,
  };

  function startRound() {
    G.mode = 'free'; G.forceShift = false;
    G.cat = catById(data.category);
    const p = shuffle(pool(G.cat, data.level, data.lang).slice());
    // new (not yet collected) words first, so the album keeps growing
    p.sort((a, b) => (!!data.collected[itemKey(G.cat, a)]) - (!!data.collected[itemKey(G.cat, b)]));
    const words = [];
    while (words.length < data.roundLen && p.length) words.push(...p.slice(0, data.roundLen - words.length));
    G.words = shuffle(words);
    buildKeyboard(null, null, data.lang === 'pl');
    beginGame(readyFreeHTML);
  }

  function startLesson(li) {
    G.mode = 'lesson'; G.li = li;
    const L = LESSONS[li];
    G.forceShift = !!L.shift;
    G.cat = { id: 'lesson', tiers: [4, 6], kind: null, items: [] };
    G.words = lessonItems(li);
    const fresh = L.shift ? [] : [...L.keys];
    buildKeyboard(L.sentences ? null : knownSet(li), fresh, true); // lessons are always in Polish
    if (L.shift) ['ShiftLeft', 'ShiftRight'].forEach(c => keyEl(c).classList.add('fresh'));
    beginGame(lessonIntroHTML(li));
  }

  const readyFreeHTML = $('#ov-ready .card').innerHTML;
  function lessonIntroHTML(li) {
    const L = LESSONS[li];
    let keys = [...L.keys].map(c => {
      const k = keyFor(c);
      const f = k ? FINGER[k.code] : 'R1';
      const fname = c === ' ' ? 'kciuk' : FINGER_NAME[f];
      return `<div class="intro-key"><span class="kbd big f-${f}">${keyLabel(c)}</span><small>${k && k.altgr ? 'AltGr + ' + k.base.toUpperCase() : fname}</small></div>`;
    }).join('');
    if (L.shift) keys = `<div class="intro-key"><span class="kbd big wide f-L5">Shift</span><small>mały palec drugiej ręki</small></div>`;
    return `<div class="lesson-tag">Lekcja ${li + 1} z ${LESSONS.length}</div>
      <h2>${L.sentences ? (L.shift ? 'Wielka litera na początku zdania' : 'Krótkie zdania') : 'Nowe klawisze'}</h2>
      <div class="intro-keys">${keys}</div>
      <p class="intro-tip"><span>🐢</span> ${L.tip}</p>
      <p>Najpierw połóż palce na swoich miejscach: wskazujące na <span class="kbd small">F</span> i <span class="kbd small">J</span> (poczujesz kreseczki).</p>
      <p class="press">Gotowe? Naciśnij <span class="kbd wide">SPACJĘ</span> kciukiem</p>`;
  }

  function beginGame(introHTML) {
    G.idx = 0; G.results = []; G.newOnes = [];
    $('#ov-ready .card').innerHTML = introHTML;
    buildHands(); applyVisibility();
    show('game');
    renderProgress();
    $('#game-stars').textContent = data.stars;
    $('#game-player').textContent = data.avatar;
    showWord(true);
    G.ready = false; G.locked = true;
    $('#ov-ready').classList.add('show');
    highlightHome();
  }

  function applyVisibility() {
    const s = data.settings;
    document.body.classList.toggle('no-colors', !s.fingerColors);
    $('#keyboard').classList.toggle('hidden', s.keyboard === 'hidden');
    $$('.hand').forEach(h => h.classList.toggle('hidden', !s.hands));
  }

  function renderProgress() {
    $('#progress').innerHTML = G.words.map((w, i) =>
      `<span class="dot ${i < G.idx ? 'done' : i === G.idx ? 'cur' : ''}">${i < G.idx ? '⭐' : ''}</span>`).join('');
  }

  function pictureHTML(item, lang) {
    const kind = item._kind !== undefined ? item._kind : G.cat.kind;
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

  const textOf = item => G.mode === 'lesson' ? item.pl : item[data.lang];
  const speakLang = () => G.mode === 'lesson' ? 'pl' : data.lang;

  function showWord(silent) {
    G.item = G.words[G.idx];
    G.target = textOf(G.item);
    G.pos = 0; G.errHere = 0; G.errWord = 0; G.wordStart = 0;
    const pic = $('#picture');
    pic.innerHTML = pictureHTML(G.item, speakLang());
    pic.classList.remove('pop'); void pic.offsetWidth; pic.classList.add('pop');
    const lang = speakLang();
    const other = lang === 'en' ? G.item.pl : G.item.en;
    const kind = G.item._kind !== undefined ? G.item._kind : G.cat.kind;
    const showTr = data.settings.translation && other && other !== G.target && !G.item.drill && kind !== 'digits';
    $('#translation').textContent = showTr ? (lang === 'en' ? 'po polsku: ' : 'po angielsku: ') + other : '';
    renderWord();
    say(G.item.drill ? pick(['Ćwiczymy palce! 🖐️', 'Patrz na ekran, nie na palce 👀', 'Powoli i dokładnie 🐢', 'Po każdym klawiszu palce wracają do domku 🏠'])
      : kind === 'sentence' ? pick(['Całe zdanie! Spokojnie, słowo po słowie 🐢', 'Pamiętaj o spacji między słowami 👍', 'Na końcu kropka – prawy palec serdeczny.'])
        : pick(START_MSG));
    updateKeyHints();
    if (!silent) speakCurrent();
  }
  const START_MSG = ['Nie ma pośpiechu 🙂', 'Powoli i dokładnie – tak piszą mistrzowie!', 'Patrz na ekran, palce same znajdą drogę 👀', 'Masz mnóstwo czasu 🐢', 'Spokojnie, krok po kroku.'];
  const OK_MSG = ['Brawo!', 'Super!', 'Pięknie!', 'Świetnie!', 'Ekstra!', 'Tak trzymaj!', 'Wspaniale!', 'Mistrzowsko!'];
  function speakCurrent() {
    if (!G.item || G.item.drill) return;
    speak(G.target, speakLang());
  }

  function renderWord() {
    const up = data.settings.upper && !caseMatters(); // when Shift is practised, show real capitals
    const guess = data.settings.guess && !G.item.drill && G.mode === 'free';
    const w = $('#word');
    w.innerHTML = '';
    let group = document.createElement('span');
    group.className = 'wgroup';
    w.appendChild(group);
    [...G.target].forEach((ch, i) => {
      const s = document.createElement('span');
      let shown = up ? ch.toUpperCase() : ch;
      s.className = 'ch';
      if (ch === ' ') { s.classList.add('space'); shown = '␣'; }
      if (i < G.pos) s.classList.add('done');
      else if (i === G.pos) s.classList.add('cur');
      else s.classList.add('todo');
      if (guess && i >= G.pos && !(i === G.pos && G.errHere > 0) && ch !== ' ' && ch !== '.') { s.classList.add('hiddench'); shown = '?'; }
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
  function highlightHome() {
    clearKeyHints();
    ['KeyF', 'KeyJ'].forEach(c => { const k = keyEl(c); if (k) k.classList.add('target'); });
    ['fg-L2', 'fg-R2'].forEach(id => { const f = document.getElementById(id); if (f) f.classList.add('active'); });
  }
  const keyEl = code => document.querySelector(`.key[data-code="${code}"]`);
  function updateKeyHints() {
    clearKeyHints();
    const s = data.settings;
    if (G.pos >= G.target.length) return;
    const showKb = s.keyboard === 'always' || (s.keyboard !== 'hidden' && G.errHere > 0) || G.errHere >= 3;
    const kf = keyFor(G.target[G.pos]);
    if (!kf) return;
    $('#keyboard').classList.toggle('hidden', !(s.keyboard !== 'hidden' || G.errHere >= 3));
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
    if (c === ' ') return 'Teraz <b>spacja</b> – naciśnij ją kciukiem 👍';
    if (c === '.') return 'Teraz <b>kropka</b> – prawy palec serdeczny, w dół od L 👉';
    if (!kf) return `Szukamy znaku „<b>${esc(shown)}</b>”.`;
    const finger = FINGER_NAME[FINGER[kf.code]];
    const shiftSide = FINGER[kf.code][0] === 'L' ? 'prawy' : 'lewy';
    if (kf.altgr) {
      const base = kf.base.toUpperCase();
      if (kf.shift) return `Wielkie „<b>${esc(c)}</b>”: przytrzymaj <b>Shift</b> i <b>prawy Alt</b>, potem naciśnij <b>${base}</b>.`;
      const pre = pressed && pressed.toLowerCase() === kf.base ? 'Prawie! To polska litera. ' : '';
      return `${pre}Przytrzymaj <b>prawy Alt</b> (AltGr) kciukiem i naciśnij <b>${base}</b> – wyjdzie „<b>${esc(shown)}</b>”.`;
    }
    if (kf.shift && isLetter(c)) {
      const pre = pressed && pressed === c.toLowerCase() ? 'Prawie! Potrzebna wielka litera. ' : '';
      return `${pre}Przytrzymaj <b>${shiftSide} Shift</b> małym palcem i naciśnij <b>${c}</b>.`;
    }
    if (kf.shift) return `„<b>${esc(c)}</b>” – przytrzymaj <b>Shift</b> drugą ręką i naciśnij klawisz. Palec: ${finger}.`;
    return `Szukamy „<b>${esc(shown)}</b>” – ${finger} ${FINGER[kf.code][0] === 'L' ? '👈' : '👉'}`;
  }

  // ---------------------------------------------------------------- typing
  const IGNORE = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Dead', 'Process', 'Unidentified', 'NumLock', 'Fn', 'OS', 'ContextMenu']);

  document.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
      if (e.key === 'Enter') {
        if (e.target.id === 'gate-a') $('#gate-ok').click();
        if (e.target.id === 'new-name') $('#new-ok').click();
      }
      return;
    }
    if ($('#ov-profiles.show') || $('#ov-gate.show')) {
      if (e.key === 'Escape' && store.current) closeOverlays();
      return;
    }
    if (screen === 'end') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); endPrimary(); }
      else if (e.key === 'Escape') endBack();
      return;
    }
    if (screen === 'menu') {
      if (e.key === 'Enter') { e.preventDefault(); startRound(); }
      return;
    }
    if (screen === 'path') {
      if (e.key === 'Enter') { e.preventDefault(); startLesson(nextLessonIndex()); }
      else if (e.key === 'Escape') toMenu();
      return;
    }
    if ((screen === 'album' || screen === 'parent') && e.key === 'Escape') { toMenu(); return; }
    if (screen !== 'game') return;

    if (e.key === 'Escape') { quitGame(); return; }
    if (G.breakOpen) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); closeBreak(); } return; }
    if (!G.ready) {
      if (e.key === ' ') {
        e.preventDefault();
        // the break clock counts typing time only: after 5+ minutes away from the game it starts afresh
        if (Date.now() - G.lastTyped > 5 * 60000) G.lastBreak = Date.now();
        G.lastTyped = Date.now();
        G.ready = true; G.locked = false;
        $('#ov-ready').classList.remove('show');
        showWord(false);
      }
      return;
    }
    if (IGNORE.has(e.key) || (e.ctrlKey && !e.altKey) || e.metaKey) return;
    if (e.key.length > 1 && !['Enter', 'Backspace', 'Tab'].includes(e.key)) return;
    e.preventDefault();
    if (G.locked || e.repeat) return;

    const expected = G.target[G.pos];
    G.lastTyped = Date.now();
    if (!G.wordStart) G.wordStart = performance.now();
    if (matches(expected, e.key)) {
      stat(expected, true);
      G.pos++; G.errHere = 0;
      sndOk();
      flashKey(e.code, 'good');
      renderWord();
      if (G.pos >= G.target.length) { wordDone(); return; }
      if (G.target[G.pos - 1] === ' ' || Math.random() < 0.12) say(pick(['Dobrze!', 'Tak jest!', 'Ładnie!', '👍', 'Super!']));
      else if ($('#bubble').classList.contains('oops')) say(pick(['Jest! 🙂', 'Udało się!', 'Właśnie tak!']));
      updateKeyHints();
    } else {
      if (e.key === 'Backspace') { say('Nie trzeba niczego kasować 🙂 ' + hintFor(expected), 'oops'); return; }
      stat(expected, false);
      G.errHere++; G.errWord++;
      sndOops();
      flashKey(e.code, 'bad');
      renderWord();
      const w = $('#word .ch.cur'); if (w) w.classList.add('shake');
      const hint = hintFor(expected, e.key);
      const lead = G.errHere >= 3 ? 'Pomogę ci! ' : hint.startsWith('Prawie') ? '' : pick(['Nic nie szkodzi! ', 'Spróbuj jeszcze raz. ', 'Spokojnie 🐢 ', '']);
      say(lead + hint, 'oops');
      updateKeyHints();
    }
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
    const key = itemKey(G.cat, G.item);
    const albumItem = !G.item.drill && !G.item.noAlbum && (G.item._kind || G.cat.kind) !== 'sentence';
    const isNew = albumItem && !data.collected[key];
    if (albumItem) data.collected[key] = true;
    data.stars++;
    const st = data.stats;
    st.words++;
    st.chars += G.target.length;
    st.ms += Math.min(performance.now() - G.wordStart, 120000);
    const day = new Date().toISOString().slice(0, 10);
    st.days[day] = (st.days[day] || 0) + 1;
    save();
    G.results.push({ item: G.item, text: G.target, perfect: G.errWord === 0 });
    if (isNew) G.newOnes.push(G.item);
    $('#game-stars').textContent = data.stars;
    $('#word').classList.add('celebrate');
    sndWord();
    confetti(G.errWord === 0);
    say((isNew ? '🎁 Nowa naklejka! ' : '') + pick(OK_MSG) + ' ⭐', 'yay');
    if (!G.item.drill && data.settings.speak) setTimeout(() => speak(G.target, speakLang()), 150);
    G.nextTimer = setTimeout(() => {
      G.nextTimer = 0;
      $('#word').classList.remove('celebrate');
      G.idx++;
      renderProgress();
      if (G.idx >= G.words.length) { endRound(); return; }
      if (data.settings.breakMin && Date.now() - G.lastBreak > data.settings.breakMin * 60000) { openBreak(); return; }
      showWord(false);
      G.locked = false;
    }, G.target.length > 16 ? 1900 : 1500);
  }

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
    if (G.nextTimer) { clearTimeout(G.nextTimer); G.nextTimer = 0; }
    $('#word').classList.remove('celebrate');
    G.breakOpen = false;
    $('#ov-ready').classList.remove('show');
    $('#ov-break').classList.remove('show');
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (G.mode === 'lesson') { renderPath(); show('path'); } else toMenu();
  }
  $('#btn-quit').onclick = quitGame;
  $('#btn-say').onclick = e => { e.currentTarget.blur(); speakCurrent(); };

  // ---------------------------------------------------------------- end of round / lesson
  function endRound() {
    show('end');
    const n = G.results.length;
    const perfectAll = G.results.every(r => r.perfect);
    const name = data.name ? ', ' + data.name : '';
    if (G.mode === 'lesson') {
      const L = LESSONS[G.li];
      const prev = data.lessons[L.id];
      data.lessons[L.id] = { done: true, perfect: perfectAll || !!(prev && prev.perfect) };
      save();
      const last = G.li >= LESSONS.length - 1;
      $('#end-title').textContent = (last ? 'Cała ścieżka przebyta' : `Lekcja ${G.li + 1} ukończona`) + name + '!';
      const fresh = [...L.keys].filter(c => c !== ' ');
      $('#end-sub').innerHTML = L.sentences
        ? (L.shift ? 'Umiesz już pisać zdania z wielką literą! ✍️' : 'Umiesz już pisać całe zdania! ✍️')
        : `Nowe klawisze: ${fresh.map(c => `<span class="kbd small">${keyLabel(c)}</span>`).join(' ')} – już je znasz! Zdobyte ⭐: <b>${n}</b>`;
      $('#btn-again').textContent = last ? 'Ścieżka 🗺️' : 'Następna lekcja ▶';
      $('#btn-menu').textContent = 'Powtórz lekcję';
      $('#end-keys-hint').textContent = 'Enter – dalej · Esc – ścieżka';
      $('#end-trophy').textContent = last ? '🏆' : pick(['🏅', '🎖️', '🌟', '🏆']);
    } else {
      $('#end-title').textContent = pick(['Brawo', 'Super', 'Wspaniale', 'Świetna robota']) + name + '!';
      const unit = G.cat.kind === 'sentence' ? plural(n, 'zdanie', 'zdania', 'zdań') : plural(n, 'słowo', 'słowa', 'słów');
      $('#end-sub').innerHTML = `Napisałeś/aś <b>${n}</b> ${unit} i zdobyłeś/aś <b>${n}</b> ⭐`;
      $('#btn-again').textContent = 'Jeszcze raz ▶';
      $('#btn-menu').textContent = 'Menu';
      $('#end-keys-hint').textContent = 'Enter – jeszcze raz · Esc – menu';
      $('#end-trophy').textContent = '🏆';
    }
    $('#end-words').innerHTML = G.results.map(r =>
      `<div class="end-word ${r.perfect ? 'perfect' : ''}" title="${r.perfect ? 'Bez ani jednej pomyłki!' : ''}">
        <span class="ew-pic">${r.item.color ? `<span class="mini-swatch" style="background:${r.item.color}"></span>` : (r.item.e || (r.item.n !== undefined ? r.item.n : '🔢'))}</span>
        <span>${esc(data.settings.upper && !caseMatters() ? r.text.toUpperCase() : r.text)}</span>${r.perfect ? '<span class="sparkle">✨</span>' : ''}</div>`).join('');
    $('#end-new').innerHTML = G.newOnes.length
      ? `<p class="new-stickers">🎁 Nowe naklejki w albumie: ${G.newOnes.map(i => i.e || (i.color ? '🎨' : '🔢')).join(' ')}</p>` : '';
    sndWord();
    setTimeout(() => confetti(true), 200);
  }
  function endPrimary() {
    if (G.mode === 'lesson') {
      if (G.li >= LESSONS.length - 1) { renderPath(); show('path'); } else startLesson(G.li + 1);
    } else startRound();
  }
  function endBack() {
    if (G.mode === 'lesson') { renderPath(); show('path'); } else toMenu();
  }
  $('#btn-again').onclick = endPrimary;
  $('#btn-menu').onclick = () => { if (G.mode === 'lesson') startLesson(G.li); else toMenu(); };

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

  // ---------------------------------------------------------------- album
  let albumCat = 'animals';
  function renderAlbum() {
    const tabs = $('#album-tabs');
    const cats = allCategories().filter(c => c.id !== 'warmup' && c.kind !== 'sentence');
    if (!cats.find(c => c.id === albumCat)) albumCat = cats[0].id;
    tabs.innerHTML = '';
    cats.forEach(c => {
      const got = c.items.filter(it => data.collected[itemKey(c, it)]).length;
      const b = document.createElement('button');
      b.className = 'tab' + (c.id === albumCat ? ' on' : '');
      b.innerHTML = `${c.icon} ${c.name} <small>${got}/${c.items.length}</small>`;
      b.onclick = () => { albumCat = c.id; renderAlbum(); };
      tabs.appendChild(b);
    });
    const cat = catById(albumCat);
    const grid = $('#album-grid');
    grid.innerHTML = '';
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

  // ---------------------------------------------------------------- profiles (siblings & friends)
  let newAvatar = AVATARS[0];
  function closeOverlays() { $$('.overlay.show').forEach(o => { if (o.id !== 'ov-ready' && o.id !== 'ov-break') o.classList.remove('show'); }); }
  function openProfiles(createOnly) {
    const ov = $('#ov-profiles');
    const ids = Object.keys(store.profiles);
    const first = ids.length === 0;
    $('#prof-title').innerHTML = first ? 'Cześć! Jestem Żółwik. 🐢' : 'Kto dziś pisze?';
    $('#prof-intro').innerHTML = first ? 'Będziemy razem uczyć się pisać na klawiaturze – <b>powoli i bez pośpiechu</b>.<br>Jak masz na imię? Wybierz też swoje zwierzątko.' : '';
    const list = $('#prof-list');
    list.innerHTML = '';
    ids.forEach(id => {
      const p = store.profiles[id];
      const b = document.createElement('button');
      b.className = 'prof' + (id === store.current ? ' on' : '');
      const doneL = LESSONS.filter(l => p.lessons[l.id] && p.lessons[l.id].done).length;
      b.innerHTML = `<span class="prof-av">${p.avatar}</span><b>${esc(p.name)}</b><small>⭐ ${p.stars} · 🗺️ ${doneL}/${LESSONS.length}</small>`;
      b.onclick = () => switchProfile(id);
      list.appendChild(b);
    });
    const showForm = first || createOnly === true;
    $('#prof-form').classList.toggle('open', showForm);
    $('#btn-prof-add').style.display = showForm ? 'none' : '';
    $('#prof-close').style.display = first ? 'none' : '';
    const used = new Set(ids.map(id => store.profiles[id].avatar));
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
    data = store.profiles[id];
    save();
    closeOverlays();
    toMenu();
    speak(`Cześć ${data.name}!`, 'pl');
  }
  $('#btn-prof-add').onclick = () => { $('#prof-form').classList.add('open'); $('#btn-prof-add').style.display = 'none'; setTimeout(() => $('#new-name').focus(), 50); };
  $('#prof-close').onclick = closeOverlays;
  $('#new-ok').onclick = () => {
    const name = $('#new-name').value.trim();
    if (!name) { const i = $('#new-name'); i.classList.add('shake'); setTimeout(() => i.classList.remove('shake'), 400); i.focus(); return; }
    const p = fillProfile(null);
    p.name = name; p.avatar = newAvatar;
    // a new sibling starts with the same parent settings as the current child
    if (store.current) p.settings = clone(store.profiles[store.current].settings);
    const id = 'p' + Date.now();
    store.profiles[id] = p;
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
    { k: 'fingerColors', label: 'Kolorowe strefy palców na klawiaturze', type: 'bool' },
    { k: 'hands', label: 'Pokazuj dłonie z podpowiedzią palca', type: 'bool' },
    { k: 'sound', label: 'Dźwięki', type: 'bool' },
    { k: 'speak', label: 'Czytaj słowa na głos (głos z przeglądarki)', type: 'bool' },
    { k: 'upper', label: 'Pokazuj słowa WIELKIMI LITERAMI', type: 'bool' },
    { k: 'requireShift', label: 'Wymagaj Shift przy wielkich literach (swobodna gra)', type: 'bool' },
    { k: 'translation', label: 'Pokazuj tłumaczenie (PL ↔ EN) pod obrazkiem', type: 'bool' },
    { k: 'guess', label: 'Tryb zgadywania – ukryj słowo, zostaw obrazek (swobodna gra)', type: 'bool' },
    { k: 'unlockAll', label: 'Odblokuj wszystkie lekcje na ścieżce', type: 'bool' },
    { k: 'breakMin', label: 'Przypomnienie o przerwie', type: 'select', num: true, opts: [[0, 'wyłączone'], [10, 'co 10 minut'], [15, 'co 15 minut'], [20, 'co 20 minut'], [30, 'co 30 minut']] },
    { k: 'showSpeed', label: 'Pokazuj tempo pisania w statystykach (tylko tutaj)', type: 'bool' },
  ];
  function renderParent() {
    const pl = $('#players');
    pl.innerHTML = '';
    const ids = Object.keys(store.profiles);
    ids.forEach(id => {
      const p = store.profiles[id];
      const row = document.createElement('div');
      row.className = 'player-row' + (id === store.current ? ' on' : '');
      row.innerHTML = `<span class="prof-av small">${p.avatar}</span><b>${esc(p.name)}</b><small>⭐ ${p.stars}</small><span class="grow"></span>`;
      if (id !== store.current) {
        const sw = document.createElement('button'); sw.className = 'btn soft small'; sw.textContent = 'Pokaż ustawienia';
        sw.onclick = () => { store.current = id; data = store.profiles[id]; save(); renderParent(); };
        row.appendChild(sw);
      } else row.insertAdjacentHTML('beforeend', '<span class="hint-small">ustawienia i postępy poniżej ↓</span>');
      if (ids.length > 1) {
        const del = document.createElement('button'); del.className = 'btn danger small'; del.textContent = 'Usuń';
        del.onclick = () => {
          if (!confirm(`Usunąć gracza ${p.name} razem z jego postępami?`)) return;
          delete store.profiles[id];
          if (store.current === id) { store.current = Object.keys(store.profiles)[0]; data = store.profiles[store.current]; }
          save(); renderParent();
        };
        row.appendChild(del);
      }
      pl.appendChild(row);
    });
    $('#settings-for').textContent = data.avatar + ' ' + data.name;
    $('#stats-for').textContent = data.avatar + ' ' + data.name;

    const box = $('#settings');
    box.innerHTML = '';
    SETTINGS_UI.forEach(s => {
      const row = document.createElement('label');
      row.className = 'set-row';
      const top = s.k === 'name' || s.k === 'avatar';
      const val = top ? data[s.k] : data.settings[s.k];
      let input;
      if (s.type === 'bool') { input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!val; }
      else if (s.type === 'text') { input = document.createElement('input'); input.value = val || ''; input.maxLength = 20; }
      else { input = document.createElement('select'); s.opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(val)) o.selected = true; input.appendChild(o); }); }
      if (s.k === 'avatar') input.classList.add('emoji-select');
      input.onchange = () => {
        let v = s.type === 'bool' ? input.checked : input.value;
        if (s.num) v = +v;
        if (top) { v = String(v).trim(); if (!v) return; data[s.k] = v; } else data.settings[s.k] = v;
        save();
        if (top) renderParent(); else renderStats();
      };
      row.innerHTML = `<span>${s.label}</span>`;
      row.appendChild(input);
      box.appendChild(row);
    });
    $('#custom-words').value = store.custom || '';
    $('#custom-msg').textContent = '';
    renderStats();
  }
  function renderStats() {
    const st = data.stats;
    const total = st.keys + st.errors;
    const acc = total ? Math.round(100 * st.keys / total) : 0;
    const hard = Object.entries(st.perChar)
      .filter(([, v]) => v.err > 0)
      .map(([c, v]) => [c, v.err / (v.ok + v.err), v.err])
      .sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 10);
    const albumCats = allCategories().filter(c => c.id !== 'warmup' && c.kind !== 'sentence');
    const allItems = albumCats.reduce((n, c) => n + c.items.length, 0);
    const got = albumCats.reduce((n, c) => n + c.items.filter(it => data.collected[itemKey(c, it)]).length, 0);
    const days = Object.keys(st.days).length;
    const cpm = st.ms ? Math.round(st.chars / (st.ms / 60000)) : 0;
    const doneL = LESSONS.filter((l, i) => lessonDone(i)).length;
    $('#stats').innerHTML = `
      <div class="stat-grid">
        <div><b>${doneL}/${LESSONS.length}</b><span>lekcji na ścieżce</span></div>
        <div><b>${st.words}</b><span>napisanych słów</span></div>
        <div><b>${acc}%</b><span>trafień za 1. razem</span></div>
        <div><b>${got}/${allItems}</b><span>naklejek w albumie</span></div>
        <div><b>${days}</b><span>${plural(days, 'dzień', 'dni', 'dni')} ćwiczeń</span></div>
        ${data.settings.showSpeed ? `<div><b>${cpm}</b><span>znaków na minutę (średnio)</span></div>` : ''}
      </div>
      <p><b>Litery do poćwiczenia:</b> ${hard.length ? hard.map(([c, r]) => `<span class="kbd small">${c === ' ' ? '␣' : esc(c)}</span> <small>${Math.round(r * 100)}% błędów</small>`).join(' &nbsp; ') : 'brak – świetnie! 🎉'}</p>`;
  }
  $('#btn-save-custom').onclick = () => {
    store.custom = $('#custom-words').value;
    save();
    const n = customCategory().items.length;
    $('#custom-msg').textContent = `Zapisano ✓ (${n} ${plural(n, 'słowo', 'słowa', 'słów')})`;
    renderStats();
  };
  $('#btn-reset').onclick = () => {
    if (!confirm(`Na pewno wyzerować gwiazdki, album, lekcje i statystyki gracza ${data.name}? Ustawienia zostaną.`)) return;
    data.stars = 0; data.collected = {}; data.lessons = {}; data.stats = clone(PROFILE_DEFAULTS.stats);
    save(); renderStats();
  };

  // ---------------------------------------------------------------- init
  if (store.current) { save(); renderMenu(); }
  else openProfiles(true);
})();
