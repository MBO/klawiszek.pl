# 🐢 Żółwik Klawiszek

Spokojna gra do nauki pisania na klawiaturze (i liczenia) dla dzieci w wieku 7–10 lat, przygotowana z myślą o polskich (a w dalszej kolejności także angielskich) słowach.
**Nie ma w niej zegarów, odliczania ani spadających liter.** Dziecko pisze jedno słowo naraz, we własnym tempie.
**Tylko prawdziwe, ciekawe słowa** – żadnych nudnych ćwiczeń w rodzaju `fff jjj`. To nie jest kurs pisania bezwzrokowego (taki moduł może kiedyś dojść osobno). Klawiatura na ekranie i kolorowe strefy palców są dostępne jako pomoc, ale dziecko może pisać, jak mu wygodnie.

## Jak grać

Wejdź na **https://klawiszek.pl** i kliknij „Zagraj”. Bez reklam, bez konta, bez zbierania danych.

Na własnym komputerze: otwórz `zolwik.html` w Chrome lub Edge – nie trzeba niczego instalować ani uruchamiać serwera.
(Tryb offline i instalacja jako aplikacja działają tylko przez http(s), np. z dowolnego prostego serwera plików).

Polskie litery pisze się prawym Altem (AltGr) + literą w Windows, a prawym Option (⌥) + literą na Macu – tak jak w zwykłym polskim układzie klawiatury. Na Macu, iPadzie i iPhonie gra sama pokazuje klawiaturę Maca (⌘, ⌥ option); w panelu rodzica można to zmienić („Układ klawiatury”). Gdy w rundzie są słowa z polskimi literami, żółwik przypomina o tym przed startem.

## Gry – co ćwiczy każda

**🐢 Żółwik Klawiszek** (gra główna, od niej wszyscy zaczynają) – spokojna nauka: prawdziwe słowa, liczby i zdania we własnym tempie, bez zegara. Uczy, **gdzie są klawisze i którym palcem je naciskać**, a przy okazji czytania i pisowni. Błąd przynosi podpowiedź (palec, klawisz), nigdy karę; nagrodą są naklejki w albumie. Szczegóły niżej.

**🐇 Zając Klawiszek** (`zajac.html`) – szybsze gry dla dzieci, które znają już klawiaturę. Najpierw wybiera się grę, potem słowa albo piosenkę:

| | 🏁 Wyścig | 🚧 Skoki | 🎹 Pianino |
|---|---|---|---|
| **Co się dzieje** | Zając biegnie tylko wtedy, gdy dziecko pisze. Ściga się z Żółwikiem i z duchem swojego najlepszego biegu. | Zając biegnie sam, na płotkach są litery – trzeba je napisać, zanim do nich dobiegnie. | Nuty zjeżdżają torami palców i czekają na kresce; każdy klawisz gra dźwięk. |
| **Główna umiejętność** | **szybkość** | **płynność i czytanie z wyprzedzeniem** – nadążanie za tempem, które ustala gra | **rytm** (nuty długie i krótkie, nie tylko równe odstępy) i palce na środkowym rzędzie – „słychać”, że klawisz był dobry |
| **Kto ustala tempo** | dziecko; Żółwik biegnie z 90% jego zwykłej szybkości | gra, dopasowana do dziecka: przyspiesza po czystych skokach, zwalnia i czeka, gdy dziecko nie nadąża | piosenka, dopasowana do dziecka: tempo idzie za tym, jak gra |
| **Gwiazdki** | Dokładnie · Przed Żółwikiem · Równo | Dokładnie · Bez zatrzymania · Rozpędzony | Dokładnie · W rytmie · Bez czekania |
| **Dodatkowo** | duch najlepszego z 5 ostatnich biegów | duch środkowego z 5 ostatnich biegów, ikonka tempa 🐢🐇🐆🚀 | koncert: piosenka zagrana tak, jak grało dziecko, z akompaniamentem; półki: Święta, Dla dzieci, Klasyka |

Wspólne zasady wszystkich gier:

- **Łagodne pomyłki** – gwiazdka „Dokładnie” pozwala na ok. 10% pomyłek, pomyłka nie cofa i nie kończy gry, nie ma upominających komunikatów (tylko cichy dźwięk albo drgnięcie).
- **Każda gwiazdka za inną umiejętność**, podpisana; niezdobyta jest tylko blada, bez komentarza.
- **Miarą jest samo dziecko**, nie stały próg – tempo Żółwika, szybkość Skoków, tempo piosenki i ikonka tempa liczą się z jego ostatnich wyników, więc wolniej i szybciej piszący mają takie samo, uczciwe wyzwanie.
- **Bez zmuszania** – czas czytania się nie liczy (w Skokach litery widać dopiero z bliska, w Pianinie nuty czekają), a pobicie ducha to zachęta, nie gwiazdka.

