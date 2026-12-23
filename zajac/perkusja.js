/*
 * Tryb „Perkusja” (prototyp, tylko w podglądzie: ?podglad): F – werbel, J – talerz, spacja – bęben.
 *
 * Odwrotnie niż w Pianinie, tu nic nie czeka na dziecko: rytm płynie równo, a dziecko dopasowuje się do niego.
 * Dlatego rytm jest krótką pętlą – uderzenie, które uciekło, blednie bez komentarza i zaraz wraca.
 *
 * Trzy części, każda dokłada jeden instrument. Część = 1 takt „Posłuchaj” + PLAY taktów dla dziecka.
 * W „Posłuchaj” gra Żółwik i ma to być widać od razu: jego uderzenia są puste, bez liter (litera = naciśnij),
 * takt jest przyciemniony, bębny blade, a pasek pod torami mówi, czyja kolej i kiedy zmiana.
 * W czasie gry tempo nigdy nie rośnie – nowy instrument to już dość nowego. Gdy dużo uderzeń uciekło, następna
 * część jest wolniejsza. Przyspiesza dopiero kolejna gra: każdy rytm pamięta swoje tempo z ostatnich razy
 * (RECENT), a gdy wszystkie części poszły dobrze, zapisuje trochę szybsze.
 *
 * Czas: performance.now (ten sam zegar mają zdarzenia klawiatury), a dźwięki planowane są z wyprzedzeniem
 * na zegarze audio. Opóźnienie głośników (np. słuchawek Bluetooth), jeśli przeglądarka je zna, przesuwa
 * obraz i ocenę, tak żeby liczyło się to, co dziecko słyszy.
 *
 * Gwiazdki: Dokładnie (najwyżej 10% złych klawiszy), W rytmie (równo – względem tego, jak samo zwykle trafia),
 * Cały rytm (w ostatniej części, z trzema instrumentami, zagrane 3/4 uderzeń).
 *
 * Zapis trybu: { runs, best: { beats }, beats: { <id>: { plays, stars, tempos: [tempo na następny raz] } }, last }
 */
