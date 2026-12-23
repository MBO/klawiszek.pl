/*
 * Menu Zająca w dwóch krokach:
 *   1. Menu – same gry (tryby z Zajac.modes), po karcie na grę.
 *   2. Wybór (levels) – w wybranej grze: karuzela kart, ← → przewija. W Wyścigu i Skokach karty to zestawy
 *      słów (i P – polskie litery), w Pianinie piosenki. Co pokazać, mówi tryb: addMode({ …, levels }).
 * levels: { title, cards(me), current(me), start(me, id) → opcje sceny, a do tego, jeśli trzeba:
 *   option (P – polskie litery), shelves (półki, ↑ ↓; karta ma pole shelf), setup(scene) – coś pod kartami,
 *   focus(scene, karta) – po wybraniu karty (np. zapowiedź piosenki), key(scene, e) – własne klawisze }.
 * Z gry Esc wraca do wyboru w tej grze, z wyboru – do menu.
 */
(() => {
  const Z = window.Zajac;
  const { W, H, GROUND, INK, MUTED } = Z;

  // klawisze w obu ekranach: ← → wybór, Enter albo spacja – dalej
  const arrows = (e, move, go) => {
    if (e.key === 'ArrowRight') move(1);
    else if (e.key === 'ArrowLeft') move(-1);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    else return false;
    return true;
  };

  // zając i Żółwik na trawie, przycisk dźwięku – tło obu ekranów
  function decor(scene) {
    const hare = Z.emoji(scene, 150, GROUND, '🐇', 110);
    scene.tweens.add({ targets: hare, y: GROUND - 40, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    Z.emoji(scene, W - 150, GROUND, '🐢', 84);
    scene.snd = Z.button(scene, W - 60, 40, 70, 50, Z.Sfx.on ? '🔊' : '🔇', () => scene.snd.label.setText(Z.Sfx.toggle() ? '🔊' : '🔇'), { size: 24 });
  }
  const hint = (scene, y, s) => Z.text(scene, W / 2, y, s, 20, { fontStyle: '400', backgroundColor: '#ffffffcc' }).setDepth(30);

  // ---------- 1. gry ----------
  class Menu extends Phaser.Scene {
    constructor() { super('menu'); }
    create(opts = {}) {
      Z.camera(this);
      this.scroll = Z.scenery(this);
      const { name, avatar, me } = Z.player();
      this.me = me;
      Z.text(this, W / 2, 62, 'Zając Klawiszek', 68, { fontStyle: '800' });
      Z.text(this, W / 2, 118, 'Szybciej! Zając biegnie, kiedy piszesz.', 26, { color: MUTED, fontStyle: '400' });
      Z.text(this, W / 2, 160, name ? `Gra: ${avatar} ${name}` : 'Grasz jako gość (rekordy do zamknięcia strony)', 24);
      decor(this);
      Z.button(this, 110, 40, 190, 50, '← Żółwik', () => { location.href = 'zolwik.html'; }, { size: 22 });

      const n = Z.modes.length, gap = n > 3 ? 20 : 30, cw = Math.min(320, (W - 60 - gap * (n - 1)) / n);   // cztery gry i więcej: węższe karty
      this.cards = Z.modes.map((m, i) => {
        const d = Z.modeData(me, m.id);
        const rec = d.best ? `🏆 ${m.record ? m.record(d.best) : Z.secs(d.best.time)}` : 'jeszcze nie grane';
        const c = Z.card(this, W / 2 + (i - (n - 1) / 2) * (cw + gap), 380, cw, 290, { icon: m.icon, title: `${i + 1}. ${m.name}`, lines: [m.desc, rec] }, () => this.go(i));
        c.on('pointerover', () => this.focus(i));
        return c;
      });
      const at = Z.modes.findIndex(m => m.id === (opts.focus || me.mode));
      this.focus(at < 0 ? 0 : at);
      hint(this, 566, Z.kb.on ? 'Dotknij gry, w którą chcesz zagrać' : `← → wybierz  ·  Enter – dalej  ·  albo numer gry (1–${n})`);

      Z.listenKeys(this, e => {
        if (/^[1-9]$/.test(e.key) && Z.modes[+e.key - 1]) this.go(+e.key - 1);
        else arrows(e, d => this.focus((this.at + d + n) % n), () => this.go(this.at));
      });
    }
    focus(i) {
      if (i === this.at) return;
      this.at = i;
      this.cards.forEach((c, j) => { c.select(j === i); this.tweens.add({ targets: c, scale: j === i ? 1.05 : 1, duration: 150 }); });
    }
    go(i) {
      const m = Z.modes[i];
      this.me.mode = m.id;
      Z.save(this.me);
      this.scene.start('levels', { mode: m.id });
    }
    update() { this.scroll(); }
  }

  // ---------- 2. wybór w grze: karuzela ----------
  const CW = 380, CH = 320, STEP = 420, CY = 360;
  class Levels extends Phaser.Scene {
    constructor() { super('levels'); }
    create(opts) {
      this.mode = Z.modes.find(m => m.id === opts.mode) || Z.modes[0];
      const m = this.mode, L = m.levels;
      Z.camera(this);
      this.scroll = Z.scenery(this);
      this.me = Z.player().me;
      const d = Z.modeData(this.me, m.id);
      Z.text(this, W / 2, 56, `${m.icon} ${m.name}`, 60, { fontStyle: '800' });
      Z.text(this, W / 2, 110, L.title + (d.best ? `  ·  🏆 ${m.record ? m.record(d.best) : Z.secs(d.best.time)}` : ''), 26, { color: MUTED, fontStyle: '400' });
      decor(this);
      Z.button(this, 120, 40, 210, 50, Z.kb.on ? '← Gry' : '← Gry (Esc)', () => this.back(), { size: 22 });
      if (L.setup) L.setup(this);   // np. klawiatura pianina pod kartami

      // wszystkie karty; na ekranie te z bieżącej półki (gdy tryb ma półki, np. piosenki)
      this.all = L.cards(this.me);
      const cur = this.all.find(it => it.id === L.current(this.me)) || this.all[0];
      if (L.shelves) {
        this.tabs = L.shelves.map((s, i) => Z.button(this, W / 2 + (i - (L.shelves.length - 1) / 2) * 230, 160, 210, 44, `${s.icon} ${s.name}`, () => this.shelf(i, true), { size: 22 }));
        this.shelf(Math.max(0, L.shelves.findIndex(s => s.id === cur.shelf)), false, cur.id);
      } else this.show(this.all, cur.id);

      let y = L.setup ? 672 : 612;
      if (L.option) {
        this.opt = Z.button(this, W / 2, 604, 460, 50, L.option.label(this.me), () => this.toggle(), { size: 22 });
        y = 664;
      }
      hint(this, y, Z.kb.on ? 'Dotknij karty, żeby ją wybrać – i jeszcze raz, żeby grać'
        : `← → wybierz${L.shelves ? '  ·  ↑ ↓ półka' : ''}  ·  Enter – graj${L.option ? `  ·  ${L.option.key.toUpperCase()} – zmień` : ''}  ·  Esc – wróć`);

      Z.listenKeys(this, e => {
        if (e.key === 'Escape') { this.back(); return; }
        if (L.option && e.key.toLowerCase() === L.option.key) { this.toggle(); return; }
        if (L.shelves && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          const n = L.shelves.length;
          this.shelf((this.shelfAt + (e.key === 'ArrowDown' ? 1 : n - 1)) % n, true);
          return;
        }
        if (L.key && L.key(this, e)) return;   // np. klawisze pianina grają
        arrows(e, dd => this.focus(Phaser.Math.Clamp(this.at + dd, 0, this.items.length - 1)), () => this.go());
      });
    }

    // półka: zakładka zaznaczona, w karuzeli tylko jej karty
    shelf(i, animate, id) {
      this.shelfAt = i;
      const s = this.mode.levels.shelves[i];
      this.tabs.forEach((t, j) => t.select(j === i));
      this.show(this.all.filter(it => it.shelf === s.id), id, animate);
    }
    // karuzela z podanych kart; zaczyna od karty id (albo pierwszej)
    show(items, id, animate) {
      (this.cards || []).forEach(c => c.destroy());
      (this.dots || []).forEach(d => d.destroy());
      this.items = items;
      this.cards = items.map((it, i) => Z.card(this, W / 2, CY, CW, CH, it, () => (i === this.at ? this.go() : this.focus(i))));
      // kropki: ile jest kart i która teraz – przy wielu piosenkach widać, że jest ich więcej
      const n = items.length;
      this.dots = items.map((_, i) => this.add.circle(W / 2 + (i - (n - 1) / 2) * 22, CY + CH / 2 + 30, 6, 0xffffff).setStrokeStyle(2, 0x9aa5b8).setDepth(30));
      this.at = -1;
      this.focus(Math.max(0, items.findIndex(it => it.id === id)), true);
      if (animate) this.cards.forEach(c => this.tweens.add({ targets: c, y: { from: CY + 30, to: CY }, duration: 220, ease: 'Cubic.easeOut' }));
    }
    // przesuwa karuzelę: wybrana w środku, sąsiednie mniejsze i bledsze, dalsze poza ekranem
    focus(i, now) {
      if (i === this.at) return;
      this.at = i;
      this.cards.forEach((c, j) => {
        const k = j - i, far = Math.abs(k) > 1;
        const to = { x: W / 2 + k * STEP, scale: k ? 0.8 : 1, alpha: far ? 0 : k ? 0.6 : 1 };
        c.select(!k).setDepth(k ? 29 : 31);
        if (now) c.setPosition(to.x, CY).setScale(to.scale).setAlpha(to.alpha);
        else this.tweens.add({ targets: c, ...to, duration: 250, ease: 'Cubic.easeOut' });
      });
      this.dots.forEach((dot, j) => dot.setFillStyle(j === i ? 0xffbf69 : 0xffffff));
      if (this.mode.levels.focus) this.mode.levels.focus(this, this.items[i]);   // np. zapowiedź piosenki
    }
    toggle() { this.mode.levels.option.toggle(this.me); this.opt.label.setText(this.mode.levels.option.label(this.me)); Z.save(this.me); }
    go() {
      const opts = this.mode.levels.start(this.me, this.items[this.at].id);
      Z.save(this.me);
      this.scene.start(this.mode.id, opts);
    }
    back() { this.scene.start('menu', { focus: this.mode.id }); }
    update() { this.scroll(); }
  }

  Z.Menu = Menu;
  Z.Levels = Levels;
})();
