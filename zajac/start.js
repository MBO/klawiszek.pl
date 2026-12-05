/*
 * Start Zająca: najpierw czcionka (także polskie litery), potem gra z menu i scenami wszystkich trybów.
 * Ten plik ładuje się jako ostatni, po plikach trybów.
 */
(() => {
  const Z = window.Zajac;
  const fonts = document.fonts
    ? Promise.all([document.fonts.load(`800 40px ${Z.FONT}`), document.fonts.load(`700 40px ${Z.FONT}`, 'ąęż')]).catch(() => {})
    : Promise.resolve();
  fonts.then(() => {
    document.getElementById('loading').remove();
    // ostrość: ile pikseli ekranu wypada na piksel gry (miejsce na stronie × gęstość ekranu),
    // co 0,25, od 1 do 2 – więcej już nie widać, a słabszy komputer by zwolnił
    const box = document.getElementById('game');
    const fit = Math.min((box.clientWidth || innerWidth) / Z.W, (box.clientHeight || innerHeight) / Z.H);
    Z.S = Phaser.Math.Clamp(Math.ceil(fit * (window.devicePixelRatio || 1) * 4) / 4, 1, 2);
    Z.game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: Z.W * Z.S, height: Z.H * Z.S, backgroundColor: '#bfe9ff',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [Z.Menu, Z.Levels, ...Z.modes.map(m => m.scene)],
    });
  });
})();
