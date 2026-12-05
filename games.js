/*
 * Lista gier na klawiszek.pl. Nowa gra to jeden wpis tutaj (i jej strona): pokaże się sama
 * w „Inne gry” u Żółwika i na stronie głównej. Każda gra ma własną stronę i sama wybiera, czego używa
 * (zwykły HTML, Phaser, …); wspólne są tylko zapis (klawiszek.js), słowa (words.js) i klawiatura (keys.js).
 *   id    – klucz w zapisie: games.<id>
 *   page  – strona gry
 *   home  – gra, od której wszyscy zaczynają (Żółwik); nie ma jej wśród „innych gier”
 *   ready – false: kafelek „wkrótce”, bez linku
 *   keyboard – gra potrzebuje prawdziwej klawiatury (nie ma klawiatury na ekranie); kafelek to mówi,
 *              ale niczego nie blokuje – do tabletu czy telefonu można podłączyć klawiaturę
 *   preview  – gra jeszcze w testach: nie ma jej na żadnej liście, chyba że ta przeglądarka ma
 *              włączony podgląd. Włączenie: dowolna strona z ?podglad (np. zolwik.html?podglad),
 *              wyłączenie: ?podglad=0. Zapamiętuje się w tej przeglądarce (localStorage).
 *              Strona gry działa dla każdego, kto zna adres – podgląd tylko jej nie pokazuje.
 *              To samo działa dla trybów w grze: Zajac.addMode({ …, preview: true }) – patrz zajac/common.js.
 */
window.KLAWISZEK_GAMES = [
  { id: 'zolwik', name: 'Żółwik Klawiszek', icon: '🐢', page: 'zolwik.html', ready: true, home: true,
    desc: 'Spokojnie, we własnym tempie: słowa, liczby i naklejki.' },
  { id: 'zajac', name: 'Zając Klawiszek', icon: '🐇', page: 'zajac.html', ready: true, keyboard: true,
    desc: 'Szybciej! Wyścigi i skoki dla tych, co znają już klawiaturę.' },
];

// podgląd gier w testach: bez niego gry z preview znikają z listy
(() => {
  const KEY = 'klawiszek.podglad';
  let on = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('podglad')) {
      if (q.get('podglad') === '0') localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1');
    }
    on = localStorage.getItem(KEY) === '1';
  } catch (e) { /* bez localStorage – bez podglądu */ }
  window.KLAWISZEK_PREVIEW = on;
  if (!on) window.KLAWISZEK_GAMES = window.KLAWISZEK_GAMES.filter(g => !g.preview);
})();
