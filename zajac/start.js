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
    Z.game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: Z.W, height: Z.H, backgroundColor: '#bfe9ff',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [Z.Menu, ...Z.modes.map(m => m.scene)],
    });
  });
})();
