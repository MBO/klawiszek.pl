/*
 * Tryb „Wyścig”: zając biegnie, kiedy dziecko pisze – każda dobra litera to kawałek trasy.
 * Pomyłka nie cofa zająca, ale się potyka. Trzy gwiazdki, każda za co innego: Dokładnie, Przed Żółwikiem, Równo.
 *
 * Dwóch rywali, każdy z innych danych:
 *   Żółwik – rozgrywający: twoje zwykłe tempo, trochę wolniej. Biegnie równo przez cały wyścig
 *            (żadnego doganiania ani czekania). Piszesz jak zwykle – wygrywasz o włos.
 *   duch   – twój najlepszy bieg z ostatnich RECENT: pokazuje, czy idziesz do przodu. Stary
 *            szczęśliwy rekord sam wypada z listy, więc niczego nie trzeba kasować.
 *
 * Zapis trybu: { runs, best: { time } – rekord wszech czasów (tylko liczba),
 *   recent: { basic|pl: [{ spl, time, track }] } – ostatnie biegi, osobno z polskimi literami i bez,
 *   turtle: { basic|pl: spl } – tempo Żółwika w ostatnim wyścigu }
 * spl – sekundy na literę; track – ułamek trasy co STEP sekund (z tego jedzie duch).
 */
