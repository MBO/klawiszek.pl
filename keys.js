/*
 * Shared by all games on klawiszek.pl: how the keyboard types, so every game treats keys the same way –
 * Polish letters (AltGr on Windows, right Option on a Mac), which key gives which character, and which
 * key presses are not typing at all.
 *
 *   KlawiszekKeys.typed(e)              – the character a keydown event types, or null (Shift, Ctrl+C, F5…)
 *   KlawiszekKeys.matches(want, key, c) – is key the character we want? (c: does letter case matter)
 *   KlawiszekKeys.keyFor(ch, c)         – what to press for ch: { code, altgr, shift, base }
 */
(() => {
  // Polish letter -> the key pressed with AltGr / right Option
  const DIACRITICS = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'x', 'ż': 'z' };
  const HAS_DIACRITIC = /[ąćęłńóśźż]/i;
  const SYMBOL_CODES = { ' ': 'Space', '-': 'Minus', '=': 'Equal', ',': 'Comma', '.': 'Period', ';': 'Semicolon', "'": 'Quote', '/': 'Slash', '`': 'Backquote', '[': 'BracketLeft', ']': 'BracketRight' };
  const SHIFT_SYMBOLS = { '!': 'Digit1', '?': 'Slash', ':': 'Semicolon', '"': 'Quote', '_': 'Minus', '+': 'Equal', '(': 'Digit9', ')': 'Digit0' };
  // keys that type nothing by themselves
  const IGNORE = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Dead', 'Process', 'Unidentified', 'NumLock', 'Fn', 'OS', 'ContextMenu']);

  // a phone or tablet without a mouse: the on-screen keyboard is the way to type.
  // ?dotyk in the address pretends to be one (to try it on a computer), ?dotyk=0 – never.
  const touchParam = /[?&]dotyk(=([^&]*))?/.exec(location.search);
  const TOUCH = touchParam ? touchParam[2] !== '0'
    : !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
  // Apple devices (a Mac, an iPad – which says it is a Mac – or an iPhone) have the Mac keyboard
  const APPLE = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '') || /Macintosh|Mac OS X|iPhone|iPad|iPod/.test(navigator.userAgent || '');

  const isLetter = c => c.toLowerCase() !== c.toUpperCase();

  // a shortcut (Ctrl+R, ⌘+W) is not typing; AltGr on Windows sends Ctrl+Alt, and that is typing
  const isShortcut = e => (e.ctrlKey && !e.altKey) || e.metaKey;
  // the one character a keydown types, or null
  const typed = e => (e.key && e.key.length === 1 && !IGNORE.has(e.key) && !isShortcut(e)) ? e.key : null;

  function keyFor(c, caseMatters) {
    const lc = c.toLowerCase();
    const shift = isLetter(c) && c !== lc && !!caseMatters;
    if (DIACRITICS[lc]) return { code: 'Key' + DIACRITICS[lc].toUpperCase(), altgr: true, shift, base: DIACRITICS[lc] };
    if (/[a-z]/.test(lc)) return { code: 'Key' + lc.toUpperCase(), shift };
    if (/[0-9]/.test(c)) return { code: 'Digit' + c };
    if (SYMBOL_CODES[c]) return { code: SYMBOL_CODES[c] };
    if (SHIFT_SYMBOLS[c]) return { code: SHIFT_SYMBOLS[c], shift: true };
    return null;
  }
  const matches = (expected, key, caseMatters) =>
    (isLetter(expected) && !caseMatters) ? key.toLowerCase() === expected.toLowerCase() : key === expected;

  window.KlawiszekKeys = { DIACRITICS, HAS_DIACRITIC, SYMBOL_CODES, SHIFT_SYMBOLS, IGNORE, TOUCH, APPLE, isLetter, isShortcut, typed, keyFor, matches };
})();
