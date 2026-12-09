/*
 * The keyboard drawn on the screen, shared by the games (Żółwik, Zając): which keys, where, which finger,
 * and what a tapped key types. How a real keyboard types is in keys.js.
 *
 *   KlawiszekKeyboard.build(el, { polish, digitsOnly, mac, layout })
 *       draws the keys into el. layout 'full' – the whole keyboard (Żółwik); 'letters' – only the three
 *       letter rows and the space bar (Zając). Letters stay where they are on a real keyboard: each row
 *       starts with a dimmed, inactive Tab / Caps / Shift. With polish the AltGr / ⌥ key is there too.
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

  // Only the letters and the space bar. The keys left of the letters stay (dimmed, they do nothing),
  // so each row starts where it does on a real keyboard; the right side ends after P, L and M.
  // The space bar is as wide as from C to M on a real keyboard; AltGr / ⌥ right after it.
  const OFF = 'off';
  function lettersRows(polish, mac) {
    const letters = row => row.filter(([code]) => code.startsWith('Key')).map(k => k.concat());
    const stub = ([code, label, w]) => [code, label, w, OFF];
    const space = ['Space', 'spacja', 5];
    return [
      [stub(ROWS[1][0]), ...letters(ROWS[1])],
      [stub(ROWS[2][0]), ...letters(ROWS[2])],
      [stub(ROWS[3][0]), ...letters(ROWS[3])],
      [['Gap', '', 4.3, OFF], space, polish ? ['AltRight', mac ? '⌥ option' : 'AltGr', 1.7] : ['Gap', '', 1.7, OFF]],
    ];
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
  function build(kb, { polish = false, digitsOnly = false, mac = false, layout = 'full' } = {}) {
    kb.innerHTML = '';
    kb.classList.toggle('digits-only', !!digitsOnly);
    kb.classList.toggle('letters', layout === 'letters');
    const alt = {}; Object.entries(DIACRITICS).forEach(([d, b]) => { alt['Key' + b.toUpperCase()] = d; });
    const showAlt = code => alt[code] && polish;
    setLayoutFingers(mac);
    kb.classList.toggle('mac', mac);
    const rows = digitsOnly ? [ROWS[0].filter(([code]) => code.startsWith('Digit'))]
      : layout === 'letters' ? lettersRows(polish, mac) : rowsFor(mac);
    rows.forEach(row => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      row.forEach(([code, label, w, off]) => {
        const k = document.createElement('div');
        k.className = 'key f-' + (FINGER[code] || 'none');
        if (label.length > 1) k.classList.add('mod');
        if (off) k.classList.add('off', code === 'Gap' ? 'gap' : 'stub');
        else k.dataset.code = code;
        if (code === 'KeyF' || code === 'KeyJ') k.classList.add('bump');
        k.style.flexGrow = w || 1;
        k.style.setProperty('--w', w || 1);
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

  window.KlawiszekKeyboard = { ROWS, MAC_BOTTOM, FINGER, rowsFor, setLayoutFingers, build, tapChar };
})();
