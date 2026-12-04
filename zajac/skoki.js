/*
 * Tryb „Skoki”: zając biegnie sam, a na każdym płotku jest litera. Napisz ją, zanim zając dobiegnie,
 * a przeskoczy. Litery na płotkach po kolei układają się w słowa. Nie zdążysz? Zając się zatrzyma
 * i poczeka, aż napiszesz literę – nic nie przepada, tylko trochę wolniej.
 * Tempo dopasowuje się samo: czyste skoki – szybciej, zatrzymania – wolniej.
 *
 * Zapis trybu: { best: { time }, runs }
 */
(() => {
  const Z = window.Zajac;
  const { W, H, GROUND, INK, MUTED, GOOD, BAD, Sfx } = Z;
  const X0 = 200, SPACE = 300, WORD_GAP = 220, TARGET = 30;
  const V0 = 170, VMIN = 120, VMAX = 520;   // px na sekundę
  const JUMP = 220;                         // długość skoku w px

  class Skoki extends Phaser.Scene {
    constructor() { super('skoki'); }
    create(opts) {
      this.opts = opts;
      this.me = Z.player().me;
      this.data_ = Z.modeData(this.me, 'skoki');
      this.words = Z.pickWords(opts.cat, opts.polish, TARGET, 6);
      Object.assign(this, { typed: 0, passed: 0, mistakes: 0, stops: 0, clean: 0, v: V0, started: false, done: false, canRestart: false, elapsed: 0, jump: null, waiting: false });

      this.scroll = Z.scenery(this);
      // płotki z literami; między słowami tabliczka z obrazkiem
      this.hurdles = [];
      let x = X0 + 500;
      this.words.forEach((w, wi) => {
        this.add.image(x - WORD_GAP / 2 - 40, GROUND + 4, 'sign').setOrigin(0.5, 1).setDepth(-4);
        this.add.text(x - WORD_GAP / 2 - 40, GROUND - 92, w.e, { fontSize: 44 }).setOrigin(0.5).setPadding(8).setDepth(-3);
        [...w.w].forEach((ch, ci) => {
          const fence = this.add.image(x, GROUND + 6, 'hurdle').setOrigin(0.5, 1).setDepth(3);
          const bubble = this.add.circle(x, GROUND - 120, 38, 0xffffff).setDepth(3).setStrokeStyle(4, 0xe3e8f0);
          const letter = Z.text(this, x, GROUND - 122, ch, 54, { fontStyle: '800' }).setDepth(3);
          this.hurdles.push({ x, ch, wi, last: ci === w.w.length - 1, fence, bubble, letter, bumped: false });
          x += SPACE;
        });
        x += WORD_GAP;
      });
      this.finishX = x;
      this.add.image(this.finishX, GROUND + 6, 'flag').setOrigin(0, 1).setDepth(-4);
      Z.text(this, this.finishX + 60, GROUND - 210, 'META', 36, { fontStyle: '800' });
      this.cameras.main.setBounds(0, 0, this.finishX + 700, H);

      this.hare = Z.emoji(this, X0, GROUND, '🐇', 96).setDepth(5);
      this.hare.phase = 0;
      this.cameras.main.startFollow(this.hare, true, 0.15, 0.15, -350, 0);
      this.sparks = Z.confetti(this);

      this.buildHud();
      this.markHurdles();
      Z.countdown(this, () => { this.started = true; });
      Z.listenKeys(this, e => this.onKey(e));
    }

    buildHud() {
      const fix = o => o.setScrollFactor(0).setDepth(40);
      this.timer = fix(this.add.text(W - 30, 30, '⏱ 0,0 s', { fontFamily: Z.FONT, fontSize: 34, fontStyle: '800', color: INK }).setOrigin(1, 0).setPadding(6));
      if (this.data_.best) fix(this.add.text(W - 30, 78, `rekord ${Z.secs(this.data_.best.time)}`, { fontFamily: Z.FONT, fontSize: 22, color: MUTED }).setOrigin(1, 0).setPadding(4));
      this.info = fix(this.add.text(30, 30, '', { fontFamily: Z.FONT, fontSize: 26, fontStyle: '700', color: INK }).setPadding(6));
      // słowo, które teraz piszemy, z obrazkiem
      this.hudWord = fix(Z.text(this, W / 2, 70, '', 64, { fontStyle: '800' }));
      // tempo zająca: od żółwia do rakiety
      const bar = fix(this.add.graphics());
      bar.fillStyle(0xffffff, 0.85); bar.fillRoundedRect(W / 2 - 200, 130, 400, 16, 8);
      this.speedFill = fix(this.add.graphics());
      fix(this.add.text(W / 2 - 230, 138, '🐢', { fontSize: 24 }).setOrigin(0.5).setPadding(6));
      fix(this.add.text(W / 2 + 230, 138, '🚀', { fontSize: 24 }).setOrigin(0.5).setPadding(6));
      fix(this.add.text(30, H - 40, 'Esc – menu', { fontFamily: Z.FONT, fontSize: 18, color: '#ffffff' }).setPadding(4));
    }
    showInfo() { this.info.setText(`✅ czyste skoki: ${this.clean}` + (this.stops ? `   ✋ zatrzymania: ${this.stops}` : '')); }

    // płotek do napisania jest wyróżniony; na górze słowo, z którego są litery
    markHurdles() {
      const cur = this.hurdles[this.typed];
      this.hurdles.forEach((h, i) => {
        h.letter.setColor(i < this.typed ? GOOD : i === this.typed ? INK : '#9aa5b8');
        h.bubble.setFillStyle(i === this.typed ? 0xffe066 : 0xffffff);
      });
      if (!cur) { this.hudWord.setText('🏁'); return; }
      this.hudWord.setText(`${this.words[cur.wi].e}  ${this.words[cur.wi].w}`);
    }

    onKey(e) {
      if (e.key === 'Escape') { this.scene.start('menu'); return; }
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      const key = Z.typed(e);
      const h = this.hurdles[this.typed];
      if (!this.started || !key || !h) return;
      e.preventDefault();
      // płotek musi być już widać – nie piszemy w ciemno daleko do przodu
      if (h.x - this.hare.x > W * 0.75) return;
      if (!Z.same(h.ch, key)) { this.bad(h); return; }
      Sfx.key(this.typed % 8);
      this.tweens.add({ targets: [h.letter, h.bubble], scale: { from: 1.4, to: 1 }, duration: 200, ease: 'Back.easeOut' });
      this.typed++;
      if (h.last) { Sfx.word(); this.sparks(20, h.x, GROUND - 160); }
      this.waiting = false;
      this.markHurdles();
    }

    bad(h) {
      this.mistakes++;
      Sfx.bad();
      h.letter.setColor(BAD);
      this.tweens.add({ targets: h.letter, x: { from: h.x - 10, to: h.x }, duration: 260, ease: 'Elastic.easeOut', onComplete: () => this.markHurdles() });
    }

    finish() {
      this.done = true;
      const time = this.elapsed, d = this.data_;
      const firstRun = !d.best, record = firstRun || time < d.best.time;
      const stars = this.stops === 0 && this.mistakes <= 1 ? 3 : this.stops <= 2 ? 2 : 1;
      d.runs++;
      if (record) d.best = { time: +time.toFixed(2) };
      Z.save(this.me);
      Sfx.win();
      for (let i = 0; i < 4; i++) this.time.delayedCall(200 + i * 150, () =>
        this.sparks(40, this.finishX + Phaser.Math.Between(-80, 160), GROUND - Phaser.Math.Between(150, 300)));
      this.time.delayedCall(900, () => Z.results(this, {
        title: record && !firstRun ? '🏆 Nowy rekord!' : 'Meta! 🏁',
        stars,
        lines: [
          `Czas: ${Z.secs(time)}   ·   Czyste skoki: ${this.clean} z ${this.hurdles.length}`,
          this.stops ? `Zając zatrzymał się ${this.stops} ${this.stops === 1 ? 'raz' : 'razy'} – pisz literę wcześniej 👀` : 'Ani jednego zatrzymania! 🐇💨',
          'Gwiazdki: bez zatrzymań i bez pomyłek.',
        ],
      }));
    }

    update(_, dms) {
      const dt = Math.min(dms / 1000, 0.05);
      this.scroll();
      const hare = this.hare;
      if (this.started && !this.done) {
        this.elapsed += dt;
        this.timer.setText('⏱ ' + Z.secs(this.elapsed));
      }

      if (this.started && !this.done) {
        const h = this.hurdles[this.passed];
        if (this.jump) {
          // w powietrzu
          hare.x += this.v * 1.15 * dt;
          const p = Math.min(1, (hare.x - this.jump.from) / JUMP);
          hare.y = GROUND - Math.sin(p * Math.PI) * 140;
          hare.angle = (0.5 - p) * -20;
          if (p >= 1) {
            hare.y = GROUND; hare.angle = 0;
            if (!h.bumped) { this.clean++; this.v = Math.min(VMAX, this.v * 1.06); }
            this.passed++; this.jump = null;
            this.showInfo();
          }
        } else if (h && this.passed < this.typed && h.x - hare.x < JUMP / 2) {
          // płotek napisany – skok
          this.jump = { from: hare.x };
          Sfx.jump();
        } else if (h && this.passed >= this.typed && h.x - hare.x < 70) {
          // nie zdążyliśmy: zając staje przed płotkiem i czeka na literę
          hare.x = h.x - 70;
          if (!h.bumped) {
            h.bumped = true; this.stops++; this.waiting = true;
            this.v = Math.max(VMIN, this.v * 0.8);
            Sfx.bump();
            this.tweens.add({ targets: h.fence, angle: { from: 8, to: 0 }, duration: 500, ease: 'Elastic.easeOut' });
            this.tweens.add({ targets: [h.bubble, h.letter], scale: { from: 1.5, to: 1.15 }, duration: 300, yoyo: true, repeat: 2 });
            this.showInfo();
          }
          hare.phase = 0;
          hare.y = GROUND - Math.abs(Math.sin(this.time.now / 120)) * 6;   // przestępuje z nogi na nogę
        } else {
          // bieg
          hare.x += this.v * dt;
          hare.phase += dt * (8 + this.v / 30);
          hare.y = GROUND - Math.abs(Math.sin(hare.phase)) * 18;
          if (!h && hare.x >= this.finishX) this.finish();
        }
      }

      // pasek tempa
      const f = (this.v - VMIN) / (VMAX - VMIN);
      this.speedFill.clear().fillStyle(Phaser.Display.Color.GetColor(255, 191 - f * 90, 105 - f * 60), 1).fillRoundedRect(W / 2 - 200, 130, Math.max(16, 400 * f), 16, 8);
    }
  }

  Z.addMode({ id: 'skoki', name: 'Skoki', icon: '🚧', desc: 'Litera – i hop przez płotek!', scene: Skoki });
})();
