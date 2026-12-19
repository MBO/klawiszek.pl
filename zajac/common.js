/*
 * Zając – wspólne części wszystkich trybów (Phaser 3): zapis, dźwięki, słowa, rysunki, przyciski,
 * odliczanie i tablica wyników.
 *
 * Nowy tryb to jeden plik z klasą sceny Phasera i wywołaniem:
 *   Zajac.addMode({ id: 'race', name: 'Wyścig', icon: '🏁', desc: '…', scene: RaceScene })
 * Menu (menu.js) samo pokaże go jako kafelek, a start.js doda jego scenę do gry.
 * Tryb w testach: addMode({ …, preview: true }) – widać go tylko przy włączonym podglądzie (?podglad).
 *
 * Zapis (klawiszek.js): games.zajac = { players: { id: { cat, polish, modes: { <id trybu>: { best, runs, … } } } } }
 */
(() => {
  const Z = window.Zajac = {
    W: 1280, H: 720, GROUND: 600, SIGN_MID: 86,
    FONT: '"Baloo 2", "Comic Sans MS", sans-serif',
    INK: '#33415c', MUTED: '#7a8699', GOOD: '#2a8f5a', BAD: '#ff6b6b',
    // emoji zająca i żółwia w Windows patrzą w lewo – odwracamy, żeby biegły w prawo
    FACE: -1,
    CATS: ['animals', 'food', 'world', 'cars'],
    modes: [],
    // tryb z preview: true jest jeszcze w testach – jest w menu tylko przy włączonym podglądzie (?podglad, games.js)
    addMode(def) { if (!def.preview || window.KLAWISZEK_PREVIEW) this.modes.push(def); },
  };
  const { W, H, GROUND, FONT, INK } = Z;
  const Keys = window.KlawiszekKeys;

  // ---------- ostrość na dużych i gęstych ekranach ----------
  // Gra „myśli” w W×H (1280×720), ale płótno ma S razy więcej pikseli (start.js wybiera S z miejsca
  // na ekranie i gęstości pikseli). Kamera powiększa świat S razy, napisy i emoji rysują się w S razy
  // większej rozdzielczości, a obrazki z makeTextures są rysowane S razy większe i pomniejszane.
  // Tryby piszą dalej w 1280×720; z kamery korzystają tylko przez Z.camera.
  Z.S = 1;
  const addText = Phaser.GameObjects.GameObjectFactory.prototype.text;
  Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, text, style) {
    return addText.call(this, x, y, text, Object.assign({ resolution: Z.S }, style));
  };
  // ---------- cały ekran: bezpieczny prostokąt i ramka wokół niego ----------
  // Tryby rysują w 1280×720 (W×H) – to „bezpieczny prostokąt”, zawsze cały widoczny: na środku
  // w poziomie, oparty o dół ekranu. Gra jest jednak tak duża jak miejsce na stronie (GW×GH, ramka):
  // ekran szerszy niż 16:9 dostaje więcej krajobrazu po bokach (OX z każdej strony), wyższy – więcej
  // nieba nad grą (OY). Proporcje ograniczone do 2,6:1 i 1:2,5 – dalej zostają wąskie pasy.
  // Bez klawiatury na ekranie gra stoi w połowie wysokości: połowa zapasu to niebo nad nią (T),
  // połowa – ziemia pod trawą (B). Menu i gry są wtedy w tym samym miejscu, nic nie skacze.
  // Z klawiaturą na ekranie gra stoi tuż nad nią (B = 0) – słowo blisko palców.
  // Dwie kamery: świat (cały ekran, przesunięty o −OX, −T) i nakładka – wszystko przypięte do ekranu
  // (setScrollFactor(0): napisy, przyciski, karty, tablice) w samym bezpiecznym prostokącie. Co którą
  // kamerą, ustala się samo przed każdą klatką; tło przypięte do ekranu (niebo, wzgórza) ma zBack
  // i idzie ze światem, żeby wypełniło też ramkę.
  const ASPECT_MIN = 0.4, ASPECT_MAX = 2.6;
  Z.view = () => {
    const box = document.getElementById('game');
    const a = Phaser.Math.Clamp((box.clientWidth || innerWidth) / (box.clientHeight || innerHeight), ASPECT_MIN, ASPECT_MAX);
    const GW = a >= W / H ? Math.round(H * a) : W, GH = a >= W / H ? H : Math.round(W / a);
    return { GW, GH, OX: (GW - W) / 2, OY: GH - H };
  };
  Z.frame = null;   // ramka, w której gra teraz jest
  // ramka sceny: ustalana raz, na początku sceny (w czasie gry się nie zmienia – patrz Z.refit)
  function frameFor(scene) {
    if (scene.frame) return scene.frame;
    if (Z.kb && Z.kb.settle) Z.kb.settle();   // klawiatura na ekranie już schowana albo pokazana
    const f = scene.frame = Z.view(), S = Z.S;
    f.B = Z.kb && Z.kb.shown ? 0 : Math.round(f.OY / 2); f.T = f.OY - f.B;
    if (!Z.frame || f.GW !== Z.frame.GW || f.GH !== Z.frame.GH) scene.scale.setGameSize(Math.round(f.GW * S), Math.round(f.GH * S));
    Z.frame = f;
    scene.cameras.main.setSize(Math.round(f.GW * S), Math.round(f.GH * S));
    const ui = scene.ui = scene.cameras.add(f.OX * S, f.T * S, W * S, H * S).setOrigin(0, 0).setZoom(S);
    const split = () => {
      const world = scene.cameras.main.id, over = ui.id;
      scene.children.list.forEach(o => { o.cameraFilter = o.scrollFactorX === 0 && !o.zBack ? world : over; });
    };
    scene.events.on('postupdate', split);
    scene.events.once('shutdown', () => { scene.events.off('postupdate', split); scene.cameras.remove(ui); scene.frame = scene.ui = null; });
    return f;
  }
  // Kamera świata powiększa od lewego górnego rogu. Phaser liczy granice i śledzenie tak, jakby
  // powiększał od środka – stąd poprawki o (S − 1) · pół ramki; do tego przesunięcie o ramkę (OX, T).
  //   width  – szerokość świata (granice kamery); bez niej kamera stoi w miejscu
  //   follow – kogo śledzić; offsetX jak w startFollow przy zwykłej kamerze (ujemne: postać bardziej z lewej)
  Z.camera = (scene, { width, follow, lerp = 0.12, offsetX = 0 } = {}) => {
    const { GW, GH, OX, T } = frameFor(scene), cam = scene.cameras.main, S = Z.S;
    cam.setOrigin(0, 0).setZoom(S).setScroll(-OX, -T);
    if (width) cam.setBounds((S - 1) * GW / 2 - OX, (S - 1) * GH / 2 - T, width + 2 * OX, GH);
    if (follow) cam.startFollow(follow, true, lerp, lerp, offsetX + W / 2 + OX, 0);
    return cam;
  };
  // Inny rozmiar miejsca (obrót, okno, klawiatura na ekranie): menu i wybór od razu układają się na nowo,
  // a gra dokańcza się w swojej ramce (Phaser ją dopasowuje z pasami) – nowa ramka od następnego ekranu.
  Z.refit = () => {
    if (!Z.game || !Z.frame) return;
    const v = Z.view();
    if (v.GW === Z.frame.GW && v.GH === Z.frame.GH) return;
    Z.game.scene.getScenes(true).forEach(s => {
      if (s.sys.settings.key === 'menu' || s.sys.settings.key === 'levels') s.scene.restart(s.sys.settings.data);
    });
  };
  let refitTimer = 0;
  addEventListener('resize', () => { clearTimeout(refitTimer); refitTimer = setTimeout(Z.refit, 250); });
  // obrazek z makeTextures we właściwym rozmiarze
  Z.image = (scene, x, y, key) => scene.add.image(x, y, key).setScale(1 / Z.S);

  // ---------- zapis ----------
  const K = window.Klawiszek;
  let guest = null;   // gość: wyniki tylko do zamknięcia strony
  Z.player = () => {
    const s = K.load();
    const p = s.players[s.current];
    const g = (s.games.zajac && s.games.zajac.players) || {};
    const me = Object.assign({ cat: 'animals', polish: false, modes: {} }, p ? g[s.current] : guest);
    return { name: p ? p.name : null, avatar: p ? p.avatar : '🙂', me };
  };
  // podpis zająca w grze: zwierzątko i imię gracza (jak w Żółwiku), gość – po prostu „Ty”
  Z.who = () => {
    const { name, avatar } = Z.player();
    if (!name) return { label: 'Ty', icon: '🐇' };
    return { label: `${avatar} ${name.length > 12 ? name.slice(0, 11) + '…' : name}`, icon: avatar };
  };
  Z.save = me => {
    const s = K.load();
    if (!s.players[s.current]) { guest = me; return; }
    s.games.zajac = Object.assign({ players: {} }, s.games.zajac);
    s.games.zajac.players[s.current] = me;
    K.save(s);
  };
  // dane jednego trybu, np. rekord
  Z.modeData = (me, id) => (me.modes[id] = Object.assign({ runs: 0, best: null }, me.modes[id]));

  // ---------- klawiatura: wspólne zasady z keys.js ----------
  // znak z naciśnięcia albo null; wielkość liter nie ma tu znaczenia
  Z.typed = e => Keys.typed(e);
  Z.same = (want, key) => Keys.matches(want, key, false);

  // ---------- dźwięki (bez plików) ----------
  Z.Sfx = (() => {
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
      jump: () => { tone(400, 0.12, 'sine', 0.06); tone(700, 0.12, 'sine', 0.05, 0.06); },
      bad: () => tone(150, 0.2, 'square', 0.035),
      bump: () => tone(90, 0.3, 'sawtooth', 0.05),
      up: () => [523, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.07, i * 0.07)),
      count: () => tone(440, 0.15, 'sine', 0.08),
      go: () => tone(880, 0.35, 'sine', 0.08),
      win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, i * 0.1)),
      // wspólny kontekst dla trybów z własnym instrumentem (pianino); null, gdy dźwięk wyłączony
      ctx() {
        if (!on) return null;
        try {
          ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
          if (ctx.state === 'suspended') ctx.resume();
          return ctx;
        } catch (e) { return null; }
      },
      toggle() { on = !on; return on; },
      get on() { return on; },
    };
  })();

  // ---------- słowa ----------
  Z.pickWords = (catId, polish, target, maxLen = 7) => {
    const cat = window.CATEGORIES.find(c => c.id === catId) || window.CATEGORIES[0];
    const pool = cat.items
      .map(it => Array.isArray(it) ? { w: it[0], e: it[2] } : { w: it.pl, e: it.e })
      .filter(x => x.w && x.e && x.w.length >= 3 && x.w.length <= maxLen && !/\s/.test(x.w) && (polish || !Keys.HAS_DIACRITIC.test(x.w)));
    Phaser.Utils.Array.Shuffle(pool);
    const out = [];
    let n = 0;
    for (const x of pool) { if (n >= target) break; out.push(x); n += x.w.length; }
    return out;
  };
  Z.secs = t => t.toFixed(1).replace('.', ',') + ' s';

  // Wybór w trybach ze słowami (Wyścig, Skoki): karta na kategorię, pod kartami P – polskie litery.
  // Tryb podaje w addMode levels: { title, cards(me), current(me), start(me, id) → opcje sceny, option? }
  Z.wordLevels = {
    title: 'Wybierz słowa',
    cards: () => Z.CATS.map(id => {
      const c = window.CATEGORIES.find(c => c.id === id);
      const ex = c.items.map(it => (Array.isArray(it) ? it[0] : it.pl)).filter(w => !/\s/.test(w) && !Keys.HAS_DIACRITIC.test(w)).slice(0, 3);
      return { id, icon: c.icon, title: c.name, lines: [`np. ${ex.join(', ')}…`] };
    }),
    current: me => me.cat,
    start: (me, id) => { me.cat = id; return { cat: id, polish: me.polish }; },
    option: {
      key: 'p',
      label: me => (me.polish ? '✅ z polskimi literami (ą ę ż)' : '⬜ bez polskich liter') + (Z.kb.on ? '' : '  ·  P'),
      toggle: me => { me.polish = !me.polish; },
    },
  };

  // ---------- obrazki rysowane w kodzie ----------
  Z.makeTextures = scene => {
    if (scene.textures.exists('ground')) return;
    // rysujemy w 1280×720, ale tekstura ma S razy więcej pikseli (Z.image i scenery pomniejszają z powrotem)
    const S = Z.S, g = scene.make.graphics({ add: false }).setScale(S);
    const generate = g.generateTexture.bind(g);
    g.generateTexture = (key, w, h) => generate(key, Math.ceil(w * S), Math.ceil(h * S));
    // wzgórza: koła zawinięte na brzegach, żeby pas się powtarzał bez szwu
    const hills = (key, color, w, h, bumps) => {
      g.clear(); g.fillStyle(color, 1);
      bumps.forEach(([x, r]) => [-w, 0, w].forEach(dx => g.fillCircle(x + dx, h + r * 0.35, r)));
      g.fillRect(0, h - 4, w, 4);
      g.generateTexture(key, w, h);
    };
    hills('hillsFar', 0xa8e6b4, 1024, 260, [[80, 230], [420, 280], [760, 210], [980, 250]]);
    hills('hillsNear', 0x6fcf87, 1024, 200, [[150, 170], [480, 140], [700, 190], [960, 150]]);
    g.clear();
    [[90, 1], [330, 0.8], [520, 1.15], [800, 0.9]].forEach(([x, s]) => {
      g.fillStyle(0x8b5a2b, 1); g.fillRect(x - 8 * s, 200 - 70 * s, 16 * s, 70 * s);
      g.fillStyle(0x3bb273, 1); g.fillCircle(x, 200 - 95 * s, 48 * s); g.fillCircle(x - 30 * s, 200 - 70 * s, 34 * s); g.fillCircle(x + 30 * s, 200 - 70 * s, 34 * s);
    });
    g.generateTexture('trees', 1024, 200);
    g.clear(); g.fillStyle(0xffffff, 0.95);
    [[140, 70, 1], [520, 50, 0.7], [820, 95, 1.2]].forEach(([x, y, s]) => {
      g.fillEllipse(x, y, 140 * s, 50 * s); g.fillEllipse(x - 40 * s, y + 8 * s, 90 * s, 40 * s); g.fillEllipse(x + 45 * s, y + 10 * s, 100 * s, 38 * s);
    });
    g.generateTexture('clouds', 1024, 160);
    g.clear();
    g.fillStyle(0xe0a96d, 1); g.fillRect(0, 0, 256, 140);
    g.fillStyle(0xc98a4b, 1); [[30, 60], [110, 95], [190, 50], [230, 110], [70, 120]].forEach(([x, y]) => g.fillEllipse(x, y, 22, 10));
    g.fillStyle(0x3bb273, 1); g.fillRect(0, 0, 256, 22);
    for (let x = 0; x < 256; x += 16) g.fillTriangle(x, 22, x + 8, 32, x + 16, 22);
    g.generateTexture('ground', 256, 140);
    g.clear();   // ziemia pod trawą, gdy gra stoi w połowie wysokiego ekranu
    g.fillStyle(0xe0a96d, 1); g.fillRect(0, 0, 256, 140);
    g.fillStyle(0xc98a4b, 1); [[50, 25], [150, 70], [215, 20], [95, 115], [240, 95]].forEach(([x, y]) => g.fillEllipse(x, y, 22, 10));
    g.generateTexture('soil', 256, 140);
    g.clear();
    g.fillStyle(0x8b5a2b, 1); g.fillRect(52, 60, 12, 70);
    g.fillStyle(0xf4d19b, 1); g.fillRoundedRect(4, 4, 108, 72, 14);
    g.lineStyle(5, 0x8b5a2b, 1); g.strokeRoundedRect(4, 4, 108, 72, 14);
    g.generateTexture('sign', 116, 130);   // postawiona na GROUND + 4: środek deski SIGN_MID px nad trawą
    g.clear();
    g.fillStyle(0x6b4a2b, 1); g.fillRect(0, 0, 10, 200);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { g.fillStyle((r + c) % 2 ? 0x33415c : 0xffffff, 1); g.fillRect(10 + c * 14, 6 + r * 14, 14, 14); }
    g.generateTexture('flag', 110, 200);
    // płotek: dwa słupki i dwie biało-czerwone belki
    g.clear();
    g.fillStyle(0x8b5a2b, 1); g.fillRect(6, 10, 10, 70); g.fillRect(74, 10, 10, 70);
    [14, 42].forEach(y => { for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? 0xff6b6b : 0xffffff, 1); g.fillRect(i * 22.5, y, 22.5, 14); } });
    g.lineStyle(2, 0x8b5a2b, 1); g.strokeRect(0, 14, 90, 14); g.strokeRect(0, 42, 90, 14);
    g.generateTexture('hurdle', 90, 80);
    // kropka dla cząsteczek: zwykłej wielkości (ich rozmiar ustawiają same emitery)
    g.setScale(1);
    g.clear(); g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, 8); generate('dot', 16, 16);
    g.destroy();
  };

  // niebo, słońce, wzgórza – wspólne dla wszystkich scen
  // Rysowane na całą ramkę (GW×GH): niebo, wzgórza i trawa sięgają brzegów ekranu, a wyżej nad grą
  // płyną kolejne chmury. Słońce zostaje w rogu bezpiecznego prostokąta.
  Z.scenery = scene => {
    Z.makeTextures(scene);
    const { GW, GH, OX, T, B } = frameFor(scene);
    const back = o => { o.zBack = true; return o.setScrollFactor(0); };
    const sky = back(scene.add.graphics()).setDepth(-20);
    sky.fillGradientStyle(0x7fd1ff, 0x7fd1ff, 0xe8f7ff, 0xe8f7ff, 1); sky.fillRect(0, 0, GW, GH);
    back(scene.add.circle(1060 + OX, 120 + T, 60, 0xffe066)).setDepth(-19);
    const layer = (key, y, f, depth, dx = 0, h = scene.textures.get(key).getSourceImage().height / Z.S) => {
      const t = back(scene.add.tileSprite(0, y + T, GW, h, key))
        .setOrigin(0, 1).setDepth(depth).setTileScale(1 / Z.S);
      t.f = f; t.dx = dx; return t;
    };
    const layers = [
      layer('clouds', 260, 0.1, -18), layer('hillsFar', GROUND + 10, 0.2, -17),
      layer('hillsNear', GROUND + 10, 0.4, -16), layer('trees', GROUND + 6, 0.65, -15),
      layer('ground', H + 20, 1, -5),
    ];
    if (B > 20) {
      layers.push(layer('soil', H + B + 1, 1, -5, 0, B - 19));
      const deep = back(scene.add.graphics()).setDepth(-4.9);   // głębiej ciemniej
      deep.fillGradientStyle(0x6b3f1d, 0x6b3f1d, 0x6b3f1d, 0x6b3f1d, 0, 0, 0.45, 0.45);
      deep.fillRect(0, H + T + 20, GW, B - 20);
    }
    // wyższe niebo: co 420 px jeszcze jeden pas chmur – przesunięty (nie jedna nad drugą) i coraz bledszy
    for (let y = 260 - 420, k = 1; y + T > 80; y -= 420, k++) layers.push(layer('clouds', y, 0.1, -18, k * 437).setAlpha(Math.max(0.35, 0.8 - 0.15 * k)));
    // przesuwa warstwy za kamerą (dalsze wolniej); chmury płyną same.
    // tilePositionX liczy się w pikselach tekstury, a te są S razy gęstsze – stąd × Z.S
    return () => layers.forEach(l => { l.tilePositionX = (scene.cameras.main.scrollX * l.f + l.dx + (l.f === 0.1 ? scene.time.now * 0.01 : 0)) * Z.S; });
  };

  // emoji jako postać (zając, żółw). Pod obrazkiem emoji jest pusty pas (różny w każdym systemie),
  // więc mierzymy, gdzie naprawdę kończą się łapy: y to linia łap, a te stoją SINK px w trawie.
  const SINK = 14;
  Z.emoji = (scene, x, y, e, size) => {
    const t = scene.add.text(x, y, e, { fontSize: size }).setPadding(12, Math.round(size * 0.3), 12, 12).setScale(Z.FACE, 1);
    const c = t.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let top = -1, bottom = -1;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const row = Math.floor((i >> 2) / c.width); if (top < 0) top = row; bottom = row; }
    if (bottom < 0) { top = 0; bottom = c.height - 1; }   // nic nie widać (brak emoji?) – cały prostokąt
    // płótno napisu ma Z.S razy więcej pikseli niż gra
    const r = t.style.resolution || 1;
    t.setOrigin(0.5, Math.min(1, (bottom + 1 - SINK * r) / c.height));
    t.tall = (bottom - top + 1) / r - SINK;   // od linii łap do czubka uszu (w pikselach gry)
    return t;
  };
  // emoji jako obrazek na tabliczce: środek tego, co naprawdę narysowane, trafia w (x, y)
  Z.icon = (scene, x, y, e, size) => {
    const t = scene.add.text(x, y, e, { fontSize: size }).setPadding(8, Math.round(size * 0.3), 8, 8);
    const c = t.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let top = -1, bottom = -1, left = c.width, right = -1;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) {
      const p = i >> 2, row = Math.floor(p / c.width), col = p % c.width;
      if (top < 0) top = row; bottom = row; left = Math.min(left, col); right = Math.max(right, col);
    }
    if (bottom < 0) t.setOrigin(0.5);
    else t.setOrigin((left + right + 1) / 2 / c.width, (top + bottom + 1) / 2 / c.height);
    return t;
  };
  Z.text = (scene, x, y, s, size, opts = {}) => scene.add.text(x, y, s, Object.assign({ fontFamily: FONT, fontSize: size, fontStyle: '700', color: INK, align: 'center' }, opts)).setOrigin(0.5).setPadding(8);

  // zaokrąglony przycisk; klik albo klawisz
  Z.button = (scene, x, y, w, h, label, onClick, opts = {}) => {
    const c = scene.add.container(x, y).setScrollFactor(0).setDepth(opts.depth || 50);
    const bg = scene.add.graphics();
    const draw = sel => {
      bg.clear();
      bg.fillStyle(0x000000, 0.12); bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 18);
      bg.fillStyle(sel ? (opts.selColor || 0x3bb273) : (opts.color || 0xffffff), 1); bg.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    };
    draw(opts.selected);
    const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: opts.size || 30, fontStyle: '700', color: opts.selected ? '#fff' : INK, align: 'center', lineSpacing: -6 }).setOrigin(0.5).setPadding(6);
    c.add([bg, t]);
    c.setSize(w, h).setInteractive({ useHandCursor: true })
      .on('pointerover', () => scene.tweens.add({ targets: c, scale: 1.05, duration: 100 }))
      .on('pointerout', () => scene.tweens.add({ targets: c, scale: 1, duration: 100 }))
      .on('pointerdown', onClick);
    c.select = sel => { draw(sel); t.setColor(sel ? '#fff' : INK); };
    c.label = t;
    return c;
  };

  // 3, 2, 1, Start!
  Z.countdown = (scene, onGo) => {
    const big = scene.add.text(W / 2, H / 2, '', { fontFamily: FONT, fontSize: 160, fontStyle: '800', color: '#ffffff', stroke: INK, strokeThickness: 12 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(60).setPadding(20);
    ['3', '2', '1', 'Start!'].forEach((s, i) => scene.time.delayedCall(i * 700 + 300, () => {
      big.setText(s).setScale(1.6).setAlpha(1);
      scene.tweens.add({ targets: big, scale: 1, duration: 300, ease: 'Back.easeOut' });
      if (i < 3) { Z.Sfx.count(); return; }
      Z.Sfx.go(); onGo();
      scene.tweens.add({ targets: big, alpha: 0, delay: 300, duration: 300 });
    }));
  };

  // Przed startem: „naciśnij spację”. Dziecko kładzie palce na klawiszach i zaczyna, kiedy chce,
  // a spacja przy okazji pokazuje, gdzie jest. Na tablecie (klawiatura na ekranie ma same litery)
  // dotyka się tabliczki. Dotknięcie albo kliknięcie tabliczki zawsze też zaczyna.
  Z.ready = (scene, onGo) => {
    const fix = o => o.setScrollFactor(0).setDepth(65);
    const space = !Z.kb.on;
    const box = fix(scene.add.container(W / 2, H / 2 + 10));
    const bg = scene.add.graphics();
    const h = 190;
    bg.fillStyle(0x000000, 0.15); bg.fillRoundedRect(-330, -h / 2 + 8, 660, h, 30);
    bg.fillStyle(0xffffff, 1); bg.fillRoundedRect(-330, -h / 2, 660, h, 30);
    const parts = [
      Z.text(scene, 0, -45, space ? 'Gotowe? Naciśnij spację' : 'Gotowe? Dotknij tutaj 👆', 44, { fontStyle: '800' }),
      Z.text(scene, 0, 20, Z.kb.on ? 'Zaczynamy, kiedy chcesz 🙂' : 'Połóż palce na klawiszach – zaczynamy, kiedy chcesz 🙂', 22, { color: Z.MUTED, fontStyle: '400' }),
    ];
    box.add([bg, ...parts]);
    scene.tweens.add({ targets: parts[0], scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const go = () => {
      window.removeEventListener('keydown', onKey);
      box.destroy();
      Z.kb.clear();
      Z.countdown(scene, onGo);
    };
    const onKey = e => {
      if (e.key !== ' ' || e.repeat) return;
      e.preventDefault();
      go();
    };
    box.setSize(660, h).setInteractive({ useHandCursor: true }).once('pointerdown', go);
    window.addEventListener('keydown', onKey);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
  };

  // z gry wracamy do wyboru w tej grze (słowa, piosenki), nie do głównego menu – tam jest Esc z wyboru
  Z.back = scene => scene.scene.start('levels', { mode: scene.scene.key });
  // wyjście w czasie gry: przycisk w rogu, dla tych, którzy nie wiedzą o Esc
  Z.exitButton = scene => Z.button(scene, 105, H - 42, 180, 52, Z.kb.on ? '← Wróć' : '← Wróć (Esc)', () => Z.back(scene), { size: 20, depth: 45 });

  // Karta w menu i w wyborze: duży obrazek, tytuł, linijki pod spodem. select(true) – obwódka, lekko większa.
  Z.card = (scene, x, y, w, h, { icon, title, lines = [] }, onClick) => {
    const c = scene.add.container(x, y).setScrollFactor(0).setDepth(30);
    const bg = scene.add.graphics();
    const draw = sel => {
      bg.clear();
      bg.fillStyle(0x000000, 0.12); bg.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 26);
      bg.fillStyle(0xffffff, 1); bg.fillRoundedRect(-w / 2, -h / 2, w, h, 26);
      if (sel) { bg.lineStyle(6, 0xffbf69, 1); bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 26); }
    };
    draw(false);
    const top = -h / 2 + 24;
    const pic = Z.icon(scene, 0, top + 52, icon, 76);
    const name = Z.text(scene, 0, top + 128, title, 30, { fontStyle: '800', wordWrap: { width: w - 30 } });
    const more = lines.map((s, i) => Z.text(scene, 0, top + 178 + i * 34, s, 22, i ? { color: Z.MUTED, fontStyle: '400' } : { fontStyle: '400' }));
    c.add([bg, pic, name, ...more]);
    c.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerdown', onClick);
    c.select = sel => { draw(sel); return c; };
    return c;
  };

  // tablica na mecie: tytuł, gwiazdki, linijki tekstu; Enter – jeszcze raz, Esc – menu
  // ⭐ Dokładnie – wspólna dla trybów: najwyżej 10% złych klawiszy. Pomyłka się zdarza także
  // dorosłym; znaleźć po niej właściwy klawisz to też umiejętność, więc kilka pomyłek nie zabiera gwiazdki.
  Z.median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  Z.ACCURACY = 0.10;
  Z.accurate = (good, bad) => bad <= Z.ACCURACY * (good + bad);

  // stars: [{ label, got }] – każda gwiazdka za jedną konkretną rzecz, podpisana. Zdobyta świeci,
  // niezdobyta jest blada, z tym samym podpisem i bez komentarza: tablica mówi, co się udało,
  // a nie, co poprawić. lines: co się wydarzyło (czas, Żółwik) – też bez rad.
  Z.results = (scene, { title, stars, lines }) => {
    const fix = o => o.setScrollFactor(0).setDepth(70);
    const box = fix(scene.add.container(W / 2, H / 2 + 20));
    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.15); bg.fillRoundedRect(-330, -200, 660, 420, 30);
    bg.fillStyle(0xffffff, 1); bg.fillRoundedRect(-330, -210, 660, 420, 30);
    const slots = stars.flatMap((s, i) => {
      const x = (i - (stars.length - 1) / 2) * 190;
      const star = Z.text(scene, x, -88, '⭐', 54).setAlpha(s.got ? 1 : 0.22);
      if (s.got) scene.tweens.add({ targets: star, scale: { from: 0.3, to: 1 }, delay: 300 + i * 220, duration: 400, ease: 'Back.easeOut' });
      return [star, Z.text(scene, x, -38, s.label, 22, s.got ? {} : { color: '#b8c2d1', fontStyle: '400' })];
    });
    const sizes = [30, 24];
    box.add([bg, Z.text(scene, 0, -160, title, 52, { fontStyle: '800' }), ...slots,
      ...lines.map((s, i) => Z.text(scene, 0, 20 + i * 48, s, sizes[i] || 22, i ? { color: Z.MUTED, fontStyle: '400' } : {}))]);
    box.setScale(0.6).setAlpha(0);
    scene.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 350, ease: 'Back.easeOut' });
    const again = Z.button(scene, W / 2 - 130, H / 2 + 160, 230, 64, Z.kb.on ? 'Jeszcze raz' : 'Jeszcze raz ⏎', () => scene.scene.restart(scene.opts), { size: 26, selected: true, depth: 71 });
    const menu = Z.button(scene, W / 2 + 130, H / 2 + 160, 230, 64, Z.kb.on ? '← Wróć' : '← Wróć (Esc)', () => Z.back(scene), { size: 26, depth: 71 });
    [again, menu].forEach(b => { b.setAlpha(0); scene.tweens.add({ targets: b, alpha: 1, delay: 250, duration: 250 }); });
    scene.canRestart = true;
  };
  Z.confetti = (scene, x, y) => {
    const p = scene.add.particles(0, 0, 'dot', { speed: { min: 120, max: 320 }, scale: { start: 0.8, end: 0 }, lifespan: 700, tint: [0xffe066, 0xff9f1c, 0x8be09b, 0x7fd1ff], emitting: false, gravityY: 300 }).setDepth(6);
    return (n, px = x, py = y) => p.explode(n, px, py);
  };

  // klawiatura w scenie: zdejmowana sama, gdy scena się kończy.
  // Przytrzymany klawisz liczy się raz (bez powtarzania: pianino nie terkocze, a przytrzymana litera
  // nie robi serii pomyłek). Powtarzają się tylko strzałki – można nimi szybko przewijać karty.
  Z.listenKeys = (scene, handler) => {
    const onKey = e => {
      if (e.repeat && !e.key.startsWith('Arrow')) { e.preventDefault(); return; }
      handler(e);
    };
    window.addEventListener('keydown', onKey);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
  };
})();
