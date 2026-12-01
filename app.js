/* Żółwik Klawiszek – calm touch-typing game for kids. No timers, no pressure. */
(() => {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const STORE = 'zolwik-klawiszek-v1';
  const DIACRITICS = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'x', 'ż': 'z' };
  const HAS_DIACRITIC = /[ąćęłńóśźż]/i;

  // ---------------------------------------------------------------- storage
  const DEFAULTS = {
    name: '', stars: 0, collected: {}, custom: '',
    lang: 'pl', category: 'warmup', level: 1, roundLen: 10,
    settings: {
      keyboard: 'always',     // always | error | hidden
      fingerColors: true, hands: true, sound: true, speak: true,
      upper: false, translation: true, guess: false, breakMin: 20, showSpeed: false,
    },
    stats: { words: 0, keys: 0, errors: 0, perChar: {}, ms: 0, chars: 0, days: {} },
  };
  let data = load();
  function load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* ignore */ }
    const base = JSON.parse(JSON.stringify(DEFAULTS));
    if (!d) return base;
    return Object.assign(base, d, {
      settings: Object.assign(base.settings, d.settings || {}),
      stats: Object.assign(base.stats, d.stats || {}),
    });
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) { /* ignore */ } }

  // ---------------------------------------------------------------- categories
  function customCategory() {
    const items = (data.custom || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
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

  const LEVELS = [
    { id: 1, name: 'Krótkie', icon: '🐣' },
    { id: 2, name: 'Średnie', icon: '🐥' },
    { id: 3, name: 'Długie', icon: '🦅' },
    { id: 4, name: 'Z polskimi literami', icon: 'ą ż' },
    { id: 5, name: 'Wszystko', icon: '🎲' },
  ];
  function tierOf(cat, text) {
    const len = text.replace(/ /g, '').length;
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
  const SYMBOL_CODES = { ' ': 'Space', '-': 'Minus', '=': 'Equal', ',': 'Comma', '.': 'Period', ';': 'Semicolon', "'": 'Quote', '/': 'Slash', '`': 'Backquote', '[': 'BracketLeft', ']': 'BracketRight' };
  const SHIFT_SYMBOLS = { '!': 'Digit1', '?': 'Slash', ':': 'Semicolon', '"': 'Quote', '_': 'Minus', '+': 'Equal', '(': 'Digit9', ')': 'Digit0' };

  // What must be pressed to type character c?  -> { code, altgr, shift, base }
  function keyFor(c) {
    const lc = c.toLowerCase();
    if (DIACRITICS[lc]) return { code: 'Key' + DIACRITICS[lc].toUpperCase(), altgr: true, base: DIACRITICS[lc] };
    if (/[a-z]/.test(lc)) return { code: 'Key' + lc.toUpperCase() };
    if (/[0-9]/.test(c)) return { code: 'Digit' + c };
    if (SYMBOL_CODES[c]) return { code: SYMBOL_CODES[c] };
    if (SHIFT_SYMBOLS[c]) return { code: SHIFT_SYMBOLS[c], shift: true };
    return null;
  }
  const isLetter = c => c.toLowerCase() !== c.toUpperCase();
  const matches = (expected, key) => isLetter(expected) ? key.toLowerCase() === expected.toLowerCase() : key === expected;

  function buildKeyboard() {
    const kb = $('#keyboard');
    kb.innerHTML = '';
    const alt = {}; Object.entries(DIACRITICS).forEach(([d, b]) => { alt['Key' + b.toUpperCase()] = d; });
    ROWS.forEach(row => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      row.forEach(([code, label, w]) => {
        const k = document.createElement('div');
        k.className = 'key f-' + (FINGER[code] || 'none');
        if (label.length > 1) k.classList.add('mod');
        if (code === 'KeyF' || code === 'KeyJ') k.classList.add('bump');
        k.dataset.code = code;
        k.style.flexGrow = w || 1;
        k.innerHTML = `<span class="lbl">${label}</span>` + (alt[code] && data.lang === 'pl' ? `<span class="alt">${alt[code]}</span>` : '');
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
    // thumb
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

  function speak(text, lang) {
    if (!data.settings.speak || !window.speechSynthesis || !text) return;
    try {
      speechSynthesis.cancel();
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
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + id));
    screen = id;
  }
  let screen = 'menu';

  // ---------------------------------------------------------------- menu
  function renderMenu() {
    $('#menu-stars').textContent = data.stars;
    $('#hello').innerHTML = data.name ? `Cześć, <b>${esc(data.name)}</b>! 👋 Co dziś piszemy?` : '';
    $$('#lang-seg button').forEach(b => b.classList.toggle('on', b.dataset.lang === data.lang));
    $$('#len-seg button').forEach(b => b.classList.toggle('on', +b.dataset.len === data.roundLen));

    const grid = $('#cat-grid');
    grid.innerHTML = '';
    allCategories().forEach(cat => {
      const items = cat.items.filter(it => it[data.lang]);
      if (!items.length) return;
      const got = items.filter(it => data.collected[itemKey(cat, it)]).length;
      const b = document.createElement('button');
      b.className = 'cat' + (cat.id === data.category ? ' on' : '');
      b.innerHTML = `<span class="cat-icon">${cat.icon}</span><span class="cat-name">${cat.name}</span>` +
        (cat.desc ? `<span class="cat-desc">${cat.desc}</span>` : '') +
        `<span class="cat-prog"><span style="width:${Math.round(100 * got / items.length)}%"></span></span>`;
      b.onclick = () => { data.category = cat.id; save(); renderMenu(); };
      grid.appendChild(b);
    });
    if (!catById(data.category).items.some(it => it[data.lang])) { data.category = 'warmup'; }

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
      b.innerHTML = `<span class="lv-icon">${l.icon}</span><span>${l.name}</span><small>${n} ${plural(n, 'słowo', 'słowa', 'słów')}</small>`;
      b.onclick = () => { data.level = l.id; save(); renderMenu(); };
      row.appendChild(b);
    });
    if (!pool(cat, data.level, data.lang).length && firstAvail) { data.level = firstAvail; save(); renderMenu(); }
  }
  function plural(n, one, few, many) {
    if (n === 1) return one;
    const d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && !(t >= 12 && t <= 14)) ? few : many;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  $('#lang-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.lang = b.dataset.lang; if (data.lang === 'en' && data.level === 4) data.level = 1; save(); renderMenu(); };
  $('#len-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; data.roundLen = +b.dataset.len; save(); renderMenu(); };
  $('#btn-start').onclick = () => startRound();
  $('#btn-album').onclick = () => { renderAlbum(); show('album'); };
  $('#btn-parent').onclick = () => openGate();
  $$('[data-back]').forEach(b => { b.onclick = () => { renderMenu(); show('menu'); }; });

  // ---------------------------------------------------------------- game state
  const G = {
    cat: null, words: [], idx: 0, item: null, target: '', pos: 0,
    errHere: 0, errWord: 0, locked: true, ready: false, wordStart: 0,
    results: [], newOnes: [], playStart: Date.now(), lastBreak: Date.now(), breakOpen: false,
  };

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function startRound() {
    G.cat = catById(data.category);
    const p = shuffle(pool(G.cat, data.level, data.lang).slice());
    // new (not yet collected) words first, so the album keeps growing
    p.sort((a, b) => (!!data.collected[itemKey(G.cat, a)]) - (!!data.collected[itemKey(G.cat, b)]));
    const words = [];
    while (words.length < data.roundLen && p.length) words.push(...p.slice(0, data.roundLen - words.length));
    G.words = shuffle(words);
    G.idx = 0; G.results = []; G.newOnes = [];
    buildKeyboard(); buildHands(); applyVisibility();
    show('game');
    renderProgress();
    $('#game-stars').textContent = data.stars;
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
    const kind = G.cat.kind;
    if (item.color) return `<div class="swatch" style="background:${item.color}"></div>`;
    if (item.n !== undefined && kind === 'numwords') {
      return `<div class="num-big">${item.n}</div>` + (item.n > 0 && item.n <= 10 ? objects(item.n) : '');
    }
    if (item.n !== undefined) return item.n === 0 ? `<div class="emoji">🧺</div><div class="pic-note">pusty koszyk</div>` : objects(item.n);
    if (item.wpl) return `<div class="num-words">${esc(lang === 'en' ? item.wen : item.wpl)}</div>`;
    return `<div class="emoji">${item.e || '⭐'}</div>`;
  }
  const OBJ = ['🍎', '🐞', '⭐', '🎈', '🐟', '🌸', '🍓', '🐥', '🍪', '⚽'];
  function objects(n) {
    const o = OBJ[n % OBJ.length];
    return `<div class="objects n${n}">${Array.from({ length: n }, () => `<span>${o}</span>`).join('')}</div>`;
  }

  function showWord(silent) {
    G.item = G.words[G.idx];
    G.target = G.item[data.lang];
    G.pos = 0; G.errHere = 0; G.errWord = 0; G.wordStart = 0;
    const pic = $('#picture');
    pic.innerHTML = pictureHTML(G.item, data.lang);
    pic.classList.remove('pop'); void pic.offsetWidth; pic.classList.add('pop');
    const other = data.lang === 'en' ? G.item.pl : G.item.en;
    const showTr = data.settings.translation && other && other !== G.target && !G.item.drill && G.cat.kind !== 'digits';
    $('#translation').textContent = showTr ? (data.lang === 'en' ? 'po polsku: ' : 'po angielsku: ') + other : '';
    renderWord();
    say(G.item.drill ? pick(['Ćwiczymy palce! 🖐️', 'Patrz na ekran, nie na palce 👀', 'Powoli i dokładnie 🐢']) : pick(START_MSG));
    updateKeyHints();
    if (!silent) speakCurrent();
  }
  const START_MSG = ['Nie ma pośpiechu 🙂', 'Powoli i dokładnie – tak piszą mistrzowie!', 'Patrz na ekran, palce same znajdą drogę 👀', 'Masz mnóstwo czasu 🐢', 'Spokojnie, krok po kroku.'];
  const OK_MSG = ['Brawo!', 'Super!', 'Pięknie!', 'Świetnie!', 'Ekstra!', 'Tak trzymaj!', 'Wspaniale!', 'Mistrzowsko!'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function speakCurrent() {
    if (!G.item || G.item.drill) return;
    speak(G.target, data.lang);
  }

  function renderWord() {
    const up = data.settings.upper;
    const guess = data.settings.guess && !G.item.drill;
    const w = $('#word');
    w.innerHTML = '';
    [...G.target].forEach((ch, i) => {
      const s = document.createElement('span');
      let shown = up ? ch.toUpperCase() : ch;
      s.className = 'ch';
      if (ch === ' ') { s.classList.add('space'); shown = '␣'; }
      if (i < G.pos) s.classList.add('done');
      else if (i === G.pos) s.classList.add('cur');
      else s.classList.add('todo');
      if (guess && i >= G.pos && !(i === G.pos && G.errHere > 0) && ch !== ' ') { s.classList.add('hiddench'); shown = '?'; }
      s.textContent = shown;
      w.appendChild(s);
    });
    w.classList.toggle('long', G.target.length > 9);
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
    if (showKb) {
      const k = keyEl(kf.code); if (k) k.classList.add('target');
      if (kf.altgr) { keyEl('AltRight').classList.add('target2'); }
      if (kf.shift) { keyEl(FINGER[kf.code][0] === 'L' ? 'ShiftRight' : 'ShiftLeft').classList.add('target2'); }
    }
    if (kf.altgr) fingers.push('R1');
    if (kf.shift) fingers.push(FINGER[kf.code][0] === 'L' ? 'R5' : 'L5');
    if (showKb || s.hands) fingers.forEach(f => { const el = document.getElementById('fg-' + f); if (el && (showKb || G.errHere > 0)) el.classList.add('active'); });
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
    const shown = data.settings.upper ? c.toUpperCase() : c;
    if (c === ' ') return 'Teraz <b>spacja</b> – naciśnij ją kciukiem 👍';
    if (!kf) return `Szukamy znaku „<b>${esc(shown)}</b>”.`;
    const finger = FINGER_NAME[FINGER[kf.code]];
    if (kf.altgr) {
      const base = kf.base.toUpperCase();
      const pre = pressed && pressed.toLowerCase() === kf.base ? 'Prawie! To polska litera. ' : '';
      return `${pre}Przytrzymaj <b>prawy Alt</b> (AltGr) kciukiem i naciśnij <b>${base}</b> – wyjdzie „<b>${esc(shown)}</b>”.`;
    }
    if (kf.shift) return `„<b>${esc(c)}</b>” – przytrzymaj <b>Shift</b> drugą ręką i naciśnij klawisz. Palec: ${finger}.`;
    return `Szukamy „<b>${esc(shown)}</b>” – ${finger} ${fingerEmoji(FINGER[kf.code])}`;
  }
  const fingerEmoji = f => f && f[0] === 'L' ? '👈' : '👉';

  // ---------------------------------------------------------------- typing
  const IGNORE = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Dead', 'Process', 'Unidentified', 'NumLock', 'Fn', 'OS', 'ContextMenu']);

  document.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      if (e.key === 'Enter') {
        if (e.target.id === 'gate-a') $('#gate-ok').click();
        if (e.target.id === 'name-input') $('#name-ok').click();
      }
      return;
    }
    if (screen === 'end') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startRound(); }
      else if (e.key === 'Escape') { renderMenu(); show('menu'); }
      return;
    }
    if (screen === 'menu') {
      if (e.key === 'Enter' && !$('.overlay.show')) { e.preventDefault(); startRound(); }
      return;
    }
    if ((screen === 'album' || screen === 'parent') && e.key === 'Escape') { renderMenu(); show('menu'); return; }
    if (screen !== 'game') return;

    if (e.key === 'Escape') { quitGame(); return; }
    if (G.breakOpen) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); closeBreak(); } return; }
    if (!G.ready) {
      if (e.key === ' ') { e.preventDefault(); G.ready = true; G.locked = false; $('#ov-ready').classList.remove('show'); showWord(false); }
      return;
    }
    if (IGNORE.has(e.key) || e.ctrlKey && !e.altKey || e.metaKey) return;
    if (e.key.length > 1 && !['Enter', 'Backspace', 'Tab'].includes(e.key)) return;
    e.preventDefault();
    if (G.locked || e.repeat) return;

    const expected = G.target[G.pos];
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
      if (e.key === 'Backspace') { say('Nie trzeba niczego kasować 🙂 Szukamy dalej: ' + hintFor(expected), 'oops'); return; }
      stat(expected, false);
      G.errHere++; G.errWord++;
      sndOops();
      flashKey(e.code, 'bad');
      const w = $('#word .ch.cur'); if (w) { w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); }
      const hint = hintFor(expected, e.key);
      const lead = G.errHere >= 3 ? 'Pomogę ci! ' : hint.startsWith('Prawie') ? '' : pick(['Nic nie szkodzi! ', 'Spróbuj jeszcze raz. ', 'Spokojnie 🐢 ', '']);
      say(lead + hint, 'oops');
      renderWord();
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
    const isNew = !data.collected[key];
    data.collected[key] = true;
    data.stars++;
    const st = data.stats;
    st.words++;
    st.chars += G.target.length;
    st.ms += Math.min(performance.now() - G.wordStart, 120000);
    const day = new Date().toISOString().slice(0, 10);
    st.days[day] = (st.days[day] || 0) + 1;
    save();
    G.results.push({ item: G.item, text: G.target, perfect: G.errWord === 0 });
    if (isNew && !G.item.drill) G.newOnes.push(G.item);
    $('#game-stars').textContent = data.stars;
    $('#word').classList.add('celebrate');
    sndWord();
    confetti(G.errWord === 0);
    say((isNew && !G.item.drill ? '🎁 Nowa naklejka! ' : '') + pick(OK_MSG) + ' ⭐', 'yay');
    if (!G.item.drill && data.settings.speak) setTimeout(() => speak(G.target, data.lang), 150);
    setTimeout(() => {
      $('#word').classList.remove('celebrate');
      G.idx++;
      renderProgress();
      if (G.idx >= G.words.length) { endRound(); return; }
      if (data.settings.breakMin && Date.now() - G.lastBreak > data.settings.breakMin * 60000) { openBreak(); return; }
      showWord(false);
      G.locked = false;
    }, 1500);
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
    $('#ov-ready').classList.remove('show');
    if (window.speechSynthesis) speechSynthesis.cancel();
    renderMenu(); show('menu');
  }
  $('#btn-quit').onclick = quitGame;
  $('#btn-say').onclick = e => { e.currentTarget.blur(); speakCurrent(); };

  function endRound() {
    show('end');
    const n = G.results.length;
    $('#end-title').textContent = pick(['Brawo', 'Super', 'Wspaniale', 'Świetna robota']) + (data.name ? ', ' + data.name : '') + '!';
    $('#end-sub').innerHTML = `Napisałeś/aś <b>${n}</b> ${plural(n, 'słowo', 'słowa', 'słów')} i zdobyłeś/aś <b>${n}</b> ⭐`;
    $('#end-words').innerHTML = G.results.map(r =>
      `<div class="end-word ${r.perfect ? 'perfect' : ''}" title="${r.perfect ? 'Bez ani jednej pomyłki!' : ''}">
        <span class="ew-pic">${r.item.color ? `<span class="mini-swatch" style="background:${r.item.color}"></span>` : (r.item.e || (r.item.n !== undefined ? r.item.n : '🔢'))}</span>
        <span>${esc(data.settings.upper ? r.text.toUpperCase() : r.text)}</span>${r.perfect ? '<span class="sparkle">✨</span>' : ''}</div>`).join('');
    $('#end-new').innerHTML = G.newOnes.length
      ? `<p class="new-stickers">🎁 Nowe naklejki w albumie: ${G.newOnes.map(i => i.e || (i.color ? '🎨' : '🔢')).join(' ')}</p>` : '';
    sndWord();
    setTimeout(() => confetti(true), 200);
  }
  $('#btn-again').onclick = () => startRound();
  $('#btn-menu').onclick = () => { renderMenu(); show('menu'); };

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
    const cats = allCategories().filter(c => c.id !== 'warmup');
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
        if (it.en && it.en !== it.pl) setTimeout(() => {
          if (!data.settings.speak || !window.speechSynthesis) return;
          const u = new SpeechSynthesisUtterance(it.en); u.lang = 'en-GB'; u.rate = 0.85;
          const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('en')); if (v) u.voice = v;
          speechSynthesis.speak(u);
        }, 50);
      };
      grid.appendChild(d);
    });
  }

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
    { k: 'name', label: 'Imię dziecka', type: 'text' },
    { k: 'keyboard', label: 'Klawiatura na ekranie', type: 'select', opts: [['always', 'zawsze pokazuj następny klawisz'], ['error', 'podpowiadaj tylko po błędzie'], ['hidden', 'ukryta (po 3 błędach i tak pomoże)']] },
    { k: 'fingerColors', label: 'Kolorowe strefy palców na klawiaturze', type: 'bool' },
    { k: 'hands', label: 'Pokazuj dłonie z podpowiedzią palca', type: 'bool' },
    { k: 'sound', label: 'Dźwięki', type: 'bool' },
    { k: 'speak', label: 'Czytaj słowa na głos (głos z przeglądarki)', type: 'bool' },
    { k: 'upper', label: 'Pokazuj słowa WIELKIMI LITERAMI', type: 'bool' },
    { k: 'translation', label: 'Pokazuj tłumaczenie (PL ↔ EN) pod obrazkiem', type: 'bool' },
    { k: 'guess', label: 'Tryb zgadywania – ukryj słowo, zostaw obrazek (nauka słówek)', type: 'bool' },
    { k: 'breakMin', label: 'Przypomnienie o przerwie', type: 'select', num: true, opts: [[0, 'wyłączone'], [10, 'co 10 minut'], [15, 'co 15 minut'], [20, 'co 20 minut'], [30, 'co 30 minut']] },
    { k: 'showSpeed', label: 'Pokazuj tempo pisania w statystykach (tylko tutaj)', type: 'bool' },
  ];
  function renderParent() {
    const box = $('#settings');
    box.innerHTML = '';
    SETTINGS_UI.forEach(s => {
      const row = document.createElement('label');
      row.className = 'set-row';
      const val = s.k === 'name' ? data.name : data.settings[s.k];
      let input;
      if (s.type === 'bool') { input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!val; }
      else if (s.type === 'text') { input = document.createElement('input'); input.value = val || ''; input.maxLength = 20; }
      else { input = document.createElement('select'); s.opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(val)) o.selected = true; input.appendChild(o); }); }
      input.onchange = () => {
        let v = s.type === 'bool' ? input.checked : input.value;
        if (s.num) v = +v;
        if (s.k === 'name') data.name = String(v).trim(); else data.settings[s.k] = v;
        save(); renderStats();
      };
      row.innerHTML = `<span>${s.label}</span>`;
      row.appendChild(input);
      box.appendChild(row);
    });
    $('#custom-words').value = data.custom || '';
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
    const allItems = allCategories().reduce((n, c) => n + c.items.length, 0);
    const got = Object.keys(data.collected).length;
    const days = Object.keys(st.days).length;
    const cpm = st.ms ? Math.round(st.chars / (st.ms / 60000)) : 0;
    $('#stats').innerHTML = `
      <div class="stat-grid">
        <div><b>${st.words}</b><span>napisanych słów</span></div>
        <div><b>${st.keys}</b><span>dobrych naciśnięć</span></div>
        <div><b>${acc}%</b><span>trafień za 1. razem</span></div>
        <div><b>${got}/${allItems}</b><span>naklejek w albumie</span></div>
        <div><b>${days}</b><span>${plural(days, 'dzień', 'dni', 'dni')} ćwiczeń</span></div>
        ${data.settings.showSpeed ? `<div><b>${cpm}</b><span>znaków na minutę (średnio)</span></div>` : ''}
      </div>
      <p><b>Litery do poćwiczenia:</b> ${hard.length ? hard.map(([c, r]) => `<span class="kbd small">${c === ' ' ? '␣' : esc(c)}</span> <small>${Math.round(r * 100)}% błędów</small>`).join(' &nbsp; ') : 'brak – świetnie! 🎉'}</p>`;
  }
  $('#btn-save-custom').onclick = () => {
    data.custom = $('#custom-words').value;
    save();
    const n = customCategory().items.length;
    $('#custom-msg').textContent = `Zapisano ✓ (${n} ${plural(n, 'słowo', 'słowa', 'słów')})`;
    renderStats();
  };
  $('#btn-reset').onclick = () => {
    if (!confirm('Na pewno wyzerować gwiazdki, album i statystyki? Ustawienia i własne słowa zostaną.')) return;
    data.stars = 0; data.collected = {}; data.stats = JSON.parse(JSON.stringify(DEFAULTS.stats));
    save(); renderStats();
  };

  // ---------------------------------------------------------------- name prompt & init
  $('#name-ok').onclick = () => {
    data.name = $('#name-input').value.trim();
    save();
    $('#ov-name').classList.remove('show');
    renderMenu();
    speak(data.name ? `Cześć ${data.name}!` : 'Cześć!', 'pl');
  };

  renderMenu();
  if (!data.name && !localStorage.getItem(STORE + '-seen')) {
    try { localStorage.setItem(STORE + '-seen', '1'); } catch (e) { /* ignore */ }
    $('#ov-name').classList.add('show');
    setTimeout(() => $('#name-input').focus(), 50);
  }
})();