Razem: **Żółwik** – gdzie, **Wyścig** – jak szybko, **Skoki** – jak płynnie przy narzuconym tempie, **Pianino** – jak rytmicznie.

Gry i tryby w testach (`preview: true` w `games.js` albo w `Zajac.addMode`) widać tylko w przeglądarce z włączonym podglądem: dowolna strona z `?podglad` (wyłączenie: `?podglad=0`).

## Co jest w środku

### 👧🧒 Kilku graczy
Rodzeństwo i koledzy mają własne gwiazdki, album i ustawienia. Kliknij imię w prawym górnym rogu, aby zmienić gracza lub dodać nowego (ze zwierzątkiem jako awatarem). „Własne słowa” są wspólne dla wszystkich.

### 📱 Telefon i tablet
Na ekranie dotykowym klawiatura na ekranie zawsze jest widoczna i działa jak prawdziwa: dotknij klawisza, żeby go „nacisnąć”.
Ma tylko to, czego potrzebują słowa w tej rundzie, i jest wyśrodkowana: litery, a do tego – gdy trzeba – spacja, kropka i przecinek, Shift i AltGr (⌥). Runda z cyframi albo innymi znakami dostaje całą klawiaturę.
**Shift i AltGr (⌥ option na iPadzie i iPhonie) się „zatrzaskują”** – dotknij AltGr, potem A, a wyjdzie „ą” (ta sama kolejność co na prawdziwej klawiaturze).
Rysunki dłoni są wtedy ukryte, a podpowiedzi mówią „dotknij” zamiast o palcach. Najwygodniej poziomo – a docelowo na komputerze z klawiaturą.
W **Zającu Klawiszku** klawiatura pojawia się pod grą tylko w czasie gry i tylko z tym, czego gra potrzebuje: w Wyścigu i Skokach same litery (i AltGr / ⌥ – gdy są polskie litery; gra zaczyna się dotknięciem), litery w rzędach tam, gdzie na prawdziwej klawiaturze. W Pianinie dotyka się samych klawiszy pianina. Po pomyłce właściwy klawisz mruga. Na komputerze można to wypróbować, dopisując do adresu `?dotyk`.
Grę można też zainstalować jak aplikację („Dodaj do ekranu głównego”) i grać bez internetu.

### 🔤 Litery i 🔢 Liczby
Na górze menu przełącznik trybu: **🔤 Litery** (pisanie słów) albo **🔢 Liczby** (cyfry i zadania z matematyki). Każdy tryb pamięta swoją kategorię i poziom.

### 🔤 Litery

- **Jedno słowo naraz**, dużą, przyjazną czcionką, z obrazkiem (emoji) pokazującym jego znaczenie.
- **Kategorie:** Zwierzęta, Liczby słowami, Jedzenie, Świat wokół, **Marki aut**, Planety i gwiazdy, Kolory, **Zdania** (krótkie zdania) oraz **Moje słowa** (własna lista, dodawana w panelu rodzica).
- **Poziomy** wyliczają się same z długości słowa: krótkie → średnie → długie i „wszystko”.
- **Polskie litery – włącz/wyłącz:** przełącznik „bez polskich liter / z polskimi literami (ą ę ż)” decyduje, czy na każdym poziomie pojawiają się słowa z ą ć ę ł ń ó ś ź ż. Widoczny tylko przy pisaniu po polsku.
- **Po kolei od Słońca** (w kategorii Planety i gwiazdy): Słońce i wszystkie planety Układu Słonecznego w kolejności, a żółwik mówi, która to planeta od Słońca.
- **Po kolei od 1 do 10** (w kategorii Liczby słowami): od „jeden” do „dziesięć”, po polsku albo po angielsku. Inne kategorie mogą dostać taki poziom przez pola `order`, `orderName` i `orderTip` w `words.js`.
- **Przełącznik PL / EN:** te same obrazki służą do nauki angielskich słówek. Przełącznik **👀 Przepisuję / 🤔 Zgaduję** w menu ukrywa słowo – dziecko musi przypomnieć je sobie z obrazka (słowo jest czytane dopiero po napisaniu). Po rundzie bez ani jednej pomyłki żółwik zaprasza do zgadywania tych samych słów. W Markach aut tego przełącznika nie ma: przy każdej marce jest ten sam samochód, więc z obrazka nie da się zgadnąć nazwy.
- **Łagodne błędy.** Nic się nie kasuje i nic nie przepada. Litera się trzęsie, klawiatura ekranowa podświetla właściwy klawisz, rysunek dłoni pokazuje, którego palca użyć, a żółwik tłumaczy to słowami. Przy polskich literach wyjaśnia, jak użyć AltGr (na Macu: Option).
- **Kolorowe strefy palców** na klawiaturze oraz kreseczki na klawiszach F i J – jako pomoc dla chętnych (można je wyłączyć w panelu rodzica).
- **Nagrody bez presji:** gwiazdka za każde słowo, konfetti, album z naklejkami, który się zapełnia (kliknij naklejkę, aby usłyszeć słowo po polsku i po angielsku), oraz ✨ za słowa napisane bez błędu.

