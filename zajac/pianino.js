/*
 * Tryb „Pianino”: środkowy rząd klawiatury gra jak pianino – A S D F G H J K L to do re mi fa sol la si do re,
 * od lewej nisko, w prawo coraz wyżej. Nuty zjeżdżają torami palców (kolory jak u Żółwika) i czekają
 * na kresce, aż je zagrasz – żadna nie przepada, piosenka po prostu poczeka.
 *
 * Tempo idzie za dzieckiem: po każdej nucie zbliża się do tego, jak naprawdę grasz (FOLLOW), z lekkim
 * ciągnięciem do przodu (PULL). Grasz równo i bez czekania – piosenka sama przyspiesza; nuty czekają –
 * zwalnia. Piosenka zaczyna się od START_SHARE tempa, na którym zwykle kończysz (mediana ostatnich RECENT).
 *
 * Na koniec koncert: piosenka zagrana jeszcze raz, tak jak ją grałeś (wygładzona), z akompaniamentem.
 *
 * Gwiazdki: Dokładnie (najwyżej 10% złych klawiszy), W rytmie (równo, względem twojego własnego tempa),
 * Bez czekania (najwyżej jedna nuta czekała na kresce).
 *
 * Zapis trybu: { runs, best: { songs }, songs: { <id>: { plays, stars } }, recent: [tempo na końcu] }
 */
