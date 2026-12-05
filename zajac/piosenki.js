/*
 * Piosenki do Pianina. Tylko utwory bez praw autorskich: ludowe, kolędy anonimowe, klasyka bez słów
 * (albo ze słowami ludowymi).
 *
 * Klawisze A S D F G H J K L zawsze idą w górę gamy durowej, od lewej do prawej. low mówi, od którego
 * stopnia gamy zaczyna się A: 0 – A to do (domyślnie), -3 – A to sol niżej (wtedy do jest na F).
 * Dzięki temu mieszczą się piosenki, które schodzą poniżej do; pod klawiszami widać nazwy nut tej piosenki.
 * Mieści się wszystko, co ma najwyżej 9 różnych stopni i żadnych krzyżyków ani bemoli spoza tonacji.
 *
 * Linijka: [klawisze, długości (1 = ćwierćnuta), sylaby]. Sylaba z „-” na końcu łączy się z następną,
 * „~” to spacja wewnątrz sylaby („w~pła-”). Bez sylab – pod nutami nazwy nut (do re mi).
 *
 * Kolędy: melodie z zapisów nutowych w polskiej Wikipedii (przeniesione do tej tonacji), słowa – zwrotka 1.
 */
window.Zajac.SHELVES = [
  { id: 'swieta', icon: '🎄', name: 'Święta' },
  { id: 'dzieci', icon: '🧸', name: 'Dla dzieci' },
  { id: 'klasyka', icon: '🎻', name: 'Klasyka' },
];

