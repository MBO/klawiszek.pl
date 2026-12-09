/*
 * Zając na tablecie i telefonie: klawiatura na ekranie pod grą.
 *
 * Dotknięcie klawisza to zwykłe naciśnięcie (keydown na window) – tryby nie wiedzą, czy dziecko pisze
 * na prawdziwej klawiaturze, czy na ekranie. Klawiatura jest tylko w czasie gry, i tylko z tym, czego
 * gra potrzebuje: Wyścig i Skoki – same litery (i AltGr / ⌥, gdy są polskie litery). Menu i wybór
 * obsługuje się dotykiem, a Pianino ma własne klawisze, które same są dotykowe (pianino.js).
 *
 *   Z.press(key, code)          – naciśnięcie klawisza „na niby” (też myszką, np. klawisze pianina)
 *   Z.kb.show(scene, { polish }) – klawiatura pod grą do końca sceny
 *   Z.kb.miss(ch) / Z.kb.clear() – po pomyłce właściwy klawisz mruga, aż zostanie naciśnięty
 *   Z.kb.on                     – czy to ekran dotykowy (bez niego wszystko tu nic nie robi)
 */
(() => {
  const Z = window.Zajac, Keys = window.KlawiszekKeys, KB = window.KlawiszekKeyboard;

  Z.press = (key, code) => window.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }));

  if (!Keys.TOUCH) {
    Z.kb = { on: false, show() {}, miss() {}, clear() {}, settle() {}, get shown() { return false; } };
    return;
  }

  document.body.classList.add('touch');
  const area = document.getElementById('kb-area'), kb = document.getElementById('keyboard');
  const keyEl = code => kb.querySelector(`.key[data-code="${code}"]`);
  const latch = { alt: false };
  let shown = false, hideTimer = 0;

  // gra mieści się w tym, co zostaje nad klawiaturą; Phaser sam nie zauważa, że zmieniło się jego pudełko.
  // Drugi raz chwilę później: w tej samej klatce Phaser bywa jeszcze przy starym rozmiarze.
  const refresh = () => { if (Z.game) Z.game.scale.refresh(); };
  const refit = () => { requestAnimationFrame(refresh); setTimeout(refresh, 150); };
  addEventListener('resize', refit);
  addEventListener('orientationchange', () => setTimeout(refit, 300));

  function showLatch() { const a = keyEl('AltRight'); if (a) a.classList.toggle('latched', latch.alt); }
  function flash(code) {
    const k = keyEl(code); if (!k) return;
    k.classList.add('lit');
    setTimeout(() => k.classList.remove('lit'), 160);
  }

  Z.kb = {
    on: true,
    get shown() { return shown; },
    show(scene, { polish = false } = {}) {
      clearTimeout(hideTimer);
      KB.build(kb, { polish, mac: Keys.APPLE, layout: 'letters' });
      latch.alt = false;
      shown = true;
      if (area.hidden) { area.hidden = false; document.body.classList.add('kb-on'); refit(); }
      // „Jeszcze raz” to nowa scena zaraz po starej: chowamy dopiero, gdy nowa nie pokazała klawiatury
      // (bez mrugnięcia i przeskoku gry)
      scene.events.once('shutdown', () => {
        shown = false;
        hideTimer = setTimeout(() => this.settle(), 0);
      });
    },
    // klawiatura schowana od razu, jeśli żadna scena jej już nie chce – zanim nowa scena zmierzy miejsce na grę
    settle() {
      clearTimeout(hideTimer);
      if (shown || area.hidden) return;
      area.hidden = true; document.body.classList.remove('kb-on'); refit();
    },
    miss(ch) {
      this.clear();
      const kf = ch && Keys.keyFor(ch, false);
      if (!kf) return;
      const k = keyEl(kf.code); if (k) k.classList.add('target');
      if (kf.altgr) { const a = keyEl('AltRight'); if (a) a.classList.add('target2'); }
    },
    clear() { kb.querySelectorAll('.target, .target2').forEach(k => k.classList.remove('target', 'target2')); },
  };

  // Każdy palec osobno (pointerdown, nie click): dwa kciuki naraz i bez czekania na podwójne stuknięcie.
  // AltGr / ⌥ jest „przyklejany”: najpierw on, potem A daje „ą” – tak samo jak na prawdziwej klawiaturze.
  kb.addEventListener('pointerdown', e => {
    const k = e.target.closest && e.target.closest('.key[data-code]');
    if (!k) return;
    e.preventDefault();
    const code = k.dataset.code;
    flash(code);
    if (code === 'AltRight') { latch.alt = !latch.alt; showLatch(); return; }
    const c = KB.tapChar(code, latch);
    latch.alt = false; showLatch();
    if (c) Z.press(c, code);
  });
  // bez przewijania, powiększania i zaznaczania, gdy palec zjedzie z klawisza
  area.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

  // podłączona prawdziwa klawiatura: naciśnięty klawisz miga też na ekranie
  addEventListener('keydown', e => { if (e.isTrusted && shown) flash(e.code); });
})();
