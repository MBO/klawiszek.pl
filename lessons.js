/*
 * Ścieżka nauki: każda lekcja dodaje jeden lub dwa nowe klawisze.
 * Ćwiczenia tworzą się automatycznie z poznanych dotąd klawiszy:
 * kilka ćwiczeń palców, a potem prawdziwe słowa (z words.js + LESSON_WORDS poniżej),
 * które używają WYŁĄCZNIE klawiszy znanych już dziecku.
 *
 *   keys   – nowe znaki w tej lekcji (' ' = spacja)
 *   group  – nazwa działu na ścieżce (rozpoczyna nowy dział)
 *   tip    – co mówi żółwik na ekranie powitalnym lekcji
 *   sentences / shift – ostatnie lekcje: krótkie zdania (shift: wielkie litery wymagają Shift)
 */
window.LESSONS = [
  { id: 'fj', group: 'Środkowy rząd', keys: 'fj ', tip: 'F i J to domki palców wskazujących. Poczuj kreseczki! Spację naciskasz kciukiem.' },
  { id: 'dk', keys: 'dk', tip: 'Palce środkowe leżą obok: lewy na D, prawy na K.' },
  { id: 'sl', keys: 'sl', tip: 'Palce serdeczne: lewy na S, prawy na L.' },
  { id: 'a', keys: 'a', tip: 'Mały palec lewej ręki mieszka na A. Bardzo ważna litera!' },
  { id: 'gh', keys: 'gh', tip: 'Palce wskazujące robią mały krok do środka – na G i H – i wracają do domku.' },
  { id: 'ei', group: 'Górny rząd', keys: 'ei', tip: 'Palce środkowe sięgają w górę: lewy do E, prawy do I.' },
  { id: 'ru', keys: 'ru', tip: 'Palce wskazujące w górę: lewy do R, prawy do U.' },
  { id: 'ow', keys: 'ow', tip: 'Palce serdeczne w górę: prawy do O, lewy do W.' },
  { id: 'ty', keys: 'ty', tip: 'Palce wskazujące sięgają w górę i do środka: T i Y.' },
  { id: 'p', keys: 'p', tip: 'Mały palec prawej ręki sięga w górę do P.' },
  { id: 'nm', group: 'Dolny rząd', keys: 'nm', tip: 'Prawy palec wskazujący schodzi w dół: N i M.' },
  { id: 'zc', keys: 'zc', tip: 'Lewa ręka w dół: Z małym palcem, C środkowym.' },
  { id: 'bv', keys: 'bv', tip: 'Lewy palec wskazujący w dół: V i B.' },
  { id: 'xq', keys: 'xq', tip: 'Rzadkie litery: X palcem serdecznym, Q małym palcem.' },
  { id: 'ae', group: 'Polskie litery', keys: 'ąę', tip: 'Polskie litery: przytrzymaj prawy Alt (AltGr) kciukiem i naciśnij A albo E.' },
  { id: 'lo', keys: 'łó', tip: 'AltGr + L daje Ł, a AltGr + O daje Ó.' },
  { id: 'scn', keys: 'śćń', tip: 'AltGr + S, C albo N – kreseczka nad literą!' },
  { id: 'zz', keys: 'żź', tip: 'Uwaga, sprytne: AltGr + Z to Ż, a AltGr + X to Ź.' },
  { id: 'd1', group: 'Cyfry', keys: '12345', tip: 'Cyfry są w najwyższym rzędzie. Lewa ręka: 1 2 3 4 5.' },
  { id: 'd2', keys: '67890', tip: 'Prawa ręka: 6 7 8 9 0.' },
  { id: 's1', group: 'Zdania', keys: '.', sentences: true, tip: 'Teraz całe zdania! Między słowami spacja, na końcu kropka – prawy palec serdeczny.' },
  { id: 's2', keys: '', sentences: true, shift: true, tip: 'Zdanie zaczyna się wielką literą. Przytrzymaj Shift małym palcem DRUGIEJ ręki i naciśnij literę.' },
];

/* Dodatkowe słowa do pierwszych lekcji (gdy dziecko zna mało liter). Tylko słowa z obrazkiem. */
window.LESSON_WORDS = [
  { pl: 'las', e: '🌲' }, { pl: 'sad', e: '🍏' }, { pl: 'kasa', e: '💰' }, { pl: 'fala', e: '🌊' },
  { pl: 'jaja', e: '🥚' }, { pl: 'hala', e: '🏟️' }, { pl: 'hej', e: '👋' }, { pl: 'elf', e: '🧝' },
  { pl: 'kij', e: '🏑' }, { pl: 'sejf', e: '🔐' }, { pl: 'lis', e: '🦊' }, { pl: 'rak', e: '🦞' },
  { pl: 'ul', e: '🐝' }, { pl: 'grad', e: '🌨️' }, { pl: 'kufer', e: '🧳' }, { pl: 'kolor', e: '🎨' },
  { pl: 'worek', e: '👝' }, { pl: 'golf', e: '⛳' }, { pl: 'kawa', e: '☕' }, { pl: 'lato', e: '🏖️' },
  { pl: 'tata', e: '👨' }, { pl: 'sto', e: '💯' }, { pl: 'list', e: '✉️' }, { pl: 'mama', e: '👩' },
  { pl: 'kino', e: '🎬' }, { pl: 'melon', e: '🍈' }, { pl: 'miska', e: '🥣' }, { pl: 'noc', e: '🌙' },
  { pl: 'ocean', e: '🌊' }, { pl: 'kapelusz', e: '👒' }, { pl: 'kubek', e: '☕' }, { pl: 'kolano', e: '🦵' },
  { pl: 'sowa', e: '🦉' }, { pl: 'woda', e: '💧' }, { pl: 'rower', e: '🚲' }, { pl: 'dwa', e: '✌️' },
  { pl: 'auto', e: '🚗' }, { pl: 'ryba', e: '🐟' }, { pl: 'futro', e: '🧥' }, { pl: 'gitara', e: '🎸' },
  { pl: 'taksówka', e: '🚕' }, { pl: 'quiz', e: '❓' },
];
