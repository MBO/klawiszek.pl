# 🐢 Żółwik Klawiszek

A calm touch-typing game for kids aged 7–10, made for Polish (and later English) words.
It has **no timers, no countdowns and no falling letters**. The child types one word at a time, at their own pace.

## How to play

Open `index.html` in Chrome or Edge, with no install or server needed.
(To host it, enable GitHub Pages for this repo and it works as-is.)

On Windows, set the keyboard layout to **Polski (programisty)**. Polish letters are then typed with right Alt (AltGr) + a letter, exactly as the game shows.

## What's inside

### 🗺️ Lesson path (start here)
22 lessons, each adding 1–2 new keys: middle row (F J + space → D K → S L → A → G H), top row, bottom row, Polish letters (ą ę → ł ó → ś ć ń → ż ź), digits, then **short sentences** and **sentences with a capital letter (Shift) and a full stop**.
- Each lesson opens with an intro card showing the new keys, which finger to use, and a tip from the turtle.
- The exercises are made up on the spot: finger drills (`fff jjj`, `fgf fgf`) and then real words that use **only keys learned so far**.
- On the on-screen keyboard, keys not learned yet are faded and the new keys sparkle.
- Each lesson unlocks the next. A lesson finished with no mistakes gets a 🌟. A parent can unlock all lessons.

### 👧🧒 Several players
Siblings or friends each get their own stars, album, lesson progress and settings. Click the name in the top-right corner to switch players or add one (with an animal avatar). "Własne słowa" (custom words) are shared. Progress from the first version moves over automatically.

### 🎮 Free play

- **One word at a time**, in a large friendly font, with a picture (emoji) of what it means.
- **Categories:** Rozgrzewka (home-row drills), Zwierzęta, Cyfry, Liczby słowami, Jedzenie, Świat wokół, Kolory, **Zdania** (short sentences), plus **Moje słowa** (your own list, added in the parent panel).
- **Levels** are worked out automatically: short → medium → long words, then a separate level with Polish letters (ą ć ę ł ń ó ś ź ż), then "everything".
- **PL / EN switch:** the same pictures work for English vocabulary. "Guess mode" hides the word so the child has to recall it from the picture.
- **Mistakes are gentle.** Nothing gets deleted and nothing is lost. The letter wiggles, the on-screen keyboard highlights the right key, a hand diagram shows which finger to use, and the turtle explains it in words. For Polish letters it explains AltGr.
- **Finger colour zones** on the keyboard, and F/J bumps shown on the keys.
- **"Fingers on F and J" ritual** before every round.
- **Rewards without pressure:** a star for every word, confetti, a sticker album that fills up (tap a sticker to hear the word in PL and EN), and a ✨ for words typed with no mistakes.
- **Read aloud:** uses the browser's own Polish and English voices.
- **Break reminder** (every 10–30 min, configurable).
- **Parent panel** (behind a simple multiplication question): settings, accuracy, which letters cause trouble, optional typing speed (shown only to the parent), custom words, reset.

Progress is saved in the browser (localStorage), on this computer only.

## Adding words

Edit `words.js`, or use **Dla rodzica → Własne słowa** with one word per line:

```
babcia;grandma;👵
dziadek;grandpa;👴
```

## Files

- `index.html` – screens
- `style.css` – look and animations
- `app.js` – game logic, keyboard model, hands, sounds and speech
- `words.js` – word and sentence lists
- `lessons.js` – the lesson path (order of keys, tips, extra words for early lessons)
