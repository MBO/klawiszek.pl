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
 */
window.KLAWISZEK_GAMES = [
  { id: 'zolwik', name: 'Żółwik Klawiszek', icon: '🐢', page: 'zolwik.html', ready: true, home: true,
    desc: 'Spokojnie, we własnym tempie: słowa, liczby i naklejki.' },
  { id: 'zajac', name: 'Zając Klawiszek', icon: '🐇', page: 'zajac.html', ready: true, keyboard: true,
    desc: 'Szybciej! Wyścigi i skoki dla tych, co znają już klawiaturę.' },
];
