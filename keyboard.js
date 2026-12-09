/*
 * The keyboard drawn on the screen, shared by the games (Żółwik, Zając): which keys, where, which finger,
 * and what a tapped key types. How a real keyboard types is in keys.js.
 *
 *   KlawiszekKeyboard.build(el, { polish, digitsOnly, mac, layout, extra, space, shift })
 *       draws the keys into el. layout 'full' – the whole keyboard; 'letters' – only what a game needs,
 *       centred (on phones and tablets): the three letter rows, and if asked for: extra keys at the end
 *       of those rows (extra: Set of codes, e.g. Period), the space bar (space), both Shift keys (shift),
 *       AltGr / ⌥ (polish).
 *   KlawiszekKeyboard.needs(text, caseMatters) – what the 'letters' layout needs to type text:
 *       { extra, space, shift, polish }, or null when it can't (digits, -, = …: use 'full')
 *   KlawiszekKeyboard.tapChar(code, latch) – the character a tapped key types (latch: { shift, alt }),
 *       'Backspace' / 'Enter' / 'Tab', or null for a key that types nothing
 *   KlawiszekKeyboard.FINGER – key code -> finger (L5 … L1, R1 … R5)
 */
(() => {
  const { DIACRITICS, SYMBOL_CODES, SHIFT_SYMBOLS } = window.KlawiszekKeys;

  // [code, label, width]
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

  // Only what the game needs, centred. The letter rows are moved right as on a real keyboard (A a quarter
  // of a key, Z three quarters – it starts under the middle of A), with empty space on both sides; every
  // key is as wide as a letter. Other keys of those rows (. , ; ' [ ] /) only when needed, in their places
  // after the letters. Shift – one at each end of the Z row (the keyboard gets a bit wider for them).
  // Space bar – 7 keys wide, in the middle of its own row. AltGr / ⌥ – right after the space bar; without
  // a space bar at the right end of the Z row (or, with Shift there, alone at the right in a row below).
  // Returns { rows, units }: row.pad = [left, right] – empty space in keys; units – the keyboard's width
  // in keys (keyboard.css); a key with no code is just empty space.
  const STAGGER = [0, 0.25, 0.75], SHIFT_M = 1.25, SPACE_W = 7, ALT_W = 1.5;
  function lettersRows({ polish, mac, extra = new Set(), space = false, shift = false }) {
    const rows = [1, 2, 3].map(r => {
      const all = ROWS[r], first = all.findIndex(([c]) => c.startsWith('Key'));
      let last = first;
      all.forEach(([c], i) => { if (c.startsWith('Key') || extra.has(c)) last = Math.max(last, i); });
      return all.slice(first, last + 1).map(([c, l]) => [c, l, 1]);
    });
    const alt = ['AltRight', mac ? '⌥ option' : 'AltGr', ALT_W];
    const altInZ = polish && !space && !shift;
    let w = Math.max(...rows.map((r, i) => STAGGER[i] + r.length));
    if (altInZ) w = Math.max(w, STAGGER[2] + rows[2].length + 0.75 + ALT_W);
    const m = shift ? SHIFT_M : 0, units = w + 2 * m;
    rows.forEach((r, i) => { r.pad = [m + STAGGER[i], units - m - STAGGER[i] - r.length]; });
    const z = rows[2];
    if (altInZ) { z.push(['', '', w - z.pad[0] - z.length - ALT_W], alt); z.pad[1] = 0; }
    if (shift) {
      z.unshift(['ShiftLeft', 'Shift', z.pad[0]]);
      z.push(['ShiftRight', 'Shift', z.pad[1]]);
      z.pad = [0, 0];
    }
    if (space || (polish && !altInZ)) {
      const bottom = [];
      if (space) bottom.push(['Space', 'spacja', SPACE_W]);
      if (polish) bottom.push(alt);
      const left = space ? (units - SPACE_W) / 2 : units - ALT_W;
      bottom.pad = [left, units - left - (space ? SPACE_W : 0) - (polish ? ALT_W : 0)];
      rows.push(bottom);
    }
    return { rows, units };
  }
  // keys the 'letters' layout can add after the letters (the rest of their rows)
  const LETTER_ROWS_EXTRA = new Set(['BracketLeft', 'BracketRight', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash']);
  function needs(text, caseMatters) {
    const out = { extra: new Set(), space: false, shift: false, polish: false };
    for (const ch of text) {
      if (ch === ' ') { out.space = true; continue; }
      const kf = window.KlawiszekKeys.keyFor(ch, caseMatters);
      if (!kf) return null;
      if (kf.altgr) out.polish = true;
      if (kf.shift) out.shift = true;
      if (kf.code.startsWith('Key')) continue;
      if (!LETTER_ROWS_EXTRA.has(kf.code)) return null;
      out.extra.add(kf.code);
    }
    return out;
  }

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
  // ⌘ keys are pressed with the thumbs on a Mac; the Windows key with the little finger
  const setLayoutFingers = mac => { FINGER.MetaLeft = mac ? 'L1' : 'L5'; FINGER.MetaRight = 'R1'; FINGER.Fn = 'L5'; };

  // polish: Polish letters on the AltGr keys; digitsOnly: just the number row 1–0 (numbers in Żółwik)
  function build(kb, { polish = false, digitsOnly = false, mac = false, layout = 'full', extra, space, shift } = {}) {
    kb.innerHTML = '';
    kb.classList.toggle('digits-only', !!digitsOnly);
    kb.classList.toggle('letters', layout === 'letters');
    const alt = {}; Object.entries(DIACRITICS).forEach(([d, b]) => { alt['Key' + b.toUpperCase()] = d; });
    const showAlt = code => alt[code] && polish;
    setLayoutFingers(mac);
    kb.classList.toggle('mac', mac);
    const compact = !digitsOnly && layout === 'letters' && lettersRows({ polish, mac, extra, space, shift });
    if (compact) kb.style.setProperty('--units', compact.units); else kb.style.removeProperty('--units');
    const rows = digitsOnly ? [ROWS[0].filter(([code]) => code.startsWith('Digit'))]
      : compact ? compact.rows : rowsFor(mac);
    rows.forEach(row => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      if (row.pad) { r.style.setProperty('--pl', row.pad[0]); r.style.setProperty('--pr', row.pad[1]); }
      row.forEach(([code, label, w]) => {
        const k = document.createElement('div');
        if (!code) { k.className = 'kb-gap'; k.style.flex = `${w} 1 0`; r.appendChild(k); return; }
        k.className = 'key f-' + (FINGER[code] || 'none');
        if (label.length > 1) k.classList.add('mod');
        k.dataset.code = code;
        if (code === 'KeyF' || code === 'KeyJ') k.classList.add('bump');
        k.style.flexGrow = w || 1;
        k.innerHTML = `<span class="lbl">${label}</span>` + (showAlt(code) ? `<span class="alt">${alt[code]}</span>` : '');
        r.appendChild(k);
      });
      kb.appendChild(r);
    });
  }

  const SYMBOL_OF = Object.fromEntries(Object.entries(SYMBOL_CODES).map(([c, code]) => [code, c]));
  const SHIFT_OF = Object.fromEntries(Object.entries(SHIFT_SYMBOLS).map(([c, code]) => [code, c]));
  // the character a tapped key gives (null: a key that types nothing, like Ctrl)
  function tapChar(code, latch = {}) {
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

  window.KlawiszekKeyboard = { ROWS, MAC_BOTTOM, FINGER, rowsFor, setLayoutFingers, build, needs, tapChar };
})();
