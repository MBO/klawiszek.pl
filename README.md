# 🐢 Żółwik Klawiszek

Spokojna gra do nauki pisania bezwzrokowego dla dzieci w wieku 7–10 lat, przygotowana z myślą o polskich (a w dalszej kolejności także angielskich) słowach.
**Nie ma w niej zegarów, odliczania ani spadających liter.** Dziecko pisze jedno słowo naraz, we własnym tempie.

## Jak grać

Otwórz `index.html` w Chrome lub Edge. Nie trzeba niczego instalować ani uruchamiać serwera.
(Aby udostępnić grę w sieci, włącz GitHub Pages dla tego repozytorium – zadziała bez zmian).

W Windows ustaw układ klawiatury **Polski (programisty)**. Polskie litery pisze się wtedy prawym Altem (AltGr) + literą, dokładnie tak, jak pokazuje gra.

## Co jest w środku

### 🗺️ Ścieżka nauki (zacznij tutaj)
22 lekcje, każda dodaje 1–2 nowe klawisze: środkowy rząd (F J + spacja → D K → S L → A → G H), górny rząd, dolny rząd, polskie litery (ą ę → ł ó → ś ć ń → ż ź), cyfry, a na koniec **krótkie zdania** oraz **zdania z wielką literą (Shift) i kropką**.
- Każda lekcja zaczyna się od karty z nowymi klawiszami, informacją, którym palcem je naciskać, i wskazówką od żółwika.
- Ćwiczenia powstają na bieżąco: najpierw rozgrzewka palców (`fff jjj`, `fgf fgf`), potem prawdziwe słowa złożone **wyłącznie z poznanych już klawiszy**.
- Na klawiaturze ekranowej klawisze, których dziecko jeszcze nie zna, są przygaszone, a nowe – błyszczą.
- Ukończenie lekcji odblokowuje następną. Lekcja ukończona bez żadnej pomyłki dostaje 🌟. Rodzic może odblokować wszystkie lekcje.

### 👧🧒 Kilku graczy
Rodzeństwo i koledzy mają własne gwiazdki, album, postępy na ścieżce i ustawienia. Kliknij imię w prawym górnym rogu, aby zmienić gracza lub dodać nowego (ze zwierzątkiem jako awatarem). „Własne słowa” są wspólne dla wszystkich. Postępy z pierwszej wersji gry przenoszą się automatycznie.

### 🎮 Swobodna gra

- **Jedno słowo naraz**, dużą, przyjazną czcionką, z obrazkiem (emoji) pokazującym jego znaczenie.
- **Kategorie:** Rozgrzewka (ćwiczenia środkowego rzędu), Zwierzęta, Cyfry, Liczby słowami, Jedzenie, Świat wokół, Kolory, **Zdania** (krótkie zdania) oraz **Moje słowa** (własna lista, dodawana w panelu rodzica).
- **Poziomy** wyliczają się same: krótkie → średnie → długie słowa, osobny poziom ze słowami z polskimi literami (ą ć ę ł ń ó ś ź ż) i „wszystko”.
- **Przełącznik PL / EN:** te same obrazki służą do nauki angielskich słówek. „Tryb zgadywania” ukrywa słowo – dziecko musi przypomnieć je sobie z obrazka.
- **Łagodne błędy.** Nic się nie kasuje i nic nie przepada. Litera się trzęsie, klawiatura ekranowa podświetla właściwy klawisz, rysunek dłoni pokazuje, którego palca użyć, a żółwik tłumaczy to słowami. Przy polskich literach wyjaśnia, jak użyć AltGr.
- **Kolorowe strefy palców** na klawiaturze oraz kreseczki na klawiszach F i J.
- **Rytuał „palce na F i J”** przed każdą rundą.
- **Nagrody bez presji:** gwiazdka za każde słowo, konfetti, album z naklejkami, który się zapełnia (kliknij naklejkę, aby usłyszeć słowo po polsku i po angielsku), oraz ✨ za słowa napisane bez błędu.
- **Czytanie na głos:** korzysta z polskich i angielskich głosów wbudowanych w przeglądarkę.
- **Przypomnienie o przerwie** (co 10–30 minut, do ustawienia).
- **Panel rodzica** (chroniony prostym pytaniem z tabliczki mnożenia): ustawienia, dokładność, litery sprawiające trudność, opcjonalne tempo pisania (widoczne tylko dla rodzica), własne słowa, zerowanie postępów.

Postępy zapisują się w przeglądarce (localStorage), tylko na tym komputerze.

## Dodawanie słów

Edytuj `words.js` albo użyj **Dla rodzica → Własne słowa**, wpisując jedno słowo w linii:

```
babcia;grandma;👵
dziadek;grandpa;👴
```

## Pliki

- `index.html` – ekrany gry
- `style.css` – wygląd i animacje
- `app.js` – logika gry, model klawiatury, dłonie, dźwięki i mowa
- `words.js` – listy słów i zdań
- `lessons.js` – ścieżka nauki (kolejność klawiszy, wskazówki, dodatkowe słowa do pierwszych lekcji)
