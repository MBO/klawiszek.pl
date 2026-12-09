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

  // klawisze pianina; idą w górę gamy durowej, od stopnia low piosenki (piosenki.js)
  const KEYS = 'asdfghjkl';
  // kolory palców jak u Żółwika (style.css): a – mały lewy … g, h – wskazujące, l – serdeczny prawy
  const COLORS = [0xc3a6ff, 0x7fd1ff, 0x8be09b, 0xffbf69, 0xffbf69, 0xffe066, 0xffe066, 0x8be09b, 0x7fd1ff];
  const SONGS = Z.SONGS, SHELVES = Z.SHELVES;

  // Strój piosenki: A brzmi zawsze jak C4, każdy następny klawisz to kolejny stopień gamy (od stopnia low).
  // low = 0: A S D… to do re mi…; low = -3: A to sol, do jest na F (piosenka w F-dur).
  const SOLFA = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  const mod7 = d => ((d % 7) + 7) % 7;
  const semis = d => 12 * Math.floor(d / 7) + SCALE[mod7(d)];
  function tuning(low = 0) {
    const tonic = 261.63 * Math.pow(2, -semis(low) / 12);
    const at = d => tonic * Math.pow(2, semis(d) / 12);   // stopień gamy (0 = do) → Hz
    return { low, at, freq: [...KEYS].map((_, i) => at(low + i)), names: [...KEYS].map((_, i) => SOLFA[mod7(low + i)]), deg: k => mod7(low + k) };
  }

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
    if (!ctx || !(f > 0)) return;
    if (!Number.isFinite(len)) len = 1;   // literówka w długości nuty (piosenki.js) nie psuje dźwięku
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
  function build(song, tun) {
    const notes = [];
    let b = 0;
    song.lines.forEach(([keys, durs, words], line) => {
      const ks = keys.split(' '), ds = durs.split(' ').map(Number);
      const ws = words ? words.split(' ') : ks.map(k => tun.names[KEYS.indexOf(k)]);
      if (ks.length !== ds.length || ks.length !== ws.length || ds.some(d => !(d > 0))) console.warn('Pianino: linijka nie pasuje', song.id, line);
      ks.forEach((k, i) => { notes.push({ k: KEYS.indexOf(k), b, dur: ds[i], syl: ws[i], line }); b += ds[i]; });
    });
    return notes;
  }

  // klawiatura: kolorowe klawisze z literą i nazwą nuty; play – dźwięk i błysk, setTuning – inna piosenka,
  // hint(k) – klawisz mruga (po pomyłce na tablecie), aż ktoś go zagra.
  // Klawisze można też dotknąć (albo kliknąć): to jak naciśnięcie litery na klawiaturze.
  function keyboard(scene, { y, step, w, h, size }) {
    const kb = { tun: tuning(0) };
    scene.input.addPointer(2);   // kilka palców naraz
    kb.caps = [...KEYS].map((k, i) => {
      const c = scene.add.container(W / 2 + (i - 4) * step, y).setDepth(4);
      const bg = scene.add.graphics();
      bg.fillStyle(0x000000, 0.12); bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 14);
      bg.fillStyle(COLORS[i], 1); bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      bg.fillStyle(0xffffff, 0.35); bg.fillRoundedRect(-w / 2 + 6, -h / 2 + 4, w - 12, h * 0.27, 8);
      const glow = scene.add.graphics();
      glow.fillStyle(0xffffff, 1); glow.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      glow.setAlpha(0);
      c.name = Z.text(scene, 0, h * 0.33, kb.tun.names[i], Math.round(size * 0.56), { fontStyle: '400' });
      c.add([bg, Z.text(scene, 0, -h * 0.09, k.toUpperCase(), size, { fontStyle: '800' }), c.name, glow]);
      c.glow = glow;
      c.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerdown', () => Z.press(k, 'Key' + k.toUpperCase()));
      return c;
    });
    kb.setTuning = tun => { kb.tun = tun; kb.caps.forEach((c, i) => c.name.setText(tun.names[i])); };
    const unhint = () => {
      if (kb.hinted == null) return;
      const g = kb.caps[kb.hinted].glow;
      scene.tweens.killTweensOf(g); g.setAlpha(0);
      kb.hinted = null;
    };
    kb.hint = k => {
      unhint();
      kb.hinted = k;
      const c = kb.caps[k];
      scene.tweens.add({ targets: c.glow, alpha: { from: 0, to: 0.55 }, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    };
    kb.play = (k, len = 1, v) => {
      voice(kb.tun.freq[k], { len, v });
      const c = kb.caps[k];
      unhint();
      scene.tweens.killTweensOf([c, c.glow]);
      c.setScale(1); c.glow.setAlpha(0.7);
      scene.tweens.add({ targets: c, scale: { from: 1.12, to: 1 }, duration: 220, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: c.glow, alpha: 0, duration: 300 });
    };
    return kb;
  }

  // Zapowiedź na karcie: po chwili zagra się pierwsza linijka piosenki (równo, 100 na minutę).
  function preview(scene, song) {
    stopPreview(scene);
    const tun = tuning(song.low);
    scene.kb.setTuning(tun);
    const spb = 60 / 100;
    const notes = build(song, tun); //.filter(n => n.line === 0);
    scene.previewCalls = [scene.time.delayedCall(700, () => {
      scene.previewCalls = notes.map(n => scene.time.delayedCall(n.b * spb * 1000, () => scene.kb.play(n.k, n.dur * spb + 0.2, 0.12)));
    })];
  }
  function stopPreview(scene) { (scene.previewCalls || []).forEach(c => c.remove()); scene.previewCalls = []; }

  class Pianino extends Phaser.Scene {
    constructor() { super('pianino'); }
    create(opts) {
      this.opts = opts;
      this.me = Z.player().me;
      const d = this.data_ = Z.modeData(this.me, 'pianino');
      d.songs = d.songs || {};
      d.recent = d.recent || [];
      Object.assign(this, { started: false, done: false, canRestart: false, concertOn: false });
      Z.camera(this);
      this.scroll = Z.scenery(this);
      this.who = Z.who();
      this.buildKeys();
      Z.exitButton(this);
      Z.listenKeys(this, e => this.onKey(e));
      // koncert można przerwać dotknięciem (na klawiaturze: spacja albo Enter)
      this.input.on('pointerdown', () => { if (this.concertOn) this.endConcert(); });
      const song = SONGS.find(s => s.id === opts.song);
      this.play(song || SONGS[0]);
    }

    // klawisze pianina pod torami i zając, który po nich skacze
    buildKeys() {
      this.kb = keyboard(this, { y: CAP_Y, step: LANE, w: 88, h: 66, size: 32 });
      this.caps = this.kb.caps;
      this.hare = Z.emoji(this, lx(4), GROUND, '🐇', 72).setDepth(5);
      this.hare.tag = Z.text(this, lx(4), GROUND + 28, this.who.label, 18, { backgroundColor: '#ffffffcc' }).setPadding(8, 2).setDepth(5);
      this.sparks = Z.confetti(this);
    }

    // dźwięk, błysk klawisza i skok zająca
    ring(k, len = 1, v) {
      this.kb.play(k, len, v);
      const hare = this.hare, to = lx(k);
      if (Math.abs(to - hare.x) > 1) hare.setScale(to < hare.x ? -Z.FACE : Z.FACE, 1);
      this.tweens.killTweensOf(hare);
      hare.y = GROUND;
      this.tweens.add({ targets: hare, x: to, duration: 150, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: hare, y: GROUND - 34, duration: 80, yoyo: true, ease: 'Sine.easeOut' });
    }

    // ---------- piosenka ----------
    play(song) {
      this.song = song;
      this.tun = tuning(song.low);
      this.kb.setTuning(this.tun);
      this.notes = build(song, this.tun);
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
        const parts = line.map(m => this.add.text(0, 92, m.syl.replace(/-$/, '').replace(/~/g, ' '), { fontFamily: Z.FONT, fontSize: 30, fontStyle: '700', color: MUTED })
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
      if (e.key === 'Escape') { Z.back(this); return; }
      if (this.concertOn) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.endConcert(); }
        return;
      }
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      const key = Z.typed(e);
      if (!key || key === ' ') return;
      const lane = KEYS.indexOf(key.toLowerCase());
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
      if (Z.kb.on) this.kb.hint(n.k);   // na tablecie: właściwy klawisz mruga, aż go zagrasz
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
        const deg = this.tun.deg(n.k);
        const fits = c => c.includes(deg);
        const was = chord;
        if (!chord || !fits(chord)) chord = CHORDS.find(fits);
        const c = chord, bass = c !== was || n.b % 2 === 0;
        return this.time.delayedCall(at * 1000, () => {
          this.ring(n.k, n.dur * spb + 0.3, 0.17);
          if (bass) {
            voice(this.tun.at(c[0] - 7), { v: 0.12, len: 1.6 });
            c.forEach(s => voice(this.tun.at(s), { v: 0.025, len: 1.2 }));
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
    record: b => `${b.songs} z ${SONGS.length} piosenek`,
    // wybór: półki (Święta, Dla dzieci, Klasyka), karta na piosenkę z gwiazdkami; pamięta ostatnią.
    // Na dole klawiatura: wybrana piosenka zagra się sama na próbę, a klawisze grają też pod palcami.
    levels: {
      title: 'Wybierz piosenkę',
      shelves: SHELVES,
      cards: me => {
        const d = Z.modeData(me, 'pianino');
        return SONGS.map(s => {
          const got = d.songs && d.songs[s.id];
          return { id: s.id, shelf: s.shelf, icon: s.icon, title: s.title, lines: [!got ? '🆕 jeszcze nie grana' : got.stars ? '⭐'.repeat(got.stars) : '🎵 zagrana'] };
        });
      },
      current: me => Z.modeData(me, 'pianino').last,
      start: (me, id) => { Z.modeData(me, 'pianino').last = id; return { song: id }; },
      setup: scene => { scene.kb = keyboard(scene, { y: 616, step: 74, w: 64, h: 50, size: 24 }); },
      focus: (scene, card) => preview(scene, SONGS.find(s => s.id === card.id)),
      key: (scene, e) => {
        const key = Z.typed(e), k = key ? KEYS.indexOf(key.toLowerCase()) : -1;
        if (k < 0) return false;
        stopPreview(scene);
        scene.kb.play(k, 0.9);
        return true;
      },
    } });
})();