### 🔢 Liczby

- **Cyfry:** przepisywanie pokazanej liczby (z obrazkiem do policzenia).
- **Dodawanie** i **Odejmowanie**: do 10, do 20, do 100 – wynik nigdy nie jest ujemny. **Mnożenie:** do 5 × 5 i do 10 × 10. Zadania losują się na bieżąco i nie powtarzają w jednej rundzie.
- **🧩 Brakująca liczba** (między dodawaniem a odejmowaniem): „3 + ? = 7” albo „? + 4 = 7”, do 10, do 20, do 100. Podpowiedź: jabłka i puste kółka do policzenia, a przy większych liczbach „licz w górę od 3 do 7 albo odejmij: 7 − 3”. Ma własną tabliczkę w albumie.
- **🕐 Zegar:** tarcza ze wskazówkami, dziecko wpisuje godzinę cyframi (dla 3:15 pisze „315” – dwukropek wstawia się sam). Poziomy: pełne godziny, i wpół do, kwadranse, co 5 minut. Podpowiedź: minuty dookoła tarczy (00, 05, 10…) i opis, co pokazuje krótka, a co długa wskazówka. Po rozwiązaniu żółwik mówi godzinę na dwa sposoby: „trzecia piętnaście, czyli kwadrans po trzeciej” („three fifteen, quarter past three”). W albumie: zegar 12 godzin × :00 / :15 / :30 / :45.
- **💰 Pieniądze:** monety (1 gr – 5 zł, w prawdziwych proporcjach) i banknoty (10 – 500 zł) do zsumowania. Dziecko wpisuje same cyfry – „zł” i „gr” wstawiają się same (np. 1 gr + 2 × 5 gr + 1 zł → „1 zł 11 gr”). Poziomy: grosze, złotówki, złote i grosze, banknoty, wszystko razem. Grosze nigdy nie dają razem pełnego złotego, więc nie trzeba zamieniać. Podpowiedź: monety ustawiają się od największej, a żółwik radzi liczyć osobno złote i grosze. W albumie: 🐷 skarbonka z sumą wszystkich policzonych pieniędzy.
- **Wynik jest ukryty** (znaki „?”) – dziecko liczy i wpisuje go cyfra po cyfrze, na klawiaturze lub klawiaturze numerycznej. Na ekranie jest wtedy tylko rząd cyfr 1–0 (bez dłoni), a po trzeciej pomyłce podświetla się właściwa cyfra.
- **Łagodne błędy:** po pierwszej pomyłce zachęta, po drugiej podpowiedź (jabłka do policzenia, grupy truskawek albo rozpisanie, np. „8 + 2 = 10, a potem jeszcze + 3”), po trzeciej żółwik pokazuje właściwą cyfrę. Klawiatura nie zdradza wyniku wcześniej.
- Żółwik czyta zadanie na głos („3 plus 4”), a po rozwiązaniu cały wynik. Za każde zadanie gwiazdka; w panelu rodzica widać, ile zadań z każdego działania udało się bez pomyłki.
- **Tabliczki w albumie** (zakładki ➕ ➖ ✖️): tabela 10 × 10 dla każdego działania. Zadanie rozwiązane bez podpowiedzi wpisuje się do tabeli (⭐ bez pomyłki, ✓ z jedną pomyłką), a 💡 oznacza zadanie, które jeszcze wymagało podpowiedzi. Pod tabelą dla każdego poziomu: ile procent ostatnich 20 zadań dziecko rozwiązało bez podpowiedzi.
- **Powtarzanie trudnych zadań:** zadania z tabliczki, które wymagały podpowiedzi (💡), miały pomyłkę albo nie były jeszcze ćwiczone, pojawiają się częściej (najwyżej połowa rundy to zadania 💡, żeby było przyjemnie). Żółwik mówi wtedy, że to zadanie już było – teraz pójdzie lepiej.

