/*
 * Tryb „Skoki”: zając biegnie sam, a na każdym płotku jest litera. Napisz ją, zanim zając dobiegnie,
 * a przeskoczy. Litery na płotkach po kolei układają się w słowa. Nie zdążysz? Zając najpierw zwolni,
 * a jeśli dalej nie ma litery, zatrzyma się i poczeka – nic nie przepada, tylko trochę wolniej.
 * Tempo dopasowuje się samo: skoki bez hamowania – szybciej, zatrzymania – wolniej.
 * Kolejny bieg zaczyna się od START_SHARE tempa, na którym zwykle kończysz (mediana ostatnich RECENT).
 *
 * Duch – twój zwykły bieg: środkowy (mediana czasu) z ostatnich RECENT. Pokazuje, czy biegasz
 * szybciej niż zwykle; to nie gwiazdka, tylko podpowiedź, czy idziesz do przodu.
 *
 * Zapis trybu: { runs, best: { time },
 *   recent: { basic|pl: [{ time, v, track }] } – ostatnie biegi, osobno z polskimi literami i bez }
 * v – tempo na mecie (px/s); track – ułamek trasy co STEP sekund (z tego biegnie duch).
 */
(() => {
  const Z = window.Zajac;
  const { W, H, GROUND, INK, MUTED, GOOD, BAD, Sfx } = Z;
  const X0 = 200, SPACE = 300, WORD_GAP = 220, TARGET = 30;
  // px na sekundę; płotek co 300 px, więc 300 px/s to 60 liter na minutę
  const V0 = 170, VMIN = 120, VMAX = 380;
  const SPEED_UP = 6;                       // tyle px/s więcej po każdym czystym skoku
  const SLOW_DOWN = 0.85;                   // po zatrzymaniu przy płotku
  // Hamowanie: gdy najbliższy nienapisany płotek jest bliżej niż BRAKE px od miejsca zatrzymania,
  // zając zwalnia (najwyżej do CRAWL tempa) – dziecko ma chwilę więcej, zanim zając stanie.
  const STOP = 70, BRAKE = 240, CRAWL = 0.2;
  const HOP = 220;                          // skok po mocnym hamowaniu: najwyżej sekunda w powietrzu
  const REACH = W * 0.75;                  // literę płotka można napisać (i widać ją) dopiero tak blisko zająca
  const EASY = 0.75;                       // skok bez hamowania: zając nie zwolnił poniżej 75% tempa
  const JUMP = 220;                         // długość skoku w px
  const STEP = 0.2, RECENT = 5;             // ślad ducha co 0,2 s; pamiętamy 5 ostatnich biegów
  const START_SHARE = 0.9;                  // start: 90% tempa, na którym zwykle kończysz

  // zwykłe tempo na mecie (mediana ostatnich biegów); nowy gracz – tak, jakby zwykle kończył na V0 / START_SHARE
  function usualPace(d, key) {
    const recent = (d.recent && d.recent[key]) || [];
    return recent.length ? Z.median(recent.map(r => r.v)) : V0 / START_SHARE;
  }
  // tempo na start: START_SHARE zwykłego (nowy gracz – dokładnie V0)
  function startPace(d, key) {
    return Phaser.Math.Clamp(Math.round(usualPace(d, key) * START_SHARE), VMIN, VMAX);
  }
  // ikonka tempa – względem twojego zwykłego tempa, nie stałych progów: 🚀 to „tak szybko jak zwykle
  // na mecie albo szybciej”, więc zmienia się tak samo u wolno i szybko piszących.
  // Start (90%) to 🐆; jedno zatrzymanie (×0,85) to 🐇.
  const LEVELS = [
    { from: 0, icon: '🐢' },
    { from: 0.7, icon: '🐇' },
    { from: 0.85, icon: '🐆' },
    { from: 1, icon: '🚀' },
  ];
  const levelOf = (v, usual) => LEVELS.reduce((n, l, i) => (v >= l.from * usual - 0.5 ? i : n), 0);
  // duch: zwykły bieg – środkowy czas z ostatnich (przy parzystej liczbie szybszy ze środkowych)
  function typicalRun(d, key) {
    const recent = (d.recent && d.recent[key]) || [];
    if (!recent.length) return null;
    const s = [...recent].sort((a, b) => a.time - b.time);
    return s[(s.length - 1) >> 1];
  }
  Z.skokiPace = startPace;   // do sprawdzania

  class Skoki extends Phaser.Scene {
    constructor() { super('skoki'); }
    create(opts) {
      this.opts = opts;
      // klawiatura na ekranie najpierw: od niej zależy, ile miejsca zostaje na grę (Z.camera)
      Z.kb.show(this, { polish: opts.polish });
      this.me = Z.player().me;
      const d = this.data_ = Z.modeData(this.me, 'skoki');
      d.recent = d.recent || {};
      this.key = opts.polish ? 'pl' : 'basic';
      this.usual = usualPace(d, this.key);
      this.v0 = startPace(d, this.key);
      this.ghostRun = typicalRun(d, this.key);
      this.words = Z.pickWords(opts.cat, opts.polish, TARGET, 6);
      Object.assign(this, { track: [0], nextSample: STEP, typed: 0, passed: 0, mistakes: 0, stops: 0, clean: 0, v: this.v0, speed: this.v0, slowest: Infinity, started: false, done: false, canRestart: false, elapsed: 0, jump: null, waiting: false });

      this.scroll = Z.scenery(this);
      // płotki z literami; między słowami tabliczka z obrazkiem
      this.hurdles = [];
      let x = X0 + 500;
      this.words.forEach((w, wi) => {
        Z.image(this, x - WORD_GAP / 2 - 40, GROUND + 4, 'sign').setOrigin(0.5, 1).setDepth(-4);
        Z.icon(this, x - WORD_GAP / 2 - 40, GROUND - Z.SIGN_MID, w.e, 44).setDepth(-3);
        [...w.w].forEach((ch, ci) => {
          const fence = Z.image(this, x, GROUND + 6, 'hurdle').setOrigin(0.5, 1).setDepth(3);
          const bubble = this.add.circle(x, GROUND - 120, 38, 0xffffff).setDepth(3).setStrokeStyle(4, 0xe3e8f0);
          const letter = Z.text(this, x, GROUND - 122, ch, 54, { fontStyle: '800' }).setDepth(3).setVisible(false);
          this.hurdles.push({ x, ch, wi, last: ci === w.w.length - 1, fence, bubble, letter, bumped: false });
          x += SPACE;
        });
        x += WORD_GAP;
      });
      this.finishX = x;
      Z.image(this, this.finishX, GROUND + 6, 'flag').setOrigin(0, 1).setDepth(-4);
      Z.text(this, this.finishX + 60, GROUND - 210, 'META', 36, { fontStyle: '800' });
      Z.camera(this);   // śledzenie zająca – niżej, gdy już jest

      // duch biegnie trochę z tyłu, za płotkami; podpis pod nim (o rząd niżej niż podpis zająca)
      if (this.ghostRun) {
        this.ghost = Z.emoji(this, X0, GROUND - 14, '🐇', 84).setDepth(2).setAlpha(0.35);
        this.ghost.tag = Z.text(this, X0, 0, 'Twój zwykły bieg', 20, { color: MUTED, backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(2);
      }
      this.hare = Z.emoji(this, X0, GROUND, '🐇', 96).setDepth(5);
      this.hare.phase = 0;
      // kto biegnie: zwierzątko i imię pod łapami – nad zającem są już litery na płotkach
      this.who = Z.who();
      this.hare.tag = Z.text(this, X0, GROUND + 30, this.who.label, 20, { color: INK, backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(5);
      Z.camera(this, { width: this.finishX + 700, follow: this.hare, lerp: 0.15, offsetX: -350 });
      this.sparks = Z.confetti(this);
      this.dust = this.add.particles(0, 0, 'dot', { speed: { min: 20, max: 80 }, angle: { min: 180, max: 260 }, scale: { start: 0.9, end: 0 }, alpha: { start: 0.7, end: 0 }, lifespan: 500, tint: 0xd9b38c, emitting: false }).setDepth(4);
      // smugi stoją w miejscu na trasie, a zając ucieka do przodu – wyglądają jak wiatr za nim
      this.streaks = this.add.particles(0, 0, 'dot', { speed: 0, scaleX: { start: 3.5, end: 0 }, scaleY: 0.22, alpha: { start: 0.9, end: 0 }, lifespan: 300, emitting: false }).setDepth(4);

      this.buildHud();
      this.markHurdles();
      Z.ready(this, () => { this.started = true; });
      Z.listenKeys(this, e => this.onKey(e));
    }

    buildHud() {
      const fix = o => o.setScrollFactor(0).setDepth(40);
      this.timer = fix(this.add.text(W - 30, 30, '⏱ 0,0 s', { fontFamily: Z.FONT, fontSize: 34, fontStyle: '800', color: INK }).setOrigin(1, 0).setPadding(6));
      if (this.data_.best) fix(this.add.text(W - 30, 78, `rekord ${Z.secs(this.data_.best.time)}`, { fontFamily: Z.FONT, fontSize: 22, color: MUTED }).setOrigin(1, 0).setPadding(4));
      this.info = fix(this.add.text(30, 30, '', { fontFamily: Z.FONT, fontSize: 26, fontStyle: '700', color: INK }).setPadding(6));
      // słowo, które teraz piszemy, z obrazkiem
      this.hudWord = fix(Z.text(this, W / 2, 70, '', 64, { fontStyle: '800' }));
      // tempo zająca: ikonka pod licznikiem skoków (🐢 🐇 🐆 🚀)
      // każda zmierzona osobno (Z.icon), widać tylko bieżącą; zwierzęta patrzą w prawo, tam gdzie biegnie zając
      this.level = levelOf(this.v, this.usual);
      this.badges = LEVELS.map((l, i) => {
        const b = fix(Z.icon(this, 70, 118, l.icon, 56)).setVisible(i === this.level);
        b.face = l.icon === '🚀' ? 1 : Z.FACE;
        return b.setScale(b.face, 1);
      });
      // mini-trasa: gdzie jesteś ty, a gdzie twój zwykły bieg (duch bywa poza ekranem)
      if (this.ghost) {
        const track = fix(this.add.graphics());
        track.fillStyle(0xffffff, 0.8); track.fillRoundedRect(W / 2 - 200, 134, 400, 10, 5);
        fix(this.add.text(W / 2 + 214, 139, '🏁', { fontSize: 22 }).setOrigin(0.5).setPadding(6));
        const dot = (a, e) => fix(this.add.text(W / 2 - 200, 139, e, { fontSize: 24 }).setOrigin(0.5).setPadding(6).setScale(Z.FACE, 1).setAlpha(a));
        this.mini = { ghost: dot(0.4, '🐇'), hare: dot(1, this.who.icon) };   // ty – twoje zwierzątko
      }
      Z.exitButton(this);
    }
    showInfo() { this.info.setText(`✅ czyste skoki: ${this.clean}`); this.showLevel(); }

    // ikonka tempa: w górę – podskok i dźwięk; w dół – po cichu, bez żadnego komentarza
    showLevel() {
      const level = levelOf(this.v, this.usual);
      if (level === this.level) return;
      const up = level > this.level;
      this.level = level;
      this.badges.forEach((b, i) => b.setVisible(i === level));
      if (!up) return;
      const b = this.badges[level];
      this.tweens.add({ targets: b, scaleX: { from: b.face * 1.7, to: b.face }, scaleY: { from: 1.7, to: 1 }, duration: 450, ease: 'Back.easeOut' });
      Sfx.up();
    }

    // Na szerokim ekranie widać płotki dalej, niż sięga pisanie – ich bańki są puste. Litera wyskakuje,
    // gdy płotek podjedzie na REACH: wtedy można ją napisać. Ten sam zasięg na każdym ekranie.
    revealLetters() {
      for (const h of this.hurdles) {
        if (h.x - this.hare.x > REACH) break;
        if (h.letter.visible) continue;
        h.letter.setVisible(true);
        this.tweens.add({ targets: [h.letter, h.bubble], scale: { from: 0.4, to: 1 }, duration: 260, ease: 'Back.easeOut' });
      }
    }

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
      if (e.key === 'Escape') { Z.back(this); return; }
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      const key = Z.typed(e);
      const h = this.hurdles[this.typed];
      if (!this.started || !key || !h) return;
      e.preventDefault();
      // litera płotka musi już być odkryta – nie piszemy w ciemno daleko do przodu
      this.revealLetters();
      if (!h.letter.visible) return;
      if (!Z.same(h.ch, key)) { this.bad(h); return; }
      Z.kb.clear();
      Sfx.key(this.typed % 8);
      this.tweens.add({ targets: [h.letter, h.bubble], scale: { from: 1.4, to: 1 }, duration: 200, ease: 'Back.easeOut' });
      this.typed++;
      if (h.last) { Sfx.word(); this.sparks(20, h.x, GROUND - 160); }
      this.waiting = false;
      this.markHurdles();
    }

    bad(h) {
      this.mistakes++;
      Z.kb.miss(h.ch);   // na tablecie: właściwy klawisz mruga
      Sfx.bad();
      h.letter.setColor(BAD);
      this.tweens.add({ targets: h.letter, x: { from: h.x - 10, to: h.x }, duration: 260, ease: 'Elastic.easeOut', onComplete: () => this.markHurdles() });
    }

    finish() {
      this.done = true;
      this.track.push(1);
      const time = this.elapsed, d = this.data_, key = this.key;
      const firstRun = !d.best, record = firstRun || time < d.best.time;
      const beatGhost = !!this.ghostRun && time < this.ghostRun.time;
      const stars = [
        { label: 'Dokładnie', got: Z.accurate(this.typed, this.mistakes) },
        { label: 'Bez zatrzymania', got: this.stops <= 1 },
        // zając skończył szybciej, niż zaczął: dziecko długo nadążało za płotkami
        { label: 'Rozpędzony', got: this.v > this.v0 },
      ];
      d.runs++;
      if (record) d.best = { time: +time.toFixed(2) };
      d.recent[key] = [...(d.recent[key] || []), { time: +time.toFixed(2), v: Math.round(this.v), track: this.track }].slice(-RECENT);
      Z.save(this.me);
      Sfx.win();
      for (let i = 0; i < 4; i++) this.time.delayedCall(200 + i * 150, () =>
        this.sparks(40, this.finishX + Phaser.Math.Between(-80, 160), GROUND - Phaser.Math.Between(150, 300)));
      this.time.delayedCall(900, () => Z.results(this, {
        title: record && !firstRun ? '🏆 Nowy rekord!' : beatGhost ? '🚀 Szybciej niż zwykle!' : 'Meta! 🏁',
        stars,
        lines: [
          `Czas: ${Z.secs(time)}   ·   Czyste skoki: ${this.clean} z ${this.hurdles.length}`,
          this.stops ? `Zając odpoczął ${this.stops} ${this.stops === 1 ? 'raz' : 'razy'} przy płotkach 🐇` : 'Ani jednego zatrzymania! 🐇💨',
        ],
      }));
    }

    // duch biegnie po tej trasie tak, jak zwykły bieg po swojej (ułamek trasy w czasie)
    // i przeskakuje płotki, które tu stoją
    moveGhost() {
      const g = this.ghost;
      if (!g) return;
      const tr = this.ghostRun.track, i = this.started ? this.elapsed / STEP : 0, a = Math.floor(i);
      const f = a >= tr.length - 1 ? 1 : tr[a] + (tr[a + 1] - tr[a]) * (i - a);
      const x = X0 + f * (this.finishX - X0);
      const moving = x - g.x > 0.5;
      g.x = x;
      const h = this.hurdles.find(h => Math.abs(h.x - x) < JUMP / 2);
      const base = GROUND - 14;
      if (h && moving) g.y = base - Math.sin((x - h.x + JUMP / 2) / JUMP * Math.PI) * 140;
      else g.y = base - (moving ? Math.abs(Math.sin(this.elapsed * 14)) * 14 : 0);
      g.tag.x = g.x; g.tag.y = GROUND + 64;   // pod nogami, rząd niżej niż podpis zająca
    }

    update(_, dms) {
      this.revealLetters();
      const dt = Math.min(dms / 1000, 0.05);
      this.scroll();
      const hare = this.hare;
      if (this.started && !this.done) {
        this.elapsed += dt;
        this.timer.setText('⏱ ' + Z.secs(this.elapsed));
        // ślad dla przyszłego ducha: jaka część trasy po każdych STEP sekundach
        const len = this.finishX - X0;
        while (this.elapsed >= this.nextSample) {
          this.track.push(+Phaser.Math.Clamp((hare.x - X0) / len, 0, 1).toFixed(3));
          this.nextSample += STEP;
        }
      }
      this.moveGhost();

      if (this.started && !this.done) {
        const h = this.hurdles[this.passed];
        if (this.jump) {
          // w powietrzu: dalej w tym samym tempie, tylko w górę i w dół
          hare.x += this.speed * dt;
          const p = Math.min(1, (hare.x - this.jump.from) / JUMP);
          hare.y = GROUND - Math.sin(p * Math.PI) * 140;
          hare.angle = (0.5 - p) * -20;
          if (p >= 1) {
            hare.y = GROUND; hare.angle = 0;
            if (!h.bumped) {
              this.clean++;
              // tempo rośnie tylko, gdy zając nie musiał zwalniać przed tym płotkiem
              if (this.jump.easy) this.v = Math.min(VMAX, this.v + SPEED_UP);
            }
            this.passed++; this.jump = null;
            this.showInfo();
          }
        } else if (h && this.passed < this.typed && h.x - hare.x < JUMP / 2) {
          // płotek napisany – skok; z miejsca albo z truchtu zając odbija się mocniej, żeby nie wisiał w powietrzu
          if (this.speed < 0.6 * this.v) this.speed = Math.max(this.speed, HOP);
          this.jump = { from: hare.x, easy: this.slowest >= EASY * this.v };
          this.slowest = Infinity;
          Sfx.jump();
        } else if (h && this.passed >= this.typed && h.x - hare.x <= STOP + 0.5) {
          // nie zdążyliśmy: zając staje przed płotkiem i czeka na literę
          hare.x = h.x - STOP;
          this.speed = 0; this.slowest = 0;
          if (!h.bumped) {
            h.bumped = true; this.stops++; this.waiting = true;
            this.v = Math.max(VMIN, this.v * SLOW_DOWN);
            Sfx.bump();
            this.tweens.add({ targets: h.fence, angle: { from: 8, to: 0 }, duration: 500, ease: 'Elastic.easeOut' });
            this.tweens.add({ targets: [h.bubble, h.letter], scale: { from: 1.5, to: 1.15 }, duration: 300, yoyo: true, repeat: 2 });
            this.showInfo();
          }
          hare.phase = 0;
          hare.y = GROUND - Math.abs(Math.sin(this.time.now / 120)) * 6;   // przestępuje z nogi na nogę
        } else {
          // bieg: pełne tempo, dopóki najbliższy nienapisany płotek jest daleko; im bliżej, tym wolniej
          const next = this.hurdles[this.typed];
          let target = this.v;
          if (next) target *= Phaser.Math.Clamp((next.x - STOP - hare.x) / BRAKE, CRAWL, 1);
          this.speed += (target - this.speed) * Math.min(1, dt * (target < this.speed ? 6 : 3));
          this.slowest = Math.min(this.slowest, this.speed);
          hare.x += this.speed * dt;
          // nienapisany płotek tuż przed nami: dojdź do niego, ale nie dalej
          if (h && this.passed >= this.typed) hare.x = Math.min(hare.x, h.x - STOP);
          hare.phase += dt * (8 + this.speed / 30);
          hare.y = GROUND - Math.abs(Math.sin(hare.phase)) * 18;
          if (!h && hare.x >= this.finishX) this.finish();
        }
      }

      hare.tag.x = hare.x;
      if (this.mini) {
        const len = this.finishX - X0, at = x => W / 2 - 200 + Phaser.Math.Clamp((x - X0) / len, 0, 1) * 400;
        this.mini.ghost.x = at(this.ghost.x); this.mini.hare.x = at(hare.x);
      }
      // szybkość widać też w świecie: od 🐆 kurz spod łap, przy 🚀 więcej kurzu i smugi za zającem
      if (this.started && !this.done && this.level >= 2 && this.speed > 0.8 * this.v) {
        const rocket = this.level >= 3;
        if (!this.jump && Math.random() < (rocket ? 0.5 : 0.25)) this.dust.explode(1, hare.x - 30, GROUND - 6);
        if (rocket && Math.random() < 0.45) this.streaks.explode(1, hare.x - 60 - Math.random() * 30, hare.y - 20 - Math.random() * 60);
      }
    }
  }

  Z.addMode({ id: 'skoki', name: 'Skoki', icon: '🚧', desc: 'Litera – i hop przez płotek!', scene: Skoki, levels: Z.wordLevels });
})();