window.Zajac.SONGS = [
  // ---------- Święta ----------
  { id: 'wsrod', shelf: 'swieta', title: 'Wśród nocnej ciszy', icon: '⭐', low: -3, lines: [
    ['f g d f a h h j g h', '1 .5 .5 1 1 .5 .5 .5 .5 2', 'Wśród noc- nej ci- szy głos się roz- cho- dzi:'],
    ['f g d f a h h j g h', '1 .5 .5 1 1 .5 .5 .5 .5 2', 'wstań- cie, pa- ste- rze, Bóg się wam ro- dzi!'],
    ['f h f h j g d a', '.5 .5 .5 .5 .75 .25 .5 .5', 'Czym prę- dzej się wy- bie- raj- cie,'],
    ['f h f h j g d a', '.5 .5 .5 .5 .75 .25 .5 .5', 'do Bet- le- jem po- spie- szaj- cie'],
    ['f f g g f', '.5 .5 .5 .5 2', 'przy- wi- tać Pa- na.'],
  ] },
  { id: 'lulajze', shelf: 'swieta', title: 'Lulajże, Jezuniu', icon: '👶', lines: [
    ['d d d g f f s s f h g', '1 1 1 1 1 1 1 1 1 1 2', 'Lu- laj- że, Je- zu- niu, mo- ja pe- reł- ko,'],
    ['d d d g f f s g f f d', '1 1 1 1 1 1 1 1.5 .5 1 2', 'lu- laj, u- lu- bio- ne me pie- ści- deł- ko.'],
    ['g g k h h g f f h h g', '1 1 1 1 1.5 .5 1 1 1 1 2', 'Lu- laj- że, Je- zu- niu, lu- laj- że, lu- laj,'],
    ['d d d g f f s g f f d', '1 1 1 1 1.5 .5 1 1.5 .5 1 2', 'a ty go, Ma- tu- lu, w~pła- czu u- tu- laj.'],
  ] },
  { id: 'przybiezeli', shelf: 'swieta', title: 'Przybieżeli do Betlejem', icon: '🐑', low: -1, lines: [
    ['s a s d f d f g h j h', '.5 .5 .5 .5 .5 .5 .5 .5 1 1 2', 'Przy- bie- że- li do Bet- le- jem pa- ste- rze,'],
    ['s a s d f d f g h j h', '.5 .5 .5 .5 .5 .5 .5 .5 1 1 2', 'gra- jąc skocz- nie Dzie- ciąt- ecz- ku na li- rze.'],
    ['l h h j h g f g g g h g f d', '1 .5 .5 .5 .5 .5 .5 1 .5 .5 .5 .5 .5 .5', 'Chwa- ła na wy- so- ko- ści, chwa- ła na wy- so- ko- ści,'],
    ['f g h f d s', '1 1 2 1 1 2', 'a po- kój na zie- mi.'],
  ] },
  { id: 'gdysie', shelf: 'swieta', title: 'Gdy się Chrystus rodzi', icon: '🌟', lines: [
    ['g d k h h g', '1 1 1.5 .5 2 2', 'Gdy się Chry- stus ro- dzi'],
    ['d d f s s a', '1 1 1.5 .5 2 2', 'i na świat przy- cho- dzi,'],
    ['g d k h h g', '1 1 1.5 .5 2 2', 'ciem- na noc w~ja- sno- ści'],
    ['d d f s s a', '1 1 1.5 .5 2 2', 'pro- mie- ni- stej bro- dzi.'],
    ['s s d s f f g f', '1 1 1 1 1 1 1 1', 'A- nio- ło- wie się ra- du- ją,'],
    ['s s d s f f g f', '1 1 1 1 1 1 1 1', 'pod nie- bio- sy wy- śpie- wu- ją:'],
    ['g g g h h h j j j', '1.5 .5 2 1.5 .5 2 1.5 .5 2', 'Glo- ri- a, glo- ri- a, glo- ri- a'],
    ['h g h f d s a', '1 1 1 1 2 2 4', 'in ex- cel- sis De- e- o!'],
  ] },
  { id: 'dzisiaj', shelf: 'swieta', title: 'Dzisiaj w Betlejem', icon: '🌠', low: -3, lines: [
    ['f f a f g h h g h j', '1 .5 .5 .5 .5 1 .5 .5 .5 .5', 'Dzi- siaj w~Be- tle- jem, dzi- siaj w~Be- tle- jem'],
    ['k l k j h g', '.5 .5 1 1 1 2', 'we- so- ła no- wi- na,'],
    ['f f a f g h h g h j', '1 .5 .5 .5 .5 1 .5 .5 .5 .5', 'że Pan- na czy- sta, że Pan- na czy- sta'],
    ['k l k j h g', '.5 .5 1 1 1 2', 'po- ro- dzi- ła Sy- na.'],
  ] },
  { id: 'dzwonki', shelf: 'swieta', title: 'Dzwonią dzwonki sań', icon: '🛷', lines: [
    ['d d d d d d d g a s d', '1 1 2 1 1 2 1 1 1.5 .5 4'],
    ['f f f f f d d d d d s s d s g', '1 1 1.5 .5 1 1 1 .5 .5 1 1 1 1 2 2'],
    ['d d d d d d d g a s d', '1 1 2 1 1 2 1 1 1.5 .5 4'],
    ['f f f f f d d d d g g f s a', '1 1 1 1 1 1 1 .5 .5 1 1 1 1 4'],
  ] },

  // ---------- Dla dzieci ----------
  { id: 'kotek', shelf: 'dzieci', title: 'Wlazł kotek na płotek', icon: '🐱', lines: [
    ['g d d f s s a d g', '1 1 1 1 1 1 .5 .5 2', 'Wlazł ko- tek na pło- tek i mru- ga,'],
    ['g d d f s s a d a', '1 1 1 1 1 1 .5 .5 2', 'ład- na to pio- sen- ka nie- dłu- ga.'],
  ] },
  { id: 'kurki', shelf: 'dzieci', title: 'Były sobie kurki trzy', icon: '🐥', lines: [
    ['a a g g h h g', '1 1 1 1 1 1 2'],
    ['f f d d s s a', '1 1 1 1 1 1 2'],
    ['g g f f d d s s', '1 1 1 1 1 1 1 1'],
    ['g g f f d d s s', '1 1 1 1 1 1 1 1'],
    ['a a g g h h g', '1 1 1 1 1 1 2'],
    ['f f d d s s a', '1 1 1 1 1 1 2']
  ] },
  { id: 'janie', shelf: 'dzieci', title: 'Panie Janie', icon: '🔔', low: -3, lines: [
    ['f g h f f g h f', '1 1 1 1 1 1 1 1', 'Pa- nie Ja- nie, pa- nie Ja- nie,'],
    ['h j k h j k', '1 1 2 1 1 2', 'ra- no wstań, ra- no wstań,'],
    ['k l k j h f k l k j h f', '.5 .5 .5 .5 1 1 .5 .5 .5 .5 1 1', 'wszyst- kie dzwo- ny bi- ją, wszyst- kie dzwo- ny bi- ją,'],
    ['f a f f a f', '1 1 2 1 1 2', 'bim bam bom, bim bam bom!'],
  ] },
  { id: 'misie', shelf: 'dzieci', title: 'Jadą, jadą misie', icon: '🧸', low: -3, lines: [
    ['f f d f g a g k h g f', '1 1 1 1 2 2 2 2 1 1 2', 'Ja- dą, ja- dą mi- sie. Tra la la- la- la'],
    ['f f d f g a g k h g f', '1 1 1 1 2 2 2 2 1 1 2', 'Śmie- ją im się py- sie. Tra la la- la- la'],
    ['j h g j h g f d f g a f h k', '1 1 1 1 1 1 2 1 1 1 1 1 1 2', 'Przy- je- cha- ły do la- su, Na- ro- bi- ły ha- ła- su'],
    ['j h g j h g f d f g a h g f', '1 1 1 1 1 1 2 1 1 1 1 1 1 2', 'Przy- je- cha- ły do bo- ru, Na- ro- bi- ły ru- mo- ru'],
  ] },
  { id: 'baranek', shelf: 'dzieci', title: 'Owieczka Mary', icon: '🐑', lines: [
    ['d s a s d d d s s s d g g', '1 1 1 1 1 1 2 1 1 2 1 1 2'],
    ['d s a s d d d d s s d s a', '1 1 1 1 1 1 1 1 1 1 1 1 4'],
  ] },
  { id: 'niedzwiedz', shelf: 'dzieci', title: 'Stary niedźwiedź mocno śpi', icon: '🐻', lines: [
    ['a d d d f s a', '1 1 1 1 2 2 4', 'Sta- ry niedź- wiedź moc- no śpi.'],
    ['d g g g k h g', '1 1 1 1 2 2 4', 'Sta- ry niedź- wiedź moc- no śpi.'],
    ['k j k l k j', '1 1 1 1 3 1', 'My się go bo- i- my,'],
    ['l k j h g d', '1 1 1 1 2 2', 'na pal- cach cho- dzi- my,'],
    ['a d d d f s g', '1 1 1 1 2 2 4', 'Jak się zbu- dzi to nas zje'],
    ['a d d d f s a', '1 1 1 1 2 2 4', 'Jak się zbu- dzi to nas zje'],
  ] },
  { id: 'most', shelf: 'dzieci', title: 'Most londyński', icon: '🌉', lines: [
    ['g h g f d f g s d f d f g', '1.5 .5 1 1 1 1 2 1 1 2 1 1 2'],
    ['g h g f d f g s g d a', '1.5 .5 1 1 1 1 2 2 2 1 3'],
  ] },

  // ---------- Klasyka ----------
  { id: 'oda', shelf: 'klasyka', title: 'Oda do radości', icon: '🎻', lines: [
    ['d d f g g f d s', '1 1 1 1 1 1 1 1'],
    ['a a s d d s s', '1 1 1 1 1.5 .5 2'],
    ['d d f g g f d s', '1 1 1 1 1 1 1 1'],
    ['a a s d s a a', '1 1 1 1 1.5 .5 2'],
  ] },
  { id: 'gwiazdka', shelf: 'klasyka', title: 'Mała gwiazdka (Mozart)', icon: '✨', lines: [
    ['a a g g h h g', '1 1 1 1 1 1 2'],
    ['f f d d s s a', '1 1 1 1 1 1 2'],
    ['g g f f d d s', '1 1 1 1 1 1 2'],
    ['g g f f d d s', '1 1 1 1 1 1 2'],
    ['a a g g h h g', '1 1 1 1 1 1 2'],
    ['f f d d s s a', '1 1 1 1 1 1 2'],
  ] },
  { id: 'kolysanka', shelf: 'klasyka', title: 'Kołysanka (Brahms)', icon: '🌙', lines: [
    ['d d g d d g d g k j h h g', '.5 .5 1.5 .5 1 2 .5 .5 1 1.5 .5 1 1'],
    ['s d f s s d f s f j h g j k', '.5 .5 1 1 .5 .5 2 .5 .5 .5 .5 1 1 2'],
    ['a a k h f g d a f g h g', '.5 .5 2 .5 .5 2 .5 .5 1 1 1 2'],
    ['a a k h f g d a f d s d a', '.5 .5 2 .5 .5 2 .5 .5 1 .5 .5 1 3'],
  ] },
];
