/*
 * Menu Zająca: wspólne ustawienia (kategoria słów, polskie litery) i kafelek dla każdego trybu
 * z Zajac.modes. Tryb startuje kliknięciem albo klawiszem z jego numerem.
 */
(() => {
  const Z = window.Zajac;
  const { W, GROUND, INK, MUTED } = Z;

  class Menu extends Phaser.Scene {
    constructor() { super('menu'); }
    create() {
      Z.camera(this);
      this.scroll = Z.scenery(this);
      const { name, avatar, me } = Z.player();
      this.me = me;

      Z.text(this, W / 2, 62, 'Zając Klawiszek', 68, { fontStyle: '800' });
      Z.text(this, W / 2, 118, 'Szybciej! Zając biegnie, kiedy piszesz.', 26, { color: MUTED, fontStyle: '400' });
      Z.text(this, W / 2, 160, name ? `Biegnie: ${avatar} ${name}` : 'Grasz jako gość (rekordy do zamknięcia strony)', 24);

      const hare = Z.emoji(this, 150, GROUND, '🐇', 110);
      this.tweens.add({ targets: hare, y: GROUND - 40, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
      Z.emoji(this, W - 150, GROUND, '🐢', 84);

      // słowa: kategoria i polskie litery – wspólne dla wszystkich trybów
      this.catBtns = Z.CATS.map((id, i) => {
        const c = window.CATEGORIES.find(c => c.id === id);
        return Z.button(this, W / 2 + (i - 1) * 250, 220, 230, 56, `${c.icon} ${c.name}`, () => this.setCat(id), { size: 24, selected: me.cat === id });
      });
      this.polBtn = Z.button(this, W / 2, 284, 460, 50, '', () => this.togglePolish(), { size: 22 });
      this.showPolish();

      // tryby: kafelek na każdy, z rekordem gracza
      const n = Z.modes.length, cw = 300, gap = 30;
      Z.modes.forEach((m, i) => {
        const x = W / 2 + (i - (n - 1) / 2) * (cw + gap);
        const d = Z.modeData(me, m.id);
        const rec = d.best ? `🏆 ${m.record ? m.record(d.best) : Z.secs(d.best.time)}` : 'jeszcze nie grane';
        const b = Z.button(this, x, 420, cw, 170, `${i + 1}. ${m.icon} ${m.name}\n${m.desc}\n${rec}`, () => this.go(m), { size: 24 });
        b.label.setLineSpacing(4);
        this.tweens.add({ targets: b, y: 414, duration: 900 + i * 150, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
      Z.text(this, W / 2, 530, `Naciśnij numer gry (1–${n})  ·  ← → zmienia słowa`, 20, { color: INK, fontStyle: '400', backgroundColor: '#ffffffcc' });

      Z.button(this, 110, 40, 190, 50, '← Żółwik', () => { location.href = 'zolwik.html'; }, { size: 22 });
      this.snd = Z.button(this, W - 60, 40, 70, 50, Z.Sfx.on ? '🔊' : '🔇', () => this.snd.label.setText(Z.Sfx.toggle() ? '🔊' : '🔇'), { size: 24 });

      Z.listenKeys(this, e => {
        const i = Z.CATS.indexOf(this.me.cat);
        if (/^[1-9]$/.test(e.key) && Z.modes[+e.key - 1]) this.go(Z.modes[+e.key - 1]);
        else if (e.key === 'ArrowRight') this.setCat(Z.CATS[(i + 1) % Z.CATS.length]);
        else if (e.key === 'ArrowLeft') this.setCat(Z.CATS[(i + Z.CATS.length - 1) % Z.CATS.length]);
      });
    }
    setCat(id) { this.me.cat = id; this.catBtns.forEach((b, i) => b.select(Z.CATS[i] === id)); }
    togglePolish() { this.me.polish = !this.me.polish; this.showPolish(); }
    showPolish() { this.polBtn.label.setText(this.me.polish ? '✅ z polskimi literami (ą ę ż)' : '⬜ bez polskich liter'); }
    go(mode) { Z.save(this.me); this.scene.start(mode.id, { cat: this.me.cat, polish: this.me.polish }); }
    update() { this.scroll(); }
  }
  Z.Menu = Menu;
})();