(() => {
  const Z = window.Zajac;
  const { W, GROUND, INK, MUTED, GOOD, Sfx } = Z;

  // klawisze pianina, nazwy nut i częstotliwości (C4–D5)
  const KEYS = 'asdfghjkl';
  const NAMES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si', 'do', 're'];
  const FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
  // kolory palców jak u Żółwika (style.css): a – mały lewy … g, h – wskazujące, l – serdeczny prawy
  const COLORS = [0xc3a6ff, 0x7fd1ff, 0x8be09b, 0xffbf69, 0xffbf69, 0xffe066, 0xffe066, 0x8be09b, 0x7fd1ff];

  // Piosenki ludowe i klasyka – bez praw autorskich. Linijka: [klawisze, długości w taktach (ćwierćnutach),
  // sylaby]. Sylaba z „-” na końcu łączy się z następną. Bez sylab – pod nutami ich nazwy (do re mi).
  const SONGS = [
    { id: 'kotek', title: 'Wlazł kotek na płotek', icon: '🐱', lines: [
      ['g d d f s s a d g', '1 .5 .5 1 .5 .5 .5 .5 2', 'Wlazł ko- tek na pło- tek i mru- ga,'],
      ['g d d f s s a d a', '1 .5 .5 1 .5 .5 .5 .5 2', 'ład- na to pio- sen- ka nie- dłu- ga.'],
    ] },
    { id: 'janie', title: 'Panie Janie', icon: '🔔', lines: [
      ['a s d a a s d a', '1 1 1 1 1 1 1 1', 'Pa- nie Ja- nie, pa- nie Ja- nie,'],
      ['d f g d f g', '1 1 2 1 1 2', 'ra- no wstań, ra- no wstań,'],
      ['g h g f d a g h g f d a', '.5 .5 .5 .5 1 1 .5 .5 .5 .5 1 1', 'wszyst- kie dzwo- ny bi- ją, wszyst- kie dzwo- ny bi- ją,'],
      ['a g a a g a', '1 1 2 1 1 2', 'bim bam bom, bim bam bom!'],
    ] },
    { id: 'oda', title: 'Oda do radości', icon: '🎻', lines: [
      ['d d f g g f d s', '1 1 1 1 1 1 1 1'],
      ['a a s d d s s', '1 1 1 1 1.5 .5 2'],
      ['d d f g g f d s', '1 1 1 1 1 1 1 1'],
      ['a a s d s a a', '1 1 1 1 1.5 .5 2'],
    ] },
  ];

  // tempo w ćwierćnutach na minutę
  const T0 = 50, TMIN = 30, TMAX = 160, START_SHARE = 0.9, RECENT = 5;
  const FOLLOW = 0.2, PULL = 1.02;   // tempo zbliża się o 20% do twojego, celując 2% wyżej
  const WAIT = 0.5;                  // nuta „czekała”, gdy stała na kresce dłużej niż pół taktu
  const EVEN = 0.35, EVEN_SHARE = 0.75;   // W rytmie: 3/4 odstępów najwyżej ±35% od twojego zwykłego
  // tory: nuta zjeżdża PXB px na takt, od TOP do kreski HIT; pod kreską klawisze
  const LANE = 104, TOP = 150, HIT = 432, CAP_Y = 494, PXB = 120;
  const VIS = (HIT - TOP) / PXB;     // ile taktów naprzód widać
  const lx = i => W / 2 + (i - 4) * LANE;

  // tempo jak w Skokach – ikonka względem twojego zwykłego tempa
  const LEVELS = [{ from: 0, icon: '🐢' }, { from: 0.7, icon: '🐇' }, { from: 0.85, icon: '🐆' }, { from: 1, icon: '🚀' }];
  const levelOf = (t, usual) => LEVELS.reduce((n, l, i) => (t >= l.from * usual - 0.5 ? i : n), 0);
  const usualTempo = d => (d.recent && d.recent.length ? Z.median(d.recent) : T0 / START_SHARE);
  const startTempo = d => Phaser.Math.Clamp(Math.round(usualTempo(d) * START_SHARE), TMIN, TMAX);

  // akordy do akompaniamentu (stopnie 0–6: do…si): C, G, F
  const CHORDS = [[0, 2, 4], [4, 6, 1], [3, 5, 0]];

  // ---------- instrument: marimba z samych oscylatorów ----------
  function voice(f, { v = 0.16, len = 1, when = 0 } = {}) {
    const ctx = Sfx.ctx();
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const part = (mul, type, vol, decay) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f * mul, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + decay + 0.05);
    };
    const ring = Phaser.Math.Clamp(len, 0.5, 1.8);
    part(1, 'sine', v, ring);
    part(4, 'sine', v * 0.16, 0.1);          // stuk pałeczki
    part(2, 'triangle', v * 0.07, ring * 0.5);
  }
  const thud = () => voice(110, { v: 0.07, len: 0.5 });   // zły klawisz: cichutkie „puk”, bez buczenia

  // nuty piosenki: { k – tor, b – od którego taktu, dur, syl, line }
  function build(song) {
    const notes = [];
    let b = 0;
    song.lines.forEach(([keys, durs, words], line) => {
      const ks = keys.split(' '), ds = durs.split(' ').map(Number);
      const ws = words ? words.split(' ') : ks.map(k => NAMES[KEYS.indexOf(k)]);
      if (ks.length !== ds.length || ks.length !== ws.length) console.warn('Pianino: linijka nie pasuje', song.id, line);
      ks.forEach((k, i) => { notes.push({ k: KEYS.indexOf(k), b, dur: ds[i], syl: ws[i], line }); b += ds[i]; });
    });
    return notes;
  }

  class Pianino extends Phaser.Scene {
    constructor() { super('pianino'); }
    create(opts) {
      this.opts = opts;
      this.me = Z.player().me;
      const d = this.data_ = Z.modeData(this.me, 'pianino');
      d.songs = d.songs || {};
      d.recent = d.recent || [];
      Object.assign(this, { started: false, done: false, canRestart: false, concertOn: false, picking: false });
      Z.camera(this);
      this.scroll = Z.scenery(this);
      this.who = Z.who();
      this.buildKeys();
      Z.exitButton(this);
      Z.listenKeys(this, e => this.onKey(e));
      const song = SONGS.find(s => s.id === opts.song);
      if (song) this.play(song); else this.pickSong();
    }

    // klawisze pianina pod torami i zając, który po nich skacze
    buildKeys() {
      this.caps = [...KEYS].map((k, i) => {
        const c = this.add.container(lx(i), CAP_Y).setDepth(4);
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.12); bg.fillRoundedRect(-44, -30 + 5, 88, 66, 14);
        bg.fillStyle(COLORS[i], 1); bg.fillRoundedRect(-44, -30, 88, 66, 14);
        bg.fillStyle(0xffffff, 0.35); bg.fillRoundedRect(-38, -26, 76, 18, 8);
        const glow = this.add.graphics();
        glow.fillStyle(0xffffff, 1); glow.fillRoundedRect(-44, -30, 88, 66, 14);
        glow.setAlpha(0);
        c.add([bg, Z.text(this, 0, -6, k.toUpperCase(), 32, { fontStyle: '800' }), Z.text(this, 0, 22, NAMES[i], 18, { fontStyle: '400' }), glow]);
        c.glow = glow;
        return c;
      });
      this.hare = Z.emoji(this, lx(4), GROUND, '🐇', 72).setDepth(5);
      this.hare.tag = Z.text(this, lx(4), GROUND + 28, this.who.label, 18, { backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(5);
      this.sparks = Z.confetti(this);
    }

    // dźwięk, błysk klawisza i skok zająca
    ring(k, len = 1, v) {
      voice(FREQ[k], { len, v });
      const c = this.caps[k];
      this.tweens.killTweensOf([c, c.glow]);
      c.setScale(1); c.glow.setAlpha(0.7);
      this.tweens.add({ targets: c, scale: { from: 1.12, to: 1 }, duration: 220, ease: 'Back.easeOut' });
      this.tweens.add({ targets: c.glow, alpha: 0, duration: 300 });
      const hare = this.hare, to = lx(k);
      if (Math.abs(to - hare.x) > 1) hare.setScale(to < hare.x ? -Z.FACE : Z.FACE, 1);
      this.tweens.killTweensOf(hare);
      hare.y = GROUND;
      this.tweens.add({ targets: hare, x: to, duration: 150, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: hare, y: GROUND - 34, duration: 80, yoyo: true, ease: 'Sine.easeOut' });
    }

    // ---------- wybór piosenki (tu klawisze już grają – można się pobawić) ----------
    pickSong() {
      this.picking = true;
      Z.text(this, W / 2, 64, '🎹 Pianino', 64, { fontStyle: '800' });
      Z.text(this, W / 2, 120, 'Klawisze A S D F G H J K L grają jak pianino – spróbuj! Potem wybierz piosenkę:', 24, { color: MUTED, fontStyle: '400' });
      SONGS.forEach((s, i) => {
        const got = this.data_.songs[s.id];
        const stars = !got ? 'jeszcze nie grana' : got.stars ? '⭐'.repeat(got.stars) : '🎵 zagrana';
        const b = Z.button(this, W / 2 + (i - 1) * 330, 290, 300, 160, `${i + 1}. ${s.icon}\n${s.title}\n${stars}`, () => this.choose(s), { size: 24 });
        b.label.setLineSpacing(4);
      });
      Z.text(this, W / 2, 396, `Naciśnij numer piosenki (1–${SONGS.length})`, 20, { fontStyle: '400', backgroundColor: '#ffffffcc' });
    }
    choose(song) { this.scene.restart(Object.assign({}, this.opts, { song: song.id })); }

    // ---------- piosenka ----------
    play(song) {
      this.song = song;
      this.notes = build(song);
      this.usual = usualTempo(this.data_);
      this.tempo = startTempo(this.data_);
      Object.assign(this, { p: -VIS, shown: -VIS, typed: 0, mistakes: 0, waits: 0, beats: [], waitFrom: null, elapsed: 0 });

      // tory w kolorach palców i kółka na kresce
      const g = this.add.graphics().setDepth(1);
      KEYS.split('').forEach((_, i) => {
        g.fillStyle(0xffffff, 0.45); g.fillRoundedRect(lx(i) - LANE / 2 + 4, TOP - 40, LANE - 8, HIT - TOP + 76, 18);
        g.fillStyle(COLORS[i], 0.2); g.fillRoundedRect(lx(i) - LANE / 2 + 4, TOP - 40, LANE - 8, HIT - TOP + 76, 18);
      });
      this.rings = [...KEYS].map((_, i) => this.add.circle(lx(i), HIT, 34).setStrokeStyle(4, COLORS[i]).setDepth(2));

      // nuty: kółko z literą, długa nuta ma ogonek w górę (tyle, ile trwa)
      this.notes.forEach(n => {
        const c = this.add.container(lx(n.k), -100).setDepth(3);
        const tail = this.add.graphics();
        const len = n.dur * PXB - 40;
        if (len > 8) { tail.fillStyle(COLORS[n.k], 0.55); tail.fillRoundedRect(-10, -len - 10, 20, len + 10, 10); }
        const dot = this.add.circle(0, 0, 30, COLORS[n.k]).setStrokeStyle(4, 0xffffff);
        c.add([tail, dot, Z.text(this, 0, -2, KEYS[n.k].toUpperCase(), 34, { fontStyle: '800' })]);
        n.obj = c;
      });

      // na górze: tytuł, słowa piosenki (karaoke), ile nut, tempo
      const fix = o => o.setScrollFactor(0).setDepth(40);
      fix(Z.text(this, W / 2, 34, `${song.icon} ${song.title}`, 40, { fontStyle: '800' }));
      this.count = fix(this.add.text(W - 30, 30, '', { fontFamily: Z.FONT, fontSize: 30, fontStyle: '800', color: INK }).setOrigin(1, 0).setPadding(6));
      this.level = levelOf(this.tempo, this.usual);
      this.badges = LEVELS.map((l, i) => {
        const b = fix(Z.icon(this, 60, 50, l.icon, 50)).setVisible(i === this.level);
        b.face = l.icon === '🚀' ? 1 : Z.FACE;
        return b.setScale(b.face, 1);
      });
      this.lyric = null;
      this.showLyric(0);
      this.showCount();
      this.markNext();
      Z.ready(this, () => { this.started = true; });
    }

    showCount() { this.count.setText(`🎵 ${this.typed} / ${this.notes.length}`); }

    // słowa bieżącej linijki: zagrane – zielone, teraz – na żółtym, dalej – szare
    showLyric(i) {
      const n = this.notes[Math.min(i, this.notes.length - 1)];
      if (!this.lyric || this.lyric.line !== n.line) {
        if (this.lyric) this.lyric.parts.forEach(p => p.destroy());
        const line = this.notes.filter(m => m.line === n.line);
        const parts = line.map(m => this.add.text(0, 92, m.syl.replace(/-$/, ''), { fontFamily: Z.FONT, fontSize: 30, fontStyle: '700', color: MUTED })
          .setOrigin(0, 0.5).setPadding(4, 4).setScrollFactor(0).setDepth(40));
        // sylaby jednego słowa stykają się (bez marginesów napisu), słowa dzielą odstępy
        const gap = m => (/-$/.test(m.syl) ? -8 : 6);
        const total = parts.reduce((s, p, j) => s + p.width + (j < parts.length - 1 ? gap(line[j]) : 0), 0);
        let x = W / 2 - total / 2;
        parts.forEach((p, j) => { p.x = x; x += p.width + gap(line[j]); });
        this.lyric = { line: n.line, first: this.notes.indexOf(line[0]), parts };
      }
      this.lyric.parts.forEach((p, j) => {
        const at = this.lyric.first + j;
        p.setColor(at < i ? GOOD : at === i ? INK : MUTED).setBackgroundColor(at === i ? '#ffe066' : '#ffffff00');
      });
    }

    // kółko na kresce w torze następnej nuty jest wypełnione – widać, gdzie zagrać
    markNext() {
      const n = this.notes[this.typed];
      this.rings.forEach((r, i) => r.setFillStyle(COLORS[i], n && n.k === i ? 0.45 : 0));
    }

    showLevel() {
      const level = levelOf(this.tempo, this.usual);
      if (level === this.level) return;
      const up = level > this.level;
      this.level = level;
      this.badges.forEach((b, i) => b.setVisible(i === level));
      if (!up) return;
      const b = this.badges[level];
      this.tweens.add({ targets: b, scaleX: { from: b.face * 1.7, to: b.face }, scaleY: { from: 1.7, to: 1 }, duration: 450, ease: 'Back.easeOut' });
    }

    onKey(e) {
      if (e.key === 'Escape') { this.scene.start('menu'); return; }
      if (this.concertOn) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.endConcert(); }
        return;
      }
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      if (this.picking && /^[1-9]$/.test(e.key)) { if (SONGS[+e.key - 1]) this.choose(SONGS[+e.key - 1]); return; }
      const key = Z.typed(e);
      if (!key || key === ' ') return;
      const lane = KEYS.indexOf(key.toLowerCase());
      if (this.picking) { if (lane >= 0) { e.preventDefault(); this.ring(lane, 0.9); } return; }
      const n = this.notes[this.typed];
      if (!this.started || !n) return;
      e.preventDefault();
      if (n.b - this.p > VIS) return;   // nuty jeszcze nie widać – nie gramy w ciemno
      if (!Z.same(KEYS[n.k], key)) { this.miss(n, lane); return; }
      this.hit(n);
    }

    miss(n, lane) {
      this.mistakes++;
      thud();
      if (lane >= 0) this.tweens.add({ targets: this.caps[lane], y: { from: CAP_Y + 6, to: CAP_Y }, duration: 200 });
      this.tweens.add({ targets: n.obj, x: { from: lx(n.k) - 8, to: lx(n.k) }, duration: 260, ease: 'Elastic.easeOut' });
    }

    hit(n) {
      const now = this.elapsed, spb = 60 / this.tempo;
      // przed pierwszą nutą dziecko dopiero się szykuje – to nie czekanie
      const waited = this.typed > 0 && this.waitFrom != null && now - this.waitFrom > WAIT * spb;
      if (waited) this.waits++;
      const prev = this.notes[this.typed - 1];
      if (prev) {
        const gap = now - prev.at;
        // tempo idzie za dzieckiem: zmierzone tempo (bez skrajności), trochę do przodu
        const measured = Phaser.Math.Clamp(60 * prev.dur / gap, this.tempo * 0.5, this.tempo * 1.6);
        this.tempo = Phaser.Math.Clamp(this.tempo + FOLLOW * (measured * PULL - this.tempo), TMIN, TMAX);
        if (!waited) this.beats.push(gap / prev.dur);   // sekundy na takt – do gwiazdki W rytmie
      }
      n.at = now; n.waited = waited; n.played = true;
      this.waitFrom = null;
      this.p = Math.max(this.p, n.b);   // zagrana wcześniej: piosenka dogania palce
      this.typed++;
      this.ring(n.k, n.dur * 60 / this.tempo + 0.3);
      this.sparks(10, lx(n.k), HIT);
      this.tweens.killTweensOf(n.obj);
      this.tweens.add({ targets: n.obj, y: HIT, scale: 1.4, alpha: 0, duration: 220, onComplete: () => n.obj.setVisible(false) });
      const next = this.notes[this.typed];
      if (!next || next.line !== n.line) this.sparks(30, W / 2, 110);   // koniec linijki
      this.showLyric(this.typed);
      this.showCount();
      this.markNext();
      this.showLevel();
      if (!next) { this.done = true; this.time.delayedCall(900, () => this.finish()); }
    }

    finish() {
      const d = this.data_, song = this.song;
      const med = this.beats.length ? Z.median(this.beats) : 0;
      const even = this.beats.filter(s => Math.abs(s / med - 1) <= EVEN).length;
      const stars = [
        { label: 'Dokładnie', got: Z.accurate(this.typed, this.mistakes) },
        { label: 'W rytmie', got: this.beats.length >= 3 && even >= EVEN_SHARE * this.beats.length },
        { label: 'Bez czekania', got: this.waits <= 1 },
      ];
      const got = stars.filter(s => s.got).length;
      const before = d.songs[song.id];
      d.runs++;
      d.songs[song.id] = { plays: (before ? before.plays : 0) + 1, stars: Math.max(before ? before.stars : 0, got) };
      d.best = { songs: Object.keys(d.songs).length };
      d.recent = [...d.recent, Math.round(this.tempo)].slice(-RECENT);
      Z.save(this.me);
      this.result = {
        title: !before ? 'Nowa piosenka! 🎵' : 'Brawo! 🎶',
        stars,
        lines: [
          `${song.icon} ${song.title} – zagrana!`,
          this.waits ? `Nuty poczekały na ciebie ${this.waits} ${this.waits === 1 ? 'raz' : 'razy'} 🎵` : 'Żadna nuta nie musiała czekać! 🎵',
        ],
      };
      this.concert();
    }

    // ---------- koncert: twoja piosenka jeszcze raz, z akompaniamentem ----------
    // Odstępy jak w twoim graniu, w połowie wygładzone do równego tempa; po czekaniu – po prostu równo.
    concert() {
      this.concertOn = true;
      const fix = o => o.setScrollFactor(0).setDepth(45);
      this.banner = [
        fix(Z.text(this, W / 2, 250, '🎶 Twój koncert!', 60, { fontStyle: '800', backgroundColor: '#ffffffdd' }).setPadding(24, 8)),
        fix(Z.text(this, W / 2, 318, 'spacja – pomiń', 22, { color: MUTED, fontStyle: '400', backgroundColor: '#ffffffcc' })),
      ];
      this.tweens.add({ targets: this.banner[0], scale: { from: 0.5, to: 1 }, duration: 400, ease: 'Back.easeOut' });
      const spb = this.beats.length ? Z.median(this.beats) : 60 / this.tempo;
      let t = 0.8, chord = null;
      this.calls = this.notes.map((n, i) => {
        const at = t, next = this.notes[i + 1];
        const ideal = n.dur * spb;
        const own = next && !next.waited ? next.at - n.at : ideal;
        t += (ideal + own) / 2;
        // akompaniament: akord, w którym jest ta nuta (najchętniej ten sam co wcześniej); bas przy zmianie i co 2 takty
        const deg = n.k % 7;
        const fits = c => c.includes(deg);
        const was = chord;
        if (!chord || !fits(chord)) chord = CHORDS.find(fits);
        const c = chord, bass = c !== was || n.b % 2 === 0;
        return this.time.delayedCall(at * 1000, () => {
          this.ring(n.k, n.dur * spb + 0.3, 0.17);
          if (bass) {
            voice(FREQ[c[0]] / 2, { v: 0.12, len: 1.6 });
            c.forEach(s => voice(FREQ[s], { v: 0.025, len: 1.2 }));
          }
          this.showLyric(i);
          this.sparks(8, lx(n.k), CAP_Y - 30);
        });
      });
      this.calls.push(this.time.delayedCall((t + 1.2) * 1000, () => this.endConcert()));
    }

    endConcert() {
      if (!this.concertOn) return;
      this.concertOn = false;
      this.calls.forEach(c => c.remove());
      this.banner.forEach(b => b.destroy());
      this.showLyric(this.notes.length);
      Sfx.win();
      Z.results(this, this.result);
    }

    update(_, dms) {
      const dt = Math.min(dms / 1000, 0.05);
      this.scroll();
      this.hare.tag.x = this.hare.x;
      if (!this.notes) return;
      if (this.started && !this.done) {
        this.elapsed += dt;
        // piosenka płynie w swoim tempie, ale nie dalej niż do nuty, której jeszcze nie zagrałeś
        const next = this.notes[this.typed];
        this.p = Math.min(next.b, this.p + dt * this.tempo / 60);
        if (this.p >= next.b && this.waitFrom == null) this.waitFrom = this.elapsed;
      }
      this.shown += (this.p - this.shown) * Math.min(1, dt * 18);
      const waiting = this.waitFrom != null && this.elapsed - this.waitFrom > WAIT * 60 / this.tempo;
      this.notes.forEach((n, i) => {
        if (n.played) return;
        const y = HIT - (n.b - this.shown) * PXB;
        n.obj.y = y;
        n.obj.setVisible(y > TOP - 60).setAlpha(Phaser.Math.Clamp((y - TOP + 60) / 60, 0, 1));
        // czeka na kresce: delikatnie „oddycha”, żeby było widać, którą zagrać
        n.obj.setScale(i === this.typed && waiting ? 1 + 0.08 * Math.sin(this.time.now / 140) : 1);
      });
    }
  }

  Z.pianinoTempo = startTempo;   // do sprawdzania
  Z.addMode({ id: 'pianino', name: 'Pianino', icon: '🎹', desc: 'Klawisze grają piosenki!', scene: Pianino,
    record: b => `${b.songs} z ${SONGS.length} piosenek`, preview: true });
})();
