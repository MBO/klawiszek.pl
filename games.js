/*
 * Lista gier na klawiszek.pl. Strona główna rysuje z niej kafelki, więc nowa gra to jeden wpis tutaj
 * (i jej strona). Każda gra ma własną stronę i sama wybiera, czego używa (zwykły HTML, Phaser, …);
 * wspólne są tylko zapis (klawiszek.js), słowa (words.js) i klawiatura (keys.js).
 *   id    – klucz w zapisie: games.<id>
 *   page  – strona gry
 *   ready – false: kafelek „wkrótce”, bez linku
 */
window.KLAWISZEK_GAMES = [
  { id: 'zolwik', name: 'Żółwik Klawiszek', icon: '🐢', page: 'zolwik.html', ready: true,
    desc: 'Spokojnie, we własnym tempie: słowa, liczby i naklejki.' },
  { id: 'zajac', name: 'Zając Klawiszek', icon: '🐇', page: 'zajac.html', ready: true,
    desc: 'Szybciej! Wyścigi i skoki dla tych, co znają już klawiaturę.' },
];
