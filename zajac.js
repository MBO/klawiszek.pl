/*
 * Wyścig z Zającem – prototyp szybszej gry (Phaser 3).
 *
 * Zając biegnie, kiedy dziecko pisze: każda dobra litera to kawałek trasy. Ścigamy się z Żółwikiem
 * (stałe, spokojne tempo) i z „duchem” – własnym najlepszym biegiem. Pomyłka nie cofa zająca,
 * ale się potyka i trzeba nacisnąć właściwy klawisz; gwiazdki są za dokładność, nie za szybkość.
 *
 * Zapis (klawiszek.js): games.zajac = { players: { id: { best: { time, track }, cat, polish, runs } } }
 *   track – ułamek przebytej trasy co STEP sekund, z tego jedzie duch.
 */
(() => {
  const W = 1280, H = 720, GROUND = 600, PX = 72, X0 = 260;
  const FONT = '"Baloo 2", "Comic Sans MS", sans-serif';
  const INK = '#33415c', MUTED = '#7a8699', GOOD = '#2a8f5a', BAD = '#ff6b6b';
  const PL = /[ąćęłńóśźż]/i;
  const TARGET = 46;         // ile liter ma trasa (mniej więcej)
  const TURTLE_PACE = 1.1;   // Żółwik: sekund na literę
  const STEP = 0.2;          // co ile sekund zapisujemy ślad ducha
  const CATS = ['animals', 'food', 'world'];
  // emoji zająca i żółwia w Windows patrzą w lewo – odwracamy, żeby biegły w prawo
  const FACE = -1;

  // ---------- zapis ----------
  const K = window.Klawiszek;
  let guest = null;   // gość: wyniki tylko do zamknięcia strony
  function player() {
    const s = K.load();
    const p = s.players[s.current];
    const g = (s.games.zajac && s.games.zajac.players) || {};
    const saved = p ? g[s.current] : guest;
    return { name: p ? p.name : null, avatar: p ? p.avatar : '🙂', me: Object.assign({ cat: 'animals', polish: false, runs: 0, best: null }, saved) };
  }
  function saveMe(me) {
    const s = K.load();
    if (!s.players[s.current]) { guest = me; return; }
    s.games.zajac = Object.assign({ players: {} }, s.games.zajac);
    s.games.zajac.players[s.current] = me;
    K.save(s);
  }

  // ---------- dźwięki (bez plików) ----------
  const Sfx = (() => {
    let ctx = null, on = true;
    function tone(f, d = 0.08, type = 'sine', v = 0.07, when = 0) {
      if (!on) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
      } catch (e) { /* bez dźwięku */ }
    }
    return {
      key: i => tone(500 + i * 35, 0.07, 'triangle', 0.06),
      word: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.14, 'sine', 0.07, i * 0.06)),
      bad: () => tone(150, 0.2, 'square', 0.035),
      count: () => tone(440, 0.15, 'sine', 0.08),
      go: () => tone(880, 0.35, 'sine', 0.08),
      win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, i * 0.1)),
      toggle() { on = !on; return on; },
      get on() { return on; },
    };
  })();

  // ---------- słowa ----------
  function pickWords(catId, polish) {
    const cat = window.CATEGORIES.find(c => c.id === catId) || window.CATEGORIES[0];
    const pool = cat.items
      .map(it => Array.isArray(it) ? { w: it[0], e: it[2] } : { w: it.pl, e: it.e })
      .filter(x => x.w && x.e && x.w.length >= 3 && x.w.length <= 7 && !/\s/.test(x.w) && (polish || !PL.test(x.w)));
    Phaser.Utils.Array.Shuffle(pool);
    const out = [];
    let n = 0;
    for (const x of pool) { if (n >= TARGET) break; out.push(x); n += x.w.length; }
    return out;
  }
  const secs = t => t.toFixed(1).replace('.', ',') + ' s';

  // ---------- obrazki rysowane w kodzie ----------
  function makeTextures(scene) {
    const g = scene.make.graphics({ add: false });
    // wzgórza: koła zawinięte na brzegach, żeby pas się powtarzał bez szwu
    const hills = (key, color, w, h, bumps) => {
      g.clear(); g.fillStyle(color, 1);
      bumps.forEach(([x, r]) => [-w, 0, w].forEach(dx => g.fillCircle(x + dx, h + r * 0.35, r)));
      g.fillRect(0, h - 4, w, 4);
      g.generateTexture(key, w, h);
    };
    hills('hillsFar', 0xa8e6b4, 1024, 260, [[80, 230], [420, 280], [760, 210], [980, 250]]);
    hills('hillsNear', 0x6fcf87, 1024, 200, [[150, 170], [480, 140], [700, 190], [960, 150]]);
    // drzewa
    g.clear();
    [[90, 1], [330, 0.8], [520, 1.15], [800, 0.9]].forEach(([x, s]) => {
      g.fillStyle(0x8b5a2b, 1); g.fillRect(x - 8 * s, 200 - 70 * s, 16 * s, 70 * s);
      g.fillStyle(0x3bb273, 1); g.fillCircle(x, 200 - 95 * s, 48 * s); g.fillCircle(x - 30 * s, 200 - 70 * s, 34 * s); g.fillCircle(x + 30 * s, 200 - 70 * s, 34 * s);
    });
    g.generateTexture('trees', 1024, 200);
    // chmury
    g.clear(); g.fillStyle(0xffffff, 0.95);
    [[140, 70, 1], [520, 50, 0.7], [820, 95, 1.2]].forEach(([x, y, s]) => {
      g.fillEllipse(x, y, 140 * s, 50 * s); g.fillEllipse(x - 40 * s, y + 8 * s, 90 * s, 40 * s); g.fillEllipse(x + 45 * s, y + 10 * s, 100 * s, 38 * s);
    });
    g.generateTexture('clouds', 1024, 160);
    // ziemia z trawą
    g.clear();
    g.fillStyle(0xe0a96d, 1); g.fillRect(0, 0, 256, 140);
    g.fillStyle(0xc98a4b, 1); [[30, 60], [110, 95], [190, 50], [230, 110], [70, 120]].forEach(([x, y]) => g.fillEllipse(x, y, 22, 10));
    g.fillStyle(0x3bb273, 1); g.fillRect(0, 0, 256, 22);
    for (let x = 0; x < 256; x += 16) g.fillTriangle(x, 22, x + 8, 32, x + 16, 22);
    g.generateTexture('ground', 256, 140);
    // tabliczka przy słowie
    g.clear();
    g.fillStyle(0x8b5a2b, 1); g.fillRect(52, 60, 12, 70);
    g.fillStyle(0xf4d19b, 1); g.fillRoundedRect(4, 4, 108, 72, 14);
    g.lineStyle(5, 0x8b5a2b, 1); g.strokeRoundedRect(4, 4, 108, 72, 14);
    g.generateTexture('sign', 116, 130);
    // flaga mety w kratkę
    g.clear();
    g.fillStyle(0x6b4a2b, 1); g.fillRect(0, 0, 10, 200);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { g.fillStyle((r + c) % 2 ? 0x33415c : 0xffffff, 1); g.fillRect(10 + c * 14, 6 + r * 14, 14, 14); }
    g.generateTexture('flag', 110, 200);
    // kropka na cząsteczki
    g.clear(); g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, 8); g.generateTexture('dot', 16, 16);
    g.clear(); g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 10, 16); g.generateTexture('paper', 10, 16);
    g.destroy();
  }

  // niebo, słońce, wzgórza – wspólne dla menu i wyścigu
  function scenery(scene) {
    const sky = scene.add.graphics().setScrollFactor(0).setDepth(-20);
    sky.fillGradientStyle(0x7fd1ff, 0x7fd1ff, 0xe8f7ff, 0xe8f7ff, 1); sky.fillRect(0, 0, W, H);
    scene.add.circle(1060, 120, 60, 0xffe066).setScrollFactor(0).setDepth(-19);
    const layer = (key, y, f, depth) => {
      const t = scene.add.tileSprite(0, y, W, scene.textures.get(key).getSourceImage().height, key)
        .setOrigin(0, 1).setScrollFactor(0).setDepth(depth);
      t.f = f; return t;
    };
    return [
      layer('clouds', 260, 0.1, -18), layer('hillsFar', GROUND + 10, 0.2, -17),
      layer('hillsNear', GROUND + 10, 0.4, -16), layer('trees', GROUND + 6, 0.65, -15),
      layer('ground', H + 20, 1, -5),
    ];
  }
  const scrollLayers = (layers, cam, t) => layers.forEach(l => { l.tilePositionX = cam.scrollX * l.f + (l.f === 0.1 ? t * 0.01 : 0); });

  // zaokrąglony przycisk; klik albo klawisz
  function button(scene, x, y, w, h, label, onClick, opts = {}) {
    const c = scene.add.container(x, y).setScrollFactor(0).setDepth(opts.depth || 50);
    const bg = scene.add.graphics();
    const draw = (sel) => {
      bg.clear();
      bg.fillStyle(0x000000, 0.12); bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 18);
      bg.fillStyle(sel ? (opts.selColor || 0x3bb273) : (opts.color || 0xffffff), 1); bg.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    };
    draw(opts.selected);
    const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: opts.size || 30, fontStyle: '700', color: opts.selected ? '#fff' : (opts.ink || INK), align: 'center' }).setOrigin(0.5).setPadding(6);
    c.add([bg, t]);
    c.setSize(w, h).setInteractive({ useHandCursor: true })
      .on('pointerover', () => scene.tweens.add({ targets: c, scale: 1.05, duration: 100 }))
      .on('pointerout', () => scene.tweens.add({ targets: c, scale: 1, duration: 100 }))
      .on('pointerdown', onClick);
    c.select = (sel) => { draw(sel); t.setColor(sel ? '#fff' : (opts.ink || INK)); };
    c.label = t;
    return c;
  }

  // ================= MENU =================
  class Menu extends Phaser.Scene {
    constructor() { super('menu'); }
    create() {
      if (!this.textures.exists('ground')) makeTextures(this);
      this.layers = scenery(this);
      const { name, avatar, me } = player();
      this.me = me;

      this.add.text(W / 2, 70, 'Wyścig z Zającem', { fontFamily: FONT, fontSize: 72, fontStyle: '800', color: INK }).setOrigin(0.5).setPadding(10);
      this.add.text(W / 2, 135, 'Pisz szybko i dokładnie – zając biegnie, kiedy piszesz!', { fontFamily: FONT, fontSize: 28, color: MUTED }).setOrigin(0.5).setPadding(6);

      const hare = this.add.text(W / 2 - 400, GROUND, '🐇', { fontSize: 120 }).setOrigin(0.5, 1).setPadding(12).setScale(FACE, 1);
      this.tweens.add({ targets: hare, y: GROUND - 40, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
      this.add.text(W / 2 + 400, GROUND, '🐢', { fontSize: 90 }).setOrigin(0.5, 1).setPadding(12).setScale(FACE, 1);

      const who = name ? `Biegnie: ${avatar} ${name}` : 'Grasz jako gość (rekord do zamknięcia strony)';
      this.add.text(W / 2, 185, who, { fontFamily: FONT, fontSize: 26, fontStyle: '700', color: INK }).setOrigin(0.5).setPadding(6);

      // kategorie
      this.catBtns = CATS.map((id, i) => {
        const c = window.CATEGORIES.find(c => c.id === id);
        return button(this, W / 2 + (i - 1) * 270, 260, 250, 70, `${i + 1}. ${c.icon} ${c.name}`, () => this.setCat(id), { size: 26, selected: me.cat === id });
      });
      this.polBtn = button(this, W / 2, 345, 520, 60, '', () => this.togglePolish(), { size: 24 });
      this.showPolish();

      this.add.text(W / 2, 400, me.best ? `🏆 Twój rekord: ${secs(me.best.time)}` : '🐢 Żółwik czeka na pierwszy wyścig!', { fontFamily: FONT, fontSize: 26, color: INK }).setOrigin(0.5).setPadding(6);

      const start = button(this, W / 2, 470, 300, 80, 'Start ▶', () => this.go(), { size: 40, selected: true });
      this.tweens.add({ targets: start, scale: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.add.text(W / 2, 525, 'albo naciśnij Enter', { fontFamily: FONT, fontSize: 20, color: MUTED }).setOrigin(0.5).setPadding(4);

      button(this, 110, 40, 190, 50, '← Żółwik', () => { location.href = 'zolwik.html'; }, { size: 22 });
      this.sndBtn = button(this, W - 60, 40, 70, 50, Sfx.on ? '🔊' : '🔇', () => this.sndBtn.label.setText(Sfx.toggle() ? '🔊' : '🔇'), { size: 24 });

      this.keyHandler = e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.go(); }
        else if (/^[1-3]$/.test(e.key)) this.setCat(CATS[+e.key - 1]);
      };
      window.addEventListener('keydown', this.keyHandler);
      this.events.once('shutdown', () => window.removeEventListener('keydown', this.keyHandler));
    }
    setCat(id) { this.me.cat = id; this.catBtns.forEach((b, i) => b.select(CATS[i] === id)); }
    togglePolish() { this.me.polish = !this.me.polish; this.showPolish(); }
    showPolish() {
      this.polBtn.label.setText(this.me.polish ? '✅ z polskimi literami (ą ę ż)' : '⬜ bez polskich liter');
    }
    go() { saveMe(this.me); this.scene.start('race', { cat: this.me.cat, polish: this.me.polish }); }
    update(t) { scrollLayers(this.layers, this.cameras.main, t); }
  }

  // ================= WYŚCIG =================
  class Race extends Phaser.Scene {
    constructor() { super('race'); }
    create(data) {
      this.opts = data;
      this.me = player().me;
      this.words = pickWords(data.cat, data.polish);
      this.total = this.words.reduce((n, w) => n + w.w.length, 0);
      this.finishX = X0 + this.total * PX;
      this.turtleTime = this.total * TURTLE_PACE;
      Object.assign(this, { wi: 0, ci: 0, typed: 0, mistakes: 0, started: false, done: false, elapsed: 0, track: [0], nextSample: STEP, hits: [] });

      const cam = this.cameras.main;
      cam.setBounds(0, 0, this.finishX + 700, H);
      this.layers = scenery(this);

      // start, tabliczki ze słowami, meta
      this.add.rectangle(X0, GROUND + 6, 8, 40, 0xffffff).setOrigin(0.5, 1);
      let pos = 0;
      this.signs = this.words.map(w => {
        const x = X0 + (pos + w.w.length / 2) * PX;
        pos += w.w.length;
        const s = this.add.image(x, GROUND + 4, 'sign').setOrigin(0.5, 1).setDepth(-4);
        const e = this.add.text(x, GROUND - 92, w.e, { fontSize: 44 }).setOrigin(0.5).setPadding(8).setDepth(-3);
        return { s, e };
      });
      this.add.image(this.finishX, GROUND + 6, 'flag').setOrigin(0, 1).setDepth(-4);
      this.add.text(this.finishX + 60, GROUND - 210, 'META', { fontFamily: FONT, fontSize: 36, fontStyle: '800', color: INK }).setOrigin(0.5).setPadding(6);

      // biegacze: Żółwik, duch (własny rekord) i zając
      const runner = (emoji, size, alpha, label, color) => {
        const r = this.add.text(X0, GROUND, emoji, { fontSize: size }).setOrigin(0.5, 1).setPadding(12).setScale(FACE, 1).setAlpha(alpha);
        r.tag = this.add.text(X0, GROUND - size - 20, label, { fontFamily: FONT, fontSize: 20, fontStyle: '700', color, backgroundColor: '#ffffffcc' }).setOrigin(0.5).setPadding(8, 2);
        return r;
      };
      this.turtle = runner('🐢', 64, 1, 'Żółwik', GOOD);
      this.turtle.y = GROUND + 60; this.turtle.setDepth(7); this.turtle.tag.setDepth(7);
      if (this.me.best) { this.ghost = runner('🐇', 84, 0.35, 'Twój rekord', MUTED); this.ghost.setDepth(2); }
      this.hare = runner('🐇', 96, 1, 'Ty', INK).setDepth(5);
      this.hare.tag.setDepth(5);
      this.hare.phase = 0;
      cam.startFollow(this.hare, true, 0.12, 0.12, -300, 0);

      this.dust = this.add.particles(0, 0, 'dot', { speed: { min: 20, max: 80 }, angle: { min: 180, max: 260 }, scale: { start: 0.9, end: 0 }, alpha: { start: 0.7, end: 0 }, lifespan: 500, tint: 0xd9b38c, emitting: false }).setDepth(4);
      this.sparks = this.add.particles(0, 0, 'dot', { speed: { min: 120, max: 320 }, scale: { start: 0.8, end: 0 }, lifespan: 700, tint: [0xffe066, 0xff9f1c, 0x8be09b, 0x7fd1ff], emitting: false, gravityY: 300 }).setDepth(6);

      this.buildHud();
      this.showWord();
      this.countdown();

      this.keyHandler = e => this.onKey(e);
      window.addEventListener('keydown', this.keyHandler);
      this.events.once('shutdown', () => window.removeEventListener('keydown', this.keyHandler));
    }

    buildHud() {
      const fix = o => o.setScrollFactor(0).setDepth(40);
      const panel = fix(this.add.graphics());
      panel.fillStyle(0x000000, 0.1); panel.fillRoundedRect(W / 2 - 400, 26, 800, 150, 26);
      panel.fillStyle(0xffffff, 0.95); panel.fillRoundedRect(W / 2 - 400, 20, 800, 150, 26);
      this.hudEmoji = fix(this.add.text(W / 2 - 320, 95, '', { fontSize: 76 }).setOrigin(0.5).setPadding(10));
      this.hudNext = fix(this.add.text(W / 2 + 385, 160, '', { fontFamily: FONT, fontSize: 20, color: MUTED }).setOrigin(1, 1).setPadding(4));
      this.letters = [];
      // mini-trasa: kto gdzie jest
      const bar = fix(this.add.graphics());
      bar.fillStyle(0xffffff, 0.8); bar.fillRoundedRect(W / 2 - 300, 196, 600, 14, 7);
      this.mini = {};
      const dot = (k, e, a) => { this.mini[k] = fix(this.add.text(W / 2 - 300, 203, e, { fontSize: 26 }).setOrigin(0.5).setPadding(6).setScale(FACE * 1, 1).setAlpha(a)); };
      fix(this.add.text(W / 2 + 312, 203, '🏁', { fontSize: 26 }).setOrigin(0.5).setPadding(6));
      dot('turtle', '🐢', 1);
      if (this.ghost) dot('ghost', '🐇', 0.4);
      dot('hare', '🐇', 1);
      this.timer = fix(this.add.text(W - 30, 30, '⏱ 0,0 s', { fontFamily: FONT, fontSize: 34, fontStyle: '800', color: INK }).setOrigin(1, 0).setPadding(6));
      if (this.me.best) fix(this.add.text(W - 30, 78, `rekord ${secs(this.me.best.time)}`, { fontFamily: FONT, fontSize: 22, color: MUTED }).setOrigin(1, 0).setPadding(4));
      this.missText = fix(this.add.text(30, 30, '', { fontFamily: FONT, fontSize: 26, fontStyle: '700', color: INK }).setPadding(6));
      fix(this.add.text(30, H - 40, 'Esc – menu', { fontFamily: FONT, fontSize: 18, color: '#ffffff' }).setPadding(4));
    }

    showWord() {
      this.letters.forEach(l => l.destroy());
      const w = this.words[this.wi];
      this.hudEmoji.setText(w.e);
      this.tweens.add({ targets: this.hudEmoji, scale: { from: 0.4, to: 1 }, duration: 250, ease: 'Back.easeOut' });
      const next = this.words[this.wi + 1];
      this.hudNext.setText(next ? `potem: ${next.e}` : 'ostatnie słowo! 🏁');
      const style = { fontFamily: FONT, fontSize: 80, fontStyle: '800', color: INK };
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

    countdown() {
      const big = this.add.text(W / 2, H / 2, '', { fontFamily: FONT, fontSize: 160, fontStyle: '800', color: '#ffffff', stroke: INK, strokeThickness: 12 })
        .setOrigin(0.5).setScrollFactor(0).setDepth(60).setPadding(20);
      ['3', '2', '1', 'Start!'].forEach((s, i) => this.time.delayedCall(i * 700 + 300, () => {
        big.setText(s).setScale(1.6).setAlpha(1);
        this.tweens.add({ targets: big, scale: 1, duration: 300, ease: 'Back.easeOut' });
        if (i < 3) Sfx.count();
        else {
          Sfx.go(); this.started = true;
          this.tweens.add({ targets: big, alpha: 0, delay: 300, duration: 300 });
        }
      }));
    }

    onKey(e) {
      if (e.key === 'Escape') { this.scene.start('menu'); return; }
      if (this.done) {
        if (e.key === 'Enter' && this.canRestart) { e.preventDefault(); this.scene.restart(this.opts); }
        return;
      }
      if (!this.started || e.key.length !== 1 || (e.ctrlKey && !e.altKey) || e.metaKey) return;
      e.preventDefault();
      const word = this.words[this.wi].w;
      const want = word[this.ci];
      if (e.key.toLocaleLowerCase('pl') === want.toLocaleLowerCase('pl')) this.good();
      else this.bad();
    }

    good() {
      const l = this.letters[this.ci];
      this.tweens.add({ targets: l, y: { from: 75, to: 95 }, duration: 160, ease: 'Back.easeOut' });
      Sfx.key(this.ci);
      this.ci++; this.typed++;
      this.hits.push(this.elapsed);
      if (this.ci >= this.words[this.wi].w.length) {
        Sfx.word();
        const sign = this.signs[this.wi];
        this.sparks.explode(24, sign.e.x, sign.e.y);
        this.tweens.add({ targets: sign.e, scale: 1.6, yoyo: true, duration: 180 });
        this.hare.bigHop = 1;
        this.wi++; this.ci = 0;
        if (this.wi >= this.words.length) { this.finish(); return; }
        this.showWord();
      } else this.markCurrent();
    }

    bad() {
      this.mistakes++;
      Sfx.bad();
      const l = this.letters[this.ci];
      l.setColor(BAD);
      this.tweens.add({ targets: l, x: { from: l.homeX - 10, to: l.homeX }, duration: 260, ease: 'Elastic.easeOut', onComplete: () => this.markCurrent() });
      // zając się potyka
      this.tweens.add({ targets: this.hare, angle: { from: -25, to: 0 }, duration: 400, ease: 'Bounce.easeOut' });
      const star = this.add.text(this.hare.x, this.hare.y - 110, '💫', { fontSize: 40 }).setOrigin(0.5).setPadding(6).setDepth(6);
      this.tweens.add({ targets: star, y: star.y - 40, alpha: 0, duration: 700, onComplete: () => star.destroy() });
      this.cameras.main.shake(120, 0.004);
      this.missText.setText(`💫 pomyłki: ${this.mistakes}`);
    }

    finish() {
      this.done = true;
      this.track.push(1);
      const time = this.elapsed;
      const best = this.me.best;
      const record = !best || time < best.time;
      const beatTurtle = time < this.turtleTime;
      const stars = this.mistakes === 0 ? 3 : this.mistakes <= 3 ? 2 : 1;
      this.me.runs = (this.me.runs || 0) + 1;
      if (record) this.me.best = { time: +time.toFixed(2), track: this.track };
      saveMe(this.me);
      Sfx.win();
      this.time.delayedCall(400, () => {
        for (let i = 0; i < 4; i++) this.time.delayedCall(i * 150, () =>
          this.sparks.explode(40, this.finishX + Phaser.Math.Between(-80, 160), GROUND - Phaser.Math.Between(150, 300)));
      });
      this.time.delayedCall(1100, () => this.results(time, stars, record, beatTurtle));
    }

    results(time, stars, record, beatTurtle) {
      const fix = o => o.setScrollFactor(0).setDepth(70);
      const box = fix(this.add.container(W / 2, H / 2 + 20));
      const bg = this.add.graphics();
      bg.fillStyle(0x000000, 0.15); bg.fillRoundedRect(-330, -200, 660, 420, 30);
      bg.fillStyle(0xffffff, 1); bg.fillRoundedRect(-330, -210, 660, 420, 30);
      const txt = (y, s, size, color = INK, weight = '700') => this.add.text(0, y, s, { fontFamily: FONT, fontSize: size, fontStyle: weight, color, align: 'center' }).setOrigin(0.5).setPadding(8);
      const lines = [
        txt(-160, record && this.me.runs > 1 ? '🏆 Nowy rekord!' : 'Meta! 🏁', 52, INK, '800'),
        txt(-90, '⭐'.repeat(stars) + '☆'.repeat(3 - stars), 54, '#ffbf00'),
        txt(-25, `Czas: ${secs(time)}   ·   Pomyłki: ${this.mistakes}`, 30),
        txt(25, beatTurtle ? 'Żółwik został w tyle! 🐢💨' : 'Żółwik był szybszy – spróbuj jeszcze raz! 🐢', 24, MUTED, '400'),
        txt(60, stars < 3 ? 'Gwiazdki są za dokładność – mniej pomyłek, więcej gwiazdek.' : 'Bez pomyłek – brawo!', 20, MUTED, '400'),
      ];
      box.add([bg, ...lines]);
      box.setScale(0.6).setAlpha(0);
      this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 350, ease: 'Back.easeOut' });
      const again = button(this, W / 2 - 130, H / 2 + 160, 230, 64, 'Jeszcze raz ⏎', () => this.scene.restart(this.opts), { size: 26, selected: true, depth: 71 });
      const menu = button(this, W / 2 + 130, H / 2 + 160, 230, 64, 'Menu (Esc)', () => this.scene.start('menu'), { size: 26, depth: 71 });
      [again, menu].forEach(b => { b.setAlpha(0); this.tweens.add({ targets: b, alpha: 1, delay: 250, duration: 250 }); });
      this.canRestart = true;
    }

    // gdzie jest duch po t sekundach (ułamek trasy)
    ghostAt(t) {
      const tr = this.me.best.track, i = t / STEP, a = Math.floor(i);
      if (a >= tr.length - 1) return 1;
      return tr[a] + (tr[a + 1] - tr[a]) * (i - a);
    }

    update(_, dms) {
      const dt = dms / 1000, cam = this.cameras.main;
      scrollLayers(this.layers, cam, this.time.now);
      const len = this.finishX - X0;

      if (this.started && !this.done) {
        this.elapsed += dt;
        this.timer.setText('⏱ ' + secs(this.elapsed));
        while (this.elapsed >= this.nextSample) { this.track.push(+(this.typed / this.total).toFixed(3)); this.nextSample += STEP; }
      }
      const t = this.elapsed;

      // zając goni swoje miejsce na trasie; podskakuje, gdy biegnie
      const target = X0 + this.typed * PX;
      const gap = target - this.hare.x;
      this.hare.x += gap * (1 - Math.exp(-dt * 7));
      const moving = Math.abs(gap) > 3;
      const hop = this.hare.bigHop ? 70 : 26;
      if (moving || this.hare.bigHop) {
        this.hare.phase += dt * 16;
        if (this.hare.phase >= Math.PI) { this.hare.phase -= Math.PI; this.hare.bigHop = 0; this.dust.explode(5, this.hare.x - 20, GROUND - 4); }
        this.hare.y = GROUND - Math.sin(this.hare.phase) * hop;
      } else { this.hare.phase = 0; this.hare.y += (GROUND - this.hare.y) * 0.3; }
      // tempo z ostatnich 3 s: przy szybkim pisaniu zając zostawia więcej kurzu
      while (this.hits.length && this.hits[0] < t - 3) this.hits.shift();
      if (this.started && !this.done && this.hits.length / 3 > 2 && Math.random() < 0.3) this.dust.explode(1, this.hare.x - 30, GROUND - 6);

      const place = (r, frac) => { r.x = X0 + frac * len; };
      const tf = this.started ? Math.min(1, t / this.turtleTime) : 0;
      place(this.turtle, tf);
      this.turtle.y = GROUND + 60 - (tf < 1 && this.started ? Math.abs(Math.sin(t * 5)) * 4 : 0);
      let gf = 0;
      if (this.ghost) { gf = this.started ? this.ghostAt(t) : 0; place(this.ghost, gf); this.ghost.y = GROUND - 30 - (gf < 1 && this.started ? Math.abs(Math.sin(t * 14)) * 18 : 0); }
      [this.ghost, this.hare].forEach(r => { if (r) { r.tag.x = r.x; r.tag.y = r.y - r.height + 4; } });
      this.turtle.tag.x = this.turtle.x; this.turtle.tag.y = this.turtle.y + 18;

      const mini = (k, f) => { if (this.mini[k]) this.mini[k].x = W / 2 - 300 + f * 600; };
      mini('turtle', tf); mini('ghost', gf); mini('hare', Math.min(1, (this.hare.x - X0) / len));
    }
  }

  // ---------- start: najpierw czcionka (także polskie litery), potem gra ----------
  const fontsReady = document.fonts ? Promise.all([document.fonts.load(`800 40px ${FONT}`), document.fonts.load(`700 40px ${FONT}`, 'ąęż')]).catch(() => {}) : Promise.resolve();
  fontsReady.then(() => {
    document.getElementById('loading').remove();
    window.zajacGame = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#bfe9ff',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [Menu, Race],
    });
  });
})();