### ✏️ Zeszyt
Miejsce do pisania czegokolwiek, bez zadań, gwiazdek i błędów. Duże litery jak w grze, pasek z emotkami (wstawiają się tam, gdzie jest kursor), 🔊 czytanie na głos, A− / A+ do zmiany wielkości liter i 🗑️ „nowa kartka”. Na komputerze pod kartką jest kolorowa klawiatura z dłońmi: każdy naciśnięty klawisz i palec, który go naciska, podświetlają się na chwilę. Na telefonie i tablecie pisze się zwykłą klawiaturą urządzenia. Tekst zapisuje się sam, osobno dla każdego gracza (do 5000 znaków), i trafia też do kopii postępów.

### Wspólne

- **Czytanie na głos:** korzysta z polskich i angielskich głosów wbudowanych w przeglądarkę – i tylko z głosu w danym języku. Jeśli przeglądarka nie ma np. angielskiego głosu, gra nie czyta po angielsku (zamiast czytać z polskim akcentem) i mówi o tym w menu. W panelu rodzica można wybrać głos dla każdego języka (jeśli przeglądarka ma ich kilka), jest przycisk „Test” i opis, jak dodać brakujący głos w Windows i na Macu.
- **Przypomnienie o przerwie** (co 10–30 minut, do ustawienia).
- **Panel rodzica** (chroniony prostym pytaniem z tabliczki mnożenia): ustawienia, dokładność, litery sprawiające trudność, opcjonalne tempo pisania (widoczne tylko dla rodzica), własne słowa, zerowanie postępów.

Postępy zapisują się w przeglądarce (localStorage, klucz `klawiszek`), tylko na tym urządzeniu. Zapis jest wspólny dla wszystkich gier na klawiszek.pl:
gracze (imię i zwierzątko) są wspólni, a każda gra trzyma swoją część (`games.zolwik`) – opis formatu jest w `klawiszek.js`.
Format ma numer wersji: nowe pola dostają tylko wartość domyślną, a zmiana znaczenia danych wymaga nowej wersji i przeniesienia starych postępów.
**Dla rodzica → Kopia postępów** zapisuje wszystko do pliku `.json` i wczytuje z powrotem (np. na innym komputerze).

## Dodawanie słów

Edytuj `words.js` albo użyj **Dla rodzica → Własne słowa**, wpisując jedno słowo w linii:

```
babcia;grandma;👵
dziadek;grandpa;👴
```

## Pliki

- `index.html` + `landing.css` – strona główna klawiszek.pl (o grze, dla rodziców)
- `zolwik.html` – ekrany gry „Żółwik Klawiszek”
- `klawiszek.js` – wspólny zapis postępów dla wszystkich gier na stronie (i kopia do pliku)
- `style.css` – wygląd i animacje
- `app.js` – logika gry, model klawiatury, dłonie, dźwięki i mowa
- `words.js` – listy słów i zdań
- `math.js` – zadania z matematyki (działania, poziomy, losowanie)
- `games.js` – lista gier na stronie (kafelki „Inne gry”, opis dla rodziców, przełącznik podglądu)
- `zajac.html` + `zajac/` – gra „Zając Klawiszek” (Phaser): `common.js` (wspólne części), `menu.js` (wybór gry i karuzela), po pliku na tryb (`race.js`, `skoki.js`, `pianino.js`) i `piosenki.js` (nuty i słowa piosenek)
- `vendor/phaser/` – silnik Phaser 3.90 (licencja MIT), żeby Zając działał bez internetu
- `ROADMAP.md` – pomysły na dalszy rozwój i jak je sprawdzić z prawdziwymi ludźmi
- `fonts/` + `fonts.css` – czcionka Baloo 2 na własnym serwerze (ma wszystkie polskie litery) (bez Google Fonts)
- `sw.js`, `manifest.webmanifest`, `icon*.png`, `icon.svg`, `apple-touch-icon.png` – działanie offline i instalacja jako aplikacja
- `CNAME` – domena klawiszek.pl dla GitHub Pages

## Publikacja

Strona to zwykłe pliki – GitHub Pages publikuje gałąź `main` (katalog główny) pod adresem z pliku `CNAME`.
Przy każdym wydaniu, które dodaje lub usuwa pliki, dopisz je do listy `FILES` w `sw.js` i podbij `VERSION`.
Strona nie używa ciasteczek, analityki ani zewnętrznych serwerów – i tak powinno zostać.

## Licencja

Kod i listy słów: [MIT](LICENSE). Czcionka Baloo 2: [SIL Open Font License 1.1](fonts/OFL.txt).