(() => {
  const Z = window.Zajac;
  const { W, H, GROUND, INK, MUTED, GOOD, BAD, FACE, Sfx } = Z;
  const PX = 72, X0 = 260;
  const TARGET = 46;         // ile liter ma trasa (mniej więcej)
  const STEP = 0.2;          // co ile sekund zapisujemy ślad ducha
  const RECENT = 5;          // tyle ostatnich biegów pamiętamy

  // ---------- tempo Żółwika (sekundy na literę: więcej = wolniej) ----------
  const TURTLE = {
    share: 0.9,        // 90% twojej zwykłej szybkości (mediana ostatnich biegów)
    cap: 0.95,         // nigdy szybciej niż 95% twojego najlepszego z ostatnich – zawsze do pobicia
    step: 0.1,         // po jednym wyścigu tempo zmienia się najwyżej o 10%
    slowest: 3,        // 20 liter na minutę – wolniej tylko wtedy, gdy dziecko też pisze wolniej
    fromZolwik: 0.8,   // bez wyścigów: 80% średniej szybkości z gry Żółwik (spokojne pisanie)
    fresh: 2,          // nowy gracz bez żadnych danych: 30 liter na minutę
  };
  const median = Z.median;
  // średnia szybkość z Żółwika (stats.ms / stats.chars), jeśli dziecko już tam pisało
  function zolwikSpl() {
    const s = window.Klawiszek.load();
    const p = s.games.zolwik && s.games.zolwik.players && s.games.zolwik.players[s.current];
    const st = p && p.stats;
    return st && st.chars >= 20 && st.ms > 0 ? st.ms / 1000 / st.chars : null;
  }
  // tempo na najbliższy wyścig: z ostatnich biegów (albo z Żółwika, albo powoli), wygładzone i z limitami
  function turtlePace(d, key) {
    const recent = d.recent[key] || [];
    let spl;
    if (recent.length) spl = median(recent.map(r => r.spl)) / TURTLE.share;
    else { const z = zolwikSpl(); spl = z ? z / TURTLE.fromZolwik : TURTLE.fresh; }
    // wygładzamy dopiero od drugiego wyścigu: po pierwszym tempo Żółwika było tylko zgadywane,
    // więc od razu przeskakuje do tego, jak dziecko naprawdę biega
    const prev = d.turtle[key];
    if (prev && recent.length >= 2) spl = Math.min(prev * (1 + TURTLE.step), Math.max(prev * (1 - TURTLE.step), spl));
    spl = Math.min(spl, TURTLE.slowest);
    // na końcu, bo to najważniejsze: Żółwika zawsze da się pokonać – także gdy dziecko pisze wolniej
    // niż „najwolniejszy” Żółwik
    if (recent.length) spl = Math.max(spl, Math.min(...recent.map(r => r.spl)) / TURTLE.cap);
    return spl;
  }

  // ⭐ Równo: najwyżej LONG_OK długich przerw w środku słów. Długa = ponad 3× twoja zwykła przerwa
  // (mediana), ale co najmniej 2 s – tak samo uczciwie dla wolno i szybko piszących.
  const LONG_OK = 2;
  function steady(gaps) {
    if (gaps.length < 3) return true;
    const limit = Math.max(2, 3 * median(gaps));
    return gaps.filter(g => g > limit).length <= LONG_OK;
  }
  Z.steady = steady;   // do sprawdzania

  Z.turtlePace = turtlePace;   // także do sprawdzania i (kiedyś) do panelu rodzica

  class Race extends Phaser.Scene {
    constructor() { super('race'); }
    create(opts) {
      this.opts = opts;
      // klawiatura na ekranie najpierw: od niej zależy, ile miejsca zostaje na grę (Z.camera)
      Z.kb.show(this, { polish: opts.polish });
      this.me = Z.player().me;
      const d = this.data_ = Z.modeData(this.me, 'race');
      d.recent = d.recent || {}; d.turtle = d.turtle || {};
      if (d.best) delete d.best.track;   // starszy zapis: duch był rekordem wszech czasów
      this.key = opts.polish ? 'pl' : 'basic';
      this.words = Z.pickWords(opts.cat, opts.polish, TARGET);
      this.total = this.words.reduce((n, w) => n + w.w.length, 0);
      this.finishX = X0 + this.total * PX;
      this.turtleSpl = turtlePace(d, this.key);
      this.turtleTime = this.total * this.turtleSpl;
      // duch: najlepszy z ostatnich biegów (z polskimi literami albo bez – tak jak teraz)
      const recent = d.recent[this.key] || [];
      this.ghostRun = recent.length ? recent.reduce((a, b) => (b.time < a.time ? b : a)) : null;
      Object.assign(this, { wi: 0, ci: 0, typed: 0, mistakes: 0, started: false, done: false, canRestart: false, elapsed: 0, track: [0], nextSample: STEP, hits: [], gaps: [], lastHit: 0 });

      Z.camera(this);   // śledzenie zająca – niżej, gdy już jest
      this.scroll = Z.scenery(this);

      // start, tabliczki ze słowami, meta
      this.add.rectangle(X0, GROUND + 6, 8, 40, 0xffffff).setOrigin(0.5, 1);
      let pos = 0;
      this.signs = this.words.map(w => {
        const x = X0 + (pos + w.w.length / 2) * PX;
        pos += w.w.length;
        Z.image(this, x, GROUND + 4, 'sign').setOrigin(0.5, 1).setDepth(-4);
        return Z.icon(this, x, GROUND - Z.SIGN_MID, w.e, 44).setDepth(-3);
      });
      Z.image(this, this.finishX, GROUND + 6, 'flag').setOrigin(0, 1).setDepth(-4);
      Z.text(this, this.finishX + 60, GROUND - 210, 'META', 36, { fontStyle: '800' });

      // biegacze, każdy na swoim torze: duch z tyłu, zając, Żółwik z przodu
      const runner = (emoji, size, y, depth, label, color, below) => {
        const r = Z.emoji(this, X0, y, emoji, size).setDepth(depth);
        r.baseY = y;
        r.tag = Z.text(this, X0, 0, label, 20, { color, backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(depth);
        r.tagBelow = below;
        return r;
      };
      this.turtle = runner('🐢', 64, GROUND + 60, 7, 'Żółwik', GOOD, true);
      if (this.ghostRun) this.ghost = runner('🐇', 84, GROUND - 14, 2, 'Ostatnio najlepszy', MUTED).setAlpha(0.35);
      this.who = Z.who();
      this.hare = runner('🐇', 96, GROUND, 5, this.who.label, INK);
      this.hare.phase = 0;
      Z.camera(this, { width: this.finishX + 700, follow: this.hare, lerp: 0.12, offsetX: -300 });

      this.dust = this.add.particles(0, 0, 'dot', { speed: { min: 20, max: 80 }, angle: { min: 180, max: 260 }, scale: { start: 0.9, end: 0 }, alpha: { start: 0.7, end: 0 }, lifespan: 500, tint: 0xd9b38c, emitting: false }).setDepth(4);
      this.sparks = Z.confetti(this);

      this.buildHud();
      this.showWord();
      Z.ready(this, () => { this.started = true; });
      Z.listenKeys(this, e => this.onKey(e));
    }

    buildHud() {
      const fix = o => o.setScrollFactor(0).setDepth(40);
      const panel = fix(this.add.graphics());
      panel.fillStyle(0x000000, 0.1); panel.fillRoundedRect(W / 2 - 400, 26, 800, 150, 26);
      panel.fillStyle(0xffffff, 0.95); panel.fillRoundedRect(W / 2 - 400, 20, 800, 150, 26);
      this.hudEmoji = fix(this.add.text(W / 2 - 320, 95, '', { fontSize: 76 }).setOrigin(0.5).setPadding(10));
      this.hudNext = fix(this.add.text(W / 2 + 385, 160, '', { fontFamily: Z.FONT, fontSize: 20, color: MUTED }).setOrigin(1, 1).setPadding(4));
      this.letters = [];
      // mini-trasa: kto gdzie jest
      const bar = fix(this.add.graphics());
      bar.fillStyle(0xffffff, 0.8); bar.fillRoundedRect(W / 2 - 300, 196, 600, 14, 7);
      this.mini = {};
      const dot = (k, e, a) => { this.mini[k] = fix(this.add.text(W / 2 - 300, 203, e, { fontSize: 26 }).setOrigin(0.5).setPadding(6).setScale(FACE, 1).setAlpha(a)); };
      fix(this.add.text(W / 2 + 312, 203, '🏁', { fontSize: 26 }).setOrigin(0.5).setPadding(6));
      dot('turtle', '🐢', 1);
      if (this.ghost) dot('ghost', '🐇', 0.4);
      dot('hare', this.who.icon, 1);   // ty: twoje zwierzątko – od razu widać, która kropka to ty, a która duch
      this.timer = fix(this.add.text(W - 30, 30, '⏱ 0,0 s', { fontFamily: Z.FONT, fontSize: 34, fontStyle: '800', color: INK }).setOrigin(1, 0).setPadding(6));
      if (this.data_.best) fix(this.add.text(W - 30, 78, `rekord ${Z.secs(this.data_.best.time)}`, { fontFamily: Z.FONT, fontSize: 22, color: MUTED }).setOrigin(1, 0).setPadding(4));
      fix(this.add.text(W - 30, this.data_.best ? 106 : 78, `🐢 ${Math.round(60 / this.turtleSpl)} liter/min`, { fontFamily: Z.FONT, fontSize: 20, color: MUTED }).setOrigin(1, 0).setPadding(4));
      Z.exitButton(this);
    }

    showWord() {
      this.letters.forEach(l => l.destroy());
      const w = this.words[this.wi];
      this.hudEmoji.setText(w.e);
      this.tweens.add({ targets: this.hudEmoji, scale: { from: 0.4, to: 1 }, duration: 250, ease: 'Back.easeOut' });
      const next = this.words[this.wi + 1];
      this.hudNext.setText(next ? `potem: ${next.e}` : 'ostatnie słowo! 🏁');
      const style = { fontFamily: Z.FONT, fontSize: 80, fontStyle: '800', color: INK };
      this.letters = [...w.w].map(ch => this.add.text(0, 95, ch, style).setOrigin(0.5).setPadding(8).setScrollFactor(0).setDepth(41));
      const gap = 4, width = this.letters.reduce((s, l) => s + l.width - 16 + gap, -gap);
      let x = W / 2 + 40 - width / 2;
      this.letters.forEach(l => { l.x = x + (l.width - 16) / 2; l.homeX = l.x; x += l.width - 16 + gap; });
      this.markCurrent();
    }
    markCurrent() {
      this.letters.forEach((l, i) => {
        l.setColor(i < this.ci ? GOOD : i === this.ci ? INK : '#b8c2d1');
        l.setScale(i === this.ci ? 1.12 : 1);
      });
    }

    onKey(e) {
      if (e.key === 'Escape') { Z.back(this); return; }
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      const key = Z.typed(e);
      if (!this.started || !key) return;
      e.preventDefault();
      if (Z.same(this.words[this.wi].w[this.ci], key)) this.good(); else this.bad();
    }

    good() {
      Z.kb.clear();
      const l = this.letters[this.ci];
      l.setColor(GOOD);
      this.tweens.add({ targets: l, y: { from: 75, to: 95 }, duration: 160, ease: 'Back.easeOut' });
      Sfx.key(this.ci);
      // ⭐ Równo: przerwy między literami tylko w środku słowa – czas przed pierwszą literą to
      // czytanie słowa albo rozpoznawanie obrazka i się nie liczy
      if (this.ci > 0) this.gaps.push(this.elapsed - this.lastHit);
      this.lastHit = this.elapsed;
      this.ci++; this.typed++;
      this.hits.push(this.elapsed);
      if (this.ci < this.words[this.wi].w.length) { this.markCurrent(); return; }
      Sfx.word();
      const sign = this.signs[this.wi];
      this.sparks(24, sign.x, sign.y);
      this.tweens.add({ targets: sign, scale: 1.6, yoyo: true, duration: 180 });
      this.hare.bigHop = 1;
      this.wi++; this.ci = 0;
      if (this.wi >= this.words.length) this.finish(); else this.showWord();
    }

    bad() {
      this.mistakes++;
      Z.kb.miss(this.words[this.wi].w[this.ci]);   // na tablecie: właściwy klawisz mruga
      Sfx.bad();
      const l = this.letters[this.ci];
      l.setColor(BAD);
      this.tweens.add({ targets: l, x: { from: l.homeX - 10, to: l.homeX }, duration: 260, ease: 'Elastic.easeOut', onComplete: () => this.markCurrent() });
      // zając się potyka
      this.tweens.add({ targets: this.hare, angle: { from: -25, to: 0 }, duration: 400, ease: 'Bounce.easeOut' });
      const star = this.add.text(this.hare.x, this.hare.y - 110, '💫', { fontSize: 40 }).setOrigin(0.5).setPadding(6).setDepth(6);
      this.tweens.add({ targets: star, y: star.y - 40, alpha: 0, duration: 700, onComplete: () => star.destroy() });
      this.cameras.main.shake(120, 0.004);
    }

    finish() {
      this.done = true;
      this.track.push(1);
      const time = this.elapsed, d = this.data_, key = this.key;
      const record = !d.best || time < d.best.time;
      const firstRun = !d.best;
      const calibrating = !(d.recent[key] || []).length;   // pierwszy wyścig w tym trybie: Żółwik się uczy
      const beatTurtle = time < this.turtleTime;
      const beatGhost = !!this.ghostRun && time < this.ghostRun.time;
      const stars = [
        { label: 'Dokładnie', got: Z.accurate(this.typed, this.mistakes) },
        { label: 'Przed Żółwikiem', got: beatTurtle },
        { label: 'Równo', got: steady(this.gaps) },
      ];
      d.runs++;
      if (record) d.best = { time: +time.toFixed(2) };
      d.recent[key] = [...(d.recent[key] || []), { spl: +(time / this.total).toFixed(3), time: +time.toFixed(2), track: this.track }].slice(-RECENT);
      d.turtle[key] = this.turtleSpl;
      // jak pobiegnie Żółwik następnym razem (mniej sekund na literę = szybciej)
      const next = turtlePace(d, key);
      const faster = next < this.turtleSpl * 0.98, slower = next > this.turtleSpl * 1.02;
      Z.save(this.me);
      Sfx.win();
      for (let i = 0; i < 4; i++) this.time.delayedCall(400 + i * 150, () =>
        this.sparks(40, this.finishX + Phaser.Math.Between(-80, 160), GROUND - Phaser.Math.Between(150, 300)));
      this.time.delayedCall(1100, () => Z.results(this, {
        title: record && !firstRun ? '🏆 Nowy rekord!' : beatGhost ? '🚀 Szybciej niż ostatnio!' : 'Meta! 🏁',
        stars,
        lines: [
          `Czas: ${Z.secs(time)}`,
          // tylko o tym, co się stało, i o Żółwiku – bez rad dla dziecka
          calibrating ? 'Żółwik już wie, jak biegasz – dopasuje tempo 🐢'
            : beatTurtle ? (faster ? 'Żółwik w tyle! 🐢💨 Teraz trochę potrenuje.' : 'Żółwik został w tyle! 🐢💨')
            : (slower ? 'Tym razem Żółwik był pierwszy – teraz zwolni 🐢' : 'Tym razem Żółwik był pierwszy 🐢'),
        ],
      }));
    }

    // gdzie jest duch po t sekundach (ułamek trasy)
    ghostAt(t) {
      const tr = this.ghostRun.track, i = t / STEP, a = Math.floor(i);
      if (a >= tr.length - 1) return 1;
      return tr[a] + (tr[a + 1] - tr[a]) * (i - a);
    }

    update(_, dms) {
      const dt = dms / 1000;
      this.scroll();
      const len = this.finishX - X0;

      if (this.started && !this.done) {
        this.elapsed += dt;
        this.timer.setText('⏱ ' + Z.secs(this.elapsed));
        while (this.elapsed >= this.nextSample) { this.track.push(+(this.typed / this.total).toFixed(3)); this.nextSample += STEP; }
      }
      const t = this.elapsed, hare = this.hare;

      // zając goni swoje miejsce na trasie; podskakuje, gdy biegnie
      const gap = X0 + this.typed * PX - hare.x;
      hare.x += gap * (1 - Math.exp(-dt * 7));
      if (Math.abs(gap) > 3 || hare.bigHop) {
        hare.phase += dt * 16;
        if (hare.phase >= Math.PI) { hare.phase -= Math.PI; hare.bigHop = 0; this.dust.explode(5, hare.x - 20, GROUND - 4); }
        hare.y = GROUND - Math.sin(hare.phase) * (hare.bigHop ? 70 : 26);
      } else { hare.phase = 0; hare.y += (GROUND - hare.y) * 0.3; }
      // przy szybkim pisaniu (ponad 2 litery na sekundę) zając zostawia więcej kurzu
      while (this.hits.length && this.hits[0] < t - 3) this.hits.shift();
      if (this.started && !this.done && this.hits.length / 3 > 2 && Math.random() < 0.3) this.dust.explode(1, hare.x - 30, GROUND - 6);

      const tf = this.started ? Math.min(1, t / this.turtleTime) : 0;
      this.turtle.x = X0 + tf * len;
      this.turtle.y = this.turtle.baseY - (tf < 1 && this.started ? Math.abs(Math.sin(t * 5)) * 4 : 0);
      let gf = 0;
      if (this.ghost) {
        gf = this.started ? this.ghostAt(t) : 0;
        this.ghost.x = X0 + gf * len;
        this.ghost.y = this.ghost.baseY - (gf < 1 && this.started ? Math.abs(Math.sin(t * 14)) * 18 : 0);
      }
      [this.turtle, this.ghost, hare].forEach(r => {
        if (!r) return;
        r.tag.x = r.x;
        r.tag.y = r.tagBelow ? r.y + 32 : r.y - r.tall - 14 - (r === this.ghost ? 34 : 0);
      });

      const mini = (k, f) => { if (this.mini[k]) this.mini[k].x = W / 2 - 300 + f * 600; };
      mini('turtle', tf); mini('ghost', gf); mini('hare', Math.min(1, (hare.x - X0) / len));
    }
  }

  Z.addMode({ id: 'race', name: 'Wyścig', icon: '🏁', desc: 'Wyprzedź Żółwika!', scene: Race, levels: Z.wordLevels });
})();
