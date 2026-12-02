/*
 * Shared by all games on klawiszek.pl: one save in the browser (localStorage) with the players
 * and each game's own progress, so a child is the same player in every game.
 *
 * Format (version 1):
 *   { version: 1,
 *     current: 'p1',                                   // the player who is playing now
 *     players: { p1: { name: 'Ola', avatar: '🐱' } },  // shared by all games
 *     games:   { zolwik: { … } } }                      // each game keeps its own part
 *
 * A game only adds fields with defaults – that needs no migration. A change that alters what saved
 * data means needs VERSION + 1 and a migration in load().
 */
(() => {
  const KEY = 'klawiszek';
  const VERSION = 1;
  const empty = () => ({ version: VERSION, current: null, players: {}, games: {} });
  const isValid = s => !!s && typeof s === 'object' && s.version === VERSION &&
    !!s.players && typeof s.players === 'object' && !!s.games && typeof s.games === 'object';

  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* unreadable: start afresh */ }
    if (!isValid(s)) return empty();
    if (!s.players[s.current]) s.current = Object.keys(s.players)[0] || null;
    return s;
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ }
  }
  // a backup file: the whole save (all players, all games)
  const toFile = s => JSON.stringify(s, null, 1);
  function fromFile(text) {
    let s = null;
    try { s = JSON.parse(text); } catch (e) { return null; }
    return isValid(s) ? s : null;
  }

  window.Klawiszek = { KEY, VERSION, load, save, toFile, fromFile };

  // works offline and installs as an app after the first visit (sw.js); not when opened as a file
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