(() => {
  const Z = window.Zajac;
  const { W, GROUND, INK, GOOD, Sfx } = Z;

  // instrumenty; kolory palców jak u Żółwika (F – lewy wskazujący, J – prawy), kciuk ma własny
  const DRUMS = {
    h: { key: 'j', code: 'KeyJ', label: 'J', name: 'talerz', color: 0xffe066, row: 0 },
    s: { key: 'f', code: 'KeyF', label: 'F', name: 'werbel', color: 0xffbf69, row: 1 },
    k: { key: ' ', code: 'Space', label: '', name: 'bęben', color: 0xffa8b8, row: 2 },
  };
  const IDS = Object.keys(DRUMS);

  // Rytmy: takt na 4, osiem kroków (ósemek), x – uderzenie. order – w jakiej kolejności dochodzą instrumenty.
  // bass – półtony od A, krok po kroku; ROOTS przesuwa je w kolejnych taktach części, żeby było trochę muzyki.
  const BEATS = [
    { id: 'marsz', icon: '🥁', title: 'Bum, klask', about: 'po kolei', order: 'ksh',
      k: 'x...x...', s: '..x...x.', h: '...x...x', bass: [0, null, 7, null, 0, null, 7, null] },
    { id: 'tup', icon: '👣', title: 'Tup, tup, klask', about: 'dwa palce razem', order: 'ksh',
      k: 'xx..xx..', s: '..x...x.', h: '..x...x.', bass: [0, null, null, 0, 3, null, null, null] },
    { id: 'rock', icon: '🎸', title: 'Rockowy', about: 'dwie ręce razem', order: 'hks',
      k: 'x...xx..', s: '..x...x.', h: 'x.x.x.x.', bass: [0, null, 0, null, 3, null, 5, null] },
  ];
  const ROOTS = [0, 0, 5, 7, 0];
  const PLAY = 4, BAR = 4, STAGE = (PLAY + 1) * BAR;   // w ćwierćnutach

  // tempo w ćwierćnutach na minutę
  const T0 = 84, TMIN = 56, TMAX = 126, RECENT = 3;
  const FASTER = 1.05, SLOWER = 0.88, GOOD_SHARE = 0.85, HARD_SHARE = 0.6;
  // trafienie: do WIN ćwierćnuty od uderzenia; dalej, ale do NEAR – to jeszcze nie zły klawisz, tylko nie w porę
  const WIN = 0.24, NEAR = 0.75;
  const TIGHT = 0.09, TIGHT_SHARE = 0.7;   // W rytmie: 70% trafień najwyżej 90 ms od twojego zwykłego miejsca
  const FULL_SHARE = 0.75;
  const TURN = 0.4;                  // zmiana kolei tyle ćwierćnuty przed taktem – zanim trzeba uderzyć
  const AHEAD = 0.12;                // ile sekund naprzód planujemy dźwięki
  const GAP = 0.25;                  // dłuższa przerwa między klatkami (schowana karta) zatrzymuje rytm

  // tory poziomo: uderzenia płyną z prawej do kreski HIT, PXB px na ćwierćnutę
  const HIT = 340, PXB = 150, LEFT = 90, RIGHT = W - 40, ROW0 = 186, ROWH = 82;
  const EDGE = 275;                  // od tego miejsca w prawo (za nazwami torów) rysuje się to, co płynie
  const STRIP = 414;                 // pasek „czyja kolej” pod torami
  const rowY = id => ROW0 + DRUMS[id].row * ROWH;

  // Tempo na start: z ostatnich gier w ten rytm. Nowy rytm zaczyna od T0, a gdy dziecko w innych gra
  // wolniej – od tego wolniejszego (szybciej nie: nowy rytm bywa trudniejszy).
  function startTempo(d, id) {
    const usual = b => (b && b.tempos && b.tempos.length ? Z.median(b.tempos) : null);
    const others = Object.values(d.beats || {}).map(usual).filter(Boolean);
    const t = usual(d.beats && d.beats[id]) || Math.min(T0, ...(others.length ? [Z.median(others)] : []));
    return Phaser.Math.Clamp(Math.round(t), TMIN, TMAX);
  }

  // ---------- instrumenty z oscylatorów i szumu ----------
  let noiseBuf = null;
  const at = (ctx, when) => Math.max(ctx.currentTime, when == null ? 0 : when);
  function osc(ctx, t, type, f0, f1, vol, decay) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(0.09, decay));
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + decay + 0.02);
  }
  function noise(ctx, t, freq, vol, decay) {
    if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    n.connect(f).connect(g).connect(ctx.destination); n.start(t); n.stop(t + decay + 0.02);
  }
  // when – chwila na zegarze audio (bez niej: teraz)
  const SOUND = {
    k(v = 1, when) { const c = Sfx.ctx(); if (!c) return; const t = at(c, when); osc(c, t, 'sine', 170, 52, 0.4 * v, 0.28); osc(c, t, 'triangle', 320, 90, 0.12 * v, 0.07); },
    s(v = 1, when) { const c = Sfx.ctx(); if (!c) return; const t = at(c, when); noise(c, t, 1400, 0.2 * v, 0.16); osc(c, t, 'triangle', 230, 170, 0.16 * v, 0.1); },
    h(v = 1, when) { const c = Sfx.ctx(); if (!c) return; noise(c, at(c, when), 7000, 0.16 * v, 0.07); },
    tick(v = 1, when) { const c = Sfx.ctx(); if (!c) return; osc(c, at(c, when), 'sine', 1300, 1300, 0.035 * v, 0.04); },
    bass(semi, when) { const c = Sfx.ctx(); if (!c) return; osc(c, at(c, when), 'triangle', 110 * 2 ** (semi / 12), 110 * 2 ** (semi / 12), 0.09, 0.35); },
  };

  // Klawisze-bębny: kolorowe, dotykowe jak w Pianinie. places: { id: [x, y, w, h] }
  function pads(scene, places, size) {
    scene.input.addPointer(2);   // kilka palców naraz
    const all = {};
    IDS.forEach(id => {
      const d = DRUMS[id], [x, y, w, h] = places[id];
      const c = scene.add.container(x, y).setDepth(6);
      const bg = scene.add.graphics(), glow = scene.add.graphics();
      bg.fillStyle(0x000000, 0.12); bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 14);
      bg.fillStyle(d.color, 1); bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      bg.fillStyle(0xffffff, 0.35); bg.fillRoundedRect(-w / 2 + 6, -h / 2 + 4, w - 12, h * 0.27, 8);
      glow.fillStyle(0xffffff, 1); glow.fillRoundedRect(-w / 2, -h / 2, w, h, 14); glow.setAlpha(0);
      const text = d.label ? `${d.label}  ${d.name}` : `spacja  ${d.name}`;
      // „welon”: bęben blady, gdy gra Żółwik (nie przezroczysty – byłoby widać drzewa)
      const veil = scene.add.graphics();
      veil.fillStyle(0xffffff, 0.6); veil.fillRoundedRect(-w / 2, -h / 2, w, h, 14); veil.setVisible(false);
      c.add([bg, Z.text(scene, 0, 0, text, size, { fontStyle: '800' }), veil, glow]);
      c.rest = on => veil.setVisible(on);
      c.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerdown', () => Z.press(d.key, d.code));
      c.light = () => {
        scene.tweens.killTweensOf([c, glow]);
        c.setScale(1); glow.setAlpha(0.7);
        const pale = veil.visible;
        if (pale) { glow.setAlpha(0); veil.setAlpha(0); scene.tweens.killTweensOf(veil); scene.tweens.add({ targets: veil, alpha: 1, delay: 120, duration: 200 }); }
        scene.tweens.add({ targets: c, scale: { from: 1.08, to: 1 }, duration: 200, ease: 'Back.easeOut' });
        if (!pale) scene.tweens.add({ targets: glow, alpha: 0, duration: 260 });
      };
      all[id] = c;
    });
    return all;
  }
  const drumFor = e => {
    const key = Z.typed(e);
    return key ? IDS.find(id => DRUMS[id].key === key.toLowerCase()) : undefined;
  };

  // Zapowiedź na karcie: dwa takty całego rytmu.
  function preview(scene, beat) {
    stopPreview(scene);
    const step = 60 / 90 / 2 * 1000;
    scene.previewCalls = [];
    for (let i = 0; i < 16; i++) IDS.filter(id => beat[id][i % 8] === 'x').forEach(id =>
      scene.previewCalls.push(scene.time.delayedCall(700 + i * step, () => { SOUND[id](0.7); scene.pads[id].light(); })));
  }
  function stopPreview(scene) { (scene.previewCalls || []).forEach(c => c.remove()); scene.previewCalls = []; }

  // wszystkie uderzenia: { id, b – ćwierćnuta od początku, stage, demo }
  function build(beat) {
    const notes = [];
    for (let stage = 0; stage < 3; stage++) {
      const on = beat.order.slice(0, stage + 1);
      for (let bar = 0; bar <= PLAY; bar++) for (let i = 0; i < 8; i++) for (const id of on) {
        if (beat[id][i] === 'x') notes.push({ id, b: stage * STAGE + bar * BAR + i / 2, stage, demo: bar === 0 });
      }
    }
    return notes;
  }

  class Perkusja extends Phaser.Scene {
    constructor() { super('perkusja'); }
    create(opts) {
      this.opts = opts;
      this.me = Z.player().me;
      const d = this.data_ = Z.modeData(this.me, 'perkusja');
      d.beats = d.beats || {};
      delete d.recent;   // z pierwszej wersji prototypu
      const beat = this.beat = BEATS.find(b => b.id === opts.beat) || BEATS[0];
      Object.assign(this, { running: false, done: false, canRestart: false, wrong: 0, offs: [], segs: [], nextStep: 0, shownStage: -1, wasDemo: null });
      this.tempo = startTempo(d, beat.id);
      this.notes = build(beat);
      this.end = 3 * STAGE;
      Z.camera(this);
      this.scroll = Z.scenery(this);
      this.board();
      this.pads = pads(this, { s: [W / 2 - 165, 474, 310, 76], h: [W / 2 + 165, 474, 310, 76], k: [W / 2, 566, 640, 76] }, 30);
      this.hare = Z.emoji(this, 190, GROUND, '🐇', 90).setDepth(5);
      Z.text(this, 190, GROUND + 28, Z.who().label, 18, { backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(5);
      this.turtle = Z.emoji(this, W - 190, GROUND, '🐢', 90).setScale(-Z.FACE, 1).setDepth(5);
      Z.text(this, W - 190, GROUND + 28, 'Żółwik', 18, { backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(5);
      this.sparks = Z.confetti(this);
      const fix = o => o.setScrollFactor(0).setDepth(40);
      fix(Z.text(this, W / 2, 34, `${beat.icon} ${beat.title}`, 40, { fontStyle: '800' }));
      this.say = fix(Z.text(this, W / 2, 98, '', 32, { fontStyle: '800' }));
      this.count = fix(this.add.text(W - 30, 30, '', { fontFamily: Z.FONT, fontSize: 30, fontStyle: '800', color: INK }).setOrigin(1, 0).setPadding(6));
      Z.exitButton(this);
      Z.listenKeys(this, e => this.onKey(e));
      this.draw(-2);
      this.announce(0, true);
      Z.ready(this, () => this.begin());
    }

    // plansza: trzy tory z nazwami, kreska, uderzenia
    board() {
      const g = this.add.graphics().setDepth(1);
      IDS.forEach(id => {
        const y = rowY(id) - ROWH / 2 + 4;
        g.fillStyle(0xffffff, 0.6); g.fillRoundedRect(LEFT, y, RIGHT - LEFT, ROWH - 8, 18);
        g.fillStyle(DRUMS[id].color, 0.25); g.fillRoundedRect(LEFT, y, RIGHT - LEFT, ROWH - 8, 18);
        Z.text(this, LEFT + 92, rowY(id), DRUMS[id].label ? `${DRUMS[id].label} – ${DRUMS[id].name}` : `spacja – ${DRUMS[id].name}`, 24).setDepth(4);
      });
      g.lineStyle(6, 0x33415c, 0.8); g.lineBetween(HIT, ROW0 - ROWH / 2, HIT, ROW0 + 2.5 * ROWH);
      this.rings = {};
      IDS.forEach(id => { this.rings[id] = this.add.circle(HIT, rowY(id), 34, 0xffffff, 0.5).setStrokeStyle(4, DRUMS[id].color).setDepth(2); });
      // kreski na każdą ćwierćnutę (pierwsza w takcie grubsza): widać, że rytm jest równy
      this.lines = Array.from({ length: 9 }, () => this.add.rectangle(0, ROW0 + ROWH, 3, 3 * ROWH - 8, 0x33415c).setDepth(1.5));
      // czyja kolej: przyciemniony takt Żółwika i pasek pod torami, płyną razem z uderzeniami
      this.zone = this.add.graphics().setDepth(1.2);
      this.turns = Array.from({ length: 6 }, (_, i) => {
        const demo = i % 2 === 0, stage = i >> 1;
        const from = stage * STAGE + (demo ? 0 : BAR) - TURN;
        return { demo, from, to: demo ? from + BAR : from + PLAY * BAR,
          label: Z.text(this, 0, STRIP, demo ? '🐢 Posłuchaj' : '🥁 Teraz ty!', 22, { fontStyle: '800', color: '#ffffff' }).setPadding(4, 2).setDepth(4).setVisible(false) };
      });
      this.notes.forEach(n => {
        const c = this.add.container(0, rowY(n.id)).setDepth(3).setVisible(false);
        n.obj = c;
        if (n.demo) { c.add(this.add.circle(0, 0, 20, 0xffffff, 0.75).setStrokeStyle(6, DRUMS[n.id].color)); return; }
        c.add(this.add.circle(0, 0, 28, DRUMS[n.id].color).setStrokeStyle(4, 0xffffff));
        if (DRUMS[n.id].label) c.add(Z.text(this, 0, -1, DRUMS[n.id].label, 30, { fontStyle: '800' }));
        else {   // spacja: znaczek ⎵ narysowany, bo nie ma go w czcionce
          const m = this.add.graphics(); m.lineStyle(4, 0x33415c, 1);
          m.beginPath(); m.moveTo(-12, -4); m.lineTo(-12, 6); m.lineTo(12, 6); m.lineTo(12, -4); m.strokePath();
          c.add(m);
        }
      });
    }

    // ---------- czas ----------
    begin() {
      const ctx = Sfx.ctx();
      const lag = ctx ? (ctx.outputLatency || 0) + (ctx.baseLatency || 0) : 0;
      this.lag = Phaser.Math.Clamp(Number.isFinite(lag) ? lag : 0, 0, 0.35);
      this.sync = null;
      this.last = performance.now() / 1000;
      // „Start!” i jeszcze dwie ćwierćnuty, zanim pierwsze uderzenie dojedzie do kreski
      const spb = 60 / this.tempo;
      this.segs = [{ b: 0, t: this.last + 2 * spb, spb }];
      this.running = true;
    }
    // chwila (performance, s) dla ćwierćnuty b i odwrotnie; każda część ma własne tempo
    timeOf(b) { const s = this.segs.findLast(x => x.b <= b) || this.segs[0]; return s.t + (b - s.b) * s.spb; }
    beatOf(t) { const s = this.segs.findLast(x => x.t <= t) || this.segs[0]; return s.b + (t - s.t) / s.spb; }
    // chwila performance → zegar audio; currentTime rośnie skokami, więc bierzemy największą zmierzoną różnicę
    audioTime(ctx, t) {
      const diff = ctx.currentTime - performance.now() / 1000;
      if (this.sync == null || diff > this.sync || this.sync - diff > 0.1) this.sync = diff;
      return t + this.sync;
    }

    // dźwięki gry z wyprzedzeniem: cichy takt i bas zawsze, bębny tylko w „Posłuchaj”
    schedule(now) {
      const ctx = Sfx.ctx();
      while (this.nextStep / 2 < this.end) {
        const b = this.nextStep / 2, t = this.timeOf(b);
        if (t > now + AHEAD) break;
        const i = this.nextStep++ % 8;
        if (!ctx) continue;
        const when = this.audioTime(ctx, t), bar = Math.floor((b % STAGE) / BAR);
        if (i % 2 === 0) SOUND.tick(i === 0 ? 1.6 : 1, when);
        const semi = this.beat.bass[i];
        if (semi != null) SOUND.bass(semi + ROOTS[bar], when);
        this.notes.forEach(n => { if (n.demo && n.b === b) SOUND[n.id](0.8, when); });
      }
    }

    // ---------- gra ----------
    onKey(e) {
      if (e.key === 'Escape') { Z.back(this); return; }
      const id = drumFor(e);
      if (id) e.preventDefault();
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      if (!id || !this.running) return;
      this.strike(id, e.timeStamp / 1000);
    }

    strike(id, t) {
      SOUND[id]();
      this.pads[id].light();
      this.hop(this.hare);
      const b = this.beatOf(t - this.lag);
      const dist = n => Math.abs(n.b - b);
      const near = this.notes.filter(n => n.id === id && !n.hit && dist(n) <= NEAR).sort((x, y) => dist(x) - dist(y))[0];
      const own = near && !near.demo ? near : null;
      if (own && dist(own) <= WIN) {
        own.hit = true;
        const off = t - this.lag - this.timeOf(own.b);
        this.offs.push(off);
        const spot = own.obj;
        this.tweens.add({ targets: spot, scale: 1.5, alpha: 0, duration: 240, onComplete: () => spot.setVisible(false) });
        this.sparks(Math.abs(off) < 0.06 ? 16 : 6, HIT, rowY(id));
        this.tweens.add({ targets: this.rings[id], scale: { from: 1.3, to: 1 }, duration: 200 });
        return;
      }
      // w „Posłuchaj” można bębnić do woli; raz nie w porę – nic się nie dzieje, uderzenie dalej można zagrać.
      // Więcej prób na jedno uderzenie to już bębnienie na oślep, liczone jak zły klawisz.
      // Podpowiedź, że teraz się słucha, podskakuje.
      if (b < 0 || b % STAGE < BAR || (near && near.demo)) { if (this.wasDemo) this.pulse(); return; }
      if (own && !own.tried) own.tried = true; else this.wrong++;
    }

    pulse() {
      this.tweens.killTweensOf(this.say);
      this.tweens.add({ targets: this.say, scale: { from: 1.25, to: 1 }, duration: 250, ease: 'Back.easeOut' });
    }

    hop(h) {
      this.tweens.killTweensOf(h); h.y = GROUND;
      this.tweens.add({ targets: h, y: GROUND - 30, duration: 80, yoyo: true, ease: 'Sine.easeOut' });
    }

    // napis nad planszą: co teraz – posłuchaj nowego instrumentu albo graj
    announce(stage, demo) {
      const fresh = DRUMS[this.beat.order[stage]].name;
      this.say.setText(demo ? `🐢 Posłuchaj, jak gra Żółwik: ${stage ? '+ ' : ''}${fresh}` : '🥁 Teraz ty!').setColor(demo ? INK : GOOD);
      IDS.forEach(id => { this.pads[id].rest(demo); this.rings[id].setAlpha(demo ? 0.35 : 1); });
      this.count.setText(`🎵 ${stage + 1} / 3`);
      this.pulse();
    }

    share(stage) {
      const mine = this.notes.filter(n => n.stage === stage && !n.demo);
      return mine.filter(n => n.hit).length / mine.length;
    }

    // tuż przed nową częścią: to samo tempo albo wolniejsze, gdy w poprzedniej dużo uciekło
    nextTempo(b) {
      const stage = this.segs.length;
      if (stage > 2 || b < stage * STAGE - 0.2) return;
      if (this.share(stage - 1) < HARD_SHARE) this.tempo = Math.max(TMIN, this.tempo * SLOWER);
      this.segs.push({ b: stage * STAGE, t: this.timeOf(stage * STAGE), spb: 60 / this.tempo });
    }

    draw(b) {
      const x = nb => HIT + (nb - b) * PXB;
      const fade = px => Phaser.Math.Clamp(Math.min((px - LEFT - 170) / 60, (RIGHT - 20 - px) / 60), 0, 1);
      const z = this.zone.clear();
      this.turns.forEach(t => {
        const x0 = Math.max(EDGE, x(t.from)), x1 = Math.min(RIGHT, x(t.to));
        t.label.setVisible(x1 - x0 > t.label.width + 10).setX((x0 + x1) / 2);
        if (x1 - x0 < 4) return;
        if (t.demo) { z.fillStyle(0x33415c, 0.22); z.fillRect(x0, ROW0 - ROWH / 2 + 4, x1 - x0, 3 * ROWH - 8); }
        z.fillStyle(t.demo ? 0x7a8699 : 0x2a8f5a, 1); z.fillRoundedRect(x0 + 2, STRIP - 16, x1 - x0 - 4, 32, Math.min(10, (x1 - x0 - 4) / 2));
      });
      const first = Math.ceil(b - 1);
      this.lines.forEach((l, i) => {
        const nb = first + i, px = x(nb);
        l.setPosition(px, l.y).setAlpha((nb % BAR === 0 ? 0.35 : 0.13) * fade(px)).setVisible(nb >= 0 && nb < this.end);
      });
      this.notes.forEach(n => {
        if (n.hit) return;
        const px = x(n.b), gone = !n.demo && n.b < b - WIN;
        n.obj.x = px;
        n.obj.setAlpha(fade(px) * (gone ? 0.3 : 1)).setVisible(px < RIGHT);
        // „Posłuchaj”: Żółwik pokazuje, który to klawisz
        if (n.demo && !n.shown && this.running && n.b <= b) { n.shown = true; this.pads[n.id].light(); this.hop(this.turtle); }
      });
    }

    finish() {
      this.done = true; this.running = false;
      const d = this.data_, beat = this.beat;
      const mine = this.notes.filter(n => !n.demo), hits = this.offs.length;
      const mid = hits ? Z.median(this.offs) : 0;
      const tight = this.offs.filter(o => Math.abs(o - mid) <= TIGHT).length;
      const stars = [
        { label: 'Dokładnie', got: hits > 0 && Z.accurate(hits, this.wrong) },
        { label: 'W rytmie', got: hits >= mine.length / 2 && tight >= TIGHT_SHARE * hits },
        { label: 'Cały rytm', got: this.share(2) >= FULL_SHARE },
      ];
      const got = stars.filter(s => s.got).length, before = d.beats[beat.id];
      d.runs++;
      // bez ani jednego trafienia rytm nie liczy się jako zagrany, a jego tempo się nie zapisuje
      if (hits) {
        // tempo na następny raz: trochę szybciej, gdy każda część poszła dobrze; trochę wolniej, gdy ostatnia była za trudna
        const shares = [0, 1, 2].map(i => this.share(i));
        const next = this.tempo * (Math.min(...shares) >= GOOD_SHARE ? FASTER : shares[2] < HARD_SHARE ? SLOWER : 1);
        const tempos = [...((before && before.tempos) || []), Math.round(Phaser.Math.Clamp(next, TMIN, TMAX))].slice(-RECENT);
        d.beats[beat.id] = { plays: (before ? before.plays : 0) + 1, stars: Math.max(before ? before.stars : 0, got), tempos };
        d.best = { beats: Object.keys(d.beats).length };
      }
      Z.save(this.me);
      Sfx.win();
      Z.results(this, { title: hits && !before ? 'Nowy rytm! 🥁' : 'Koniec! 🥁', stars, lines: [`${beat.icon} ${beat.title}`, `Trafione uderzenia: ${hits} z ${mine.length}`] });
    }

    update() {
      this.scroll();
      if (!this.running) return;
      const now = performance.now() / 1000, gap = now - this.last;
      this.last = now;
      // karta była schowana albo komputer się zaciął: rytm czekał, a nie uciekł
      if (gap > GAP) { this.segs.forEach(s => { s.t += gap; }); this.sync = null; }
      this.nextTempo(this.beatOf(now + AHEAD));
      this.schedule(now);
      const b = this.beatOf(now - this.lag);
      const turn = this.turns.findLast(t => t.from <= b) || this.turns[0];
      const stage = this.turns.indexOf(turn) >> 1, demo = turn.demo;
      if (stage !== this.shownStage || demo !== this.wasDemo) { this.shownStage = stage; this.wasDemo = demo; this.announce(stage, demo); }
      this.draw(b);
      if (b >= this.end + 0.5) this.finish();
    }
  }

  Z.perkusjaTempo = startTempo;   // do sprawdzania
  Z.addMode({ id: 'perkusja', name: 'Perkusja', icon: '🥁', desc: 'Graj równo z rytmem!', scene: Perkusja, preview: true,
    record: b => `${b.beats} z ${BEATS.length} rytmów`,
    levels: {
      title: 'Wybierz rytm',
      cards: me => {
        const d = Z.modeData(me, 'perkusja');
        return BEATS.map(b => {
          const got = d.beats && d.beats[b.id];
          return { id: b.id, icon: b.icon, title: b.title, lines: [!got ? '🆕 jeszcze nie grany' : got.stars ? '⭐'.repeat(got.stars) : '🎵 zagrany', b.about] };
        });
      },
      current: me => Z.modeData(me, 'perkusja').last,
      start: (me, id) => { Z.modeData(me, 'perkusja').last = id; return { beat: id }; },
      setup: scene => { scene.pads = pads(scene, { s: [W / 2 - 250, 616, 170, 50], k: [W / 2, 616, 300, 50], h: [W / 2 + 250, 616, 170, 50] }, 22); },
      focus: (scene, card) => preview(scene, BEATS.find(b => b.id === card.id)),
      // F i J grają na próbę; spacja – jak w innych grach – zaczyna, ale dotknięty bęben też gra
      key: (scene, e) => {
        const id = drumFor(e);
        if (!id || (id === 'k' && e.isTrusted)) return false;
        stopPreview(scene);
        SOUND[id](); scene.pads[id].light();
        return true;
      },
    } });
})();
