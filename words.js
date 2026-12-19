/*
 * Listy słów do gry „Żółwik Klawiszek”.
 *
 * Każdy element:  { pl: 'kot', en: 'cat', e: '🐱' }
 *   pl / en  – tekst do napisania w danym języku (pomiń jeden, aby słowo było tylko w jednym języku)
 *   e        – emoji wyświetlane jako obrazek
 *   color    – (kolory) kolor CSS pokazywany zamiast emoji
 *   n        – (liczby) ile przedmiotów narysować
 *   wpl/wen  – (liczby > 10) liczba zapisana słowami, pokazywana jako obrazek
 *
 * Poziom trudności wylicza się automatycznie z długości słowa i z polskich liter
 * (ą ć ę ł ń ó ś ź ż), więc słowa można dopisywać w dowolnym miejscu, nie
 * martwiąc się o poziomy.
 */
window.CATEGORIES = [
  {
    id: 'animals', name: 'Zwierzęta', icon: '🐾', tiers: [4, 6],
    items: [
      ['kot', 'cat', '🐱'], ['pies', 'dog', '🐶'], ['mysz', 'mouse', '🐭'], ['koń', 'horse', '🐴'],
      ['krowa', 'cow', '🐮'], ['świnia', 'pig', '🐷'], ['owca', 'sheep', '🐑'], ['koza', 'goat', '🐐'],
      ['kura', 'hen', '🐔'], ['kogut', 'rooster', '🐓'], ['kaczka', 'duck', '🦆'], ['indyk', 'turkey', '🦃'],
      ['lew', 'lion', '🦁'], ['tygrys', 'tiger', '🐯'], ['słoń', 'elephant', '🐘'], ['żyrafa', 'giraffe', '🦒'],
      ['zebra', 'zebra', '🦓'], ['małpa', 'monkey', '🐵'], ['niedźwiedź', 'bear', '🐻'], ['lis', 'fox', '🦊'],
      ['wilk', 'wolf', '🐺'], ['królik', 'rabbit', '🐰'], ['jeż', 'hedgehog', '🦔'], ['sowa', 'owl', '🦉'],
      ['żaba', 'frog', '🐸'], ['ryba', 'fish', '🐟'], ['wąż', 'snake', '🐍'], ['żółw', 'turtle', '🐢'],
      ['pszczoła', 'bee', '🐝'], ['motyl', 'butterfly', '🦋'], ['mrówka', 'ant', '🐜'], ['ślimak', 'snail', '🐌'],
      ['biedronka', 'ladybird', '🐞'], ['wieloryb', 'whale', '🐳'], ['delfin', 'dolphin', '🐬'], ['rekin', 'shark', '🦈'],
      ['foka', 'seal', '🦭'], ['pingwin', 'penguin', '🐧'], ['orzeł', 'eagle', '🦅'], ['papuga', 'parrot', '🦜'],
      ['kangur', 'kangaroo', '🦘'], ['panda', 'panda', '🐼'], ['koala', 'koala', '🐨'], ['wiewiórka', 'squirrel', '🐿️'],
      ['jeleń', 'deer', '🦌'], ['dzik', 'boar', '🐗'], ['wielbłąd', 'camel', '🐫'], ['krokodyl', 'crocodile', '🐊'],
      ['hipopotam', 'hippo', '🦛'], ['nosorożec', 'rhino', '🦏'], ['chomik', 'hamster', '🐹'], ['ośmiornica', 'octopus', '🐙'],
      ['krab', 'crab', '🦀'], ['łabędź', 'swan', '🦢'], ['jednorożec', 'unicorn', '🦄'], ['smok', 'dragon', '🐉'],
      ['flaming', 'flamingo', '🦩'], ['leniwiec', 'sloth', '🦥'], ['dinozaur', 'dinosaur', '🦕'], ['gąsienica', 'caterpillar', '🐛'],
      ['bóbr', 'beaver', '🦫'], ['nietoperz', 'bat', '🦇'], ['paw', 'peacock', '🦚'], ['ptak', 'bird', '🐦'],
      ['pisklę', 'chick', '🐤'], ['zając', 'hare', '🐇'],
    ],
  },
  {
    id: 'numbers', name: 'Cyfry', icon: '🔢', tiers: [1, 2], kind: 'digits',
    items: [
      { pl: '1', en: '1', n: 1 }, { pl: '2', en: '2', n: 2 }, { pl: '3', en: '3', n: 3 }, { pl: '4', en: '4', n: 4 },
      { pl: '5', en: '5', n: 5 }, { pl: '6', en: '6', n: 6 }, { pl: '7', en: '7', n: 7 }, { pl: '8', en: '8', n: 8 },
      { pl: '9', en: '9', n: 9 }, { pl: '0', en: '0', n: 0 },
      { pl: '10', en: '10', n: 10 },
      { pl: '12', en: '12', wpl: 'dwanaście', wen: 'twelve' }, { pl: '15', en: '15', wpl: 'piętnaście', wen: 'fifteen' },
      { pl: '20', en: '20', wpl: 'dwadzieścia', wen: 'twenty' }, { pl: '25', en: '25', wpl: 'dwadzieścia pięć', wen: 'twenty-five' },
      { pl: '33', en: '33', wpl: 'trzydzieści trzy', wen: 'thirty-three' }, { pl: '47', en: '47', wpl: 'czterdzieści siedem', wen: 'forty-seven' },
      { pl: '50', en: '50', wpl: 'pięćdziesiąt', wen: 'fifty' }, { pl: '68', en: '68', wpl: 'sześćdziesiąt osiem', wen: 'sixty-eight' },
      { pl: '99', en: '99', wpl: 'dziewięćdziesiąt dziewięć', wen: 'ninety-nine' },
      { pl: '100', en: '100', wpl: 'sto', wen: 'one hundred' }, { pl: '123', en: '123', wpl: 'sto dwadzieścia trzy', wen: 'one hundred twenty-three' },
      { pl: '250', en: '250', wpl: 'dwieście pięćdziesiąt', wen: 'two hundred fifty' }, { pl: '500', en: '500', wpl: 'pięćset', wen: 'five hundred' },
      { pl: '1000', en: '1000', wpl: 'tysiąc', wen: 'one thousand' },
    ],
  },
  {
    id: 'numwords', name: 'Liczby słowami', icon: '🧮', tiers: [4, 6], kind: 'numwords',
    // Poziom „Po kolei”: liczymy od jednego do dziesięciu.
    order: ['jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć'],
    orderName: 'Po kolei od 1 do 10', orderIcon: '🔢',
    orderTip: i => i === 0 ? 'Liczymy po kolei od 1 do 10 🧮' : i === 9 ? 'Ostatnia liczba – dziesięć! 🎉' : `Co jest po ${i}? 🧮`,
    items: [
      { pl: 'zero', en: 'zero', n: 0 }, { pl: 'jeden', en: 'one', n: 1 }, { pl: 'dwa', en: 'two', n: 2 },
      { pl: 'trzy', en: 'three', n: 3 }, { pl: 'cztery', en: 'four', n: 4 }, { pl: 'pięć', en: 'five', n: 5 },
      { pl: 'sześć', en: 'six', n: 6 }, { pl: 'siedem', en: 'seven', n: 7 }, { pl: 'osiem', en: 'eight', n: 8 },
      { pl: 'dziewięć', en: 'nine', n: 9 }, { pl: 'dziesięć', en: 'ten', n: 10 },
      { pl: 'jedenaście', en: 'eleven', n: 11 }, { pl: 'dwanaście', en: 'twelve', n: 12 },
      { pl: 'dwadzieścia', en: 'twenty', n: 20 }, { pl: 'sto', en: 'hundred', n: 100 },
    ],
  },
  {
    id: 'food', name: 'Jedzenie', icon: '🍎', tiers: [4, 6],
    items: [
      ['jabłko', 'apple', '🍎'], ['gruszka', 'pear', '🍐'], ['banan', 'banana', '🍌'], ['cytryna', 'lemon', '🍋'],
      ['arbuz', 'watermelon', '🍉'], ['wiśnia', 'cherry', '🍒'], ['truskawka', 'strawberry', '🍓'], ['winogrono', 'grapes', '🍇'],
      ['ananas', 'pineapple', '🍍'], ['kiwi', 'kiwi', '🥝'], ['pomarańcza', 'orange', '🍊'], ['marchewka', 'carrot', '🥕'],
      ['pomidor', 'tomato', '🍅'], ['ogórek', 'cucumber', '🥒'], ['ziemniak', 'potato', '🥔'], ['cebula', 'onion', '🧅'],
      ['kukurydza', 'corn', '🌽'], ['grzyb', 'mushroom', '🍄'], ['chleb', 'bread', '🍞'], ['ser', 'cheese', '🧀'],
      ['jajko', 'egg', '🥚'], ['mleko', 'milk', '🥛'], ['pizza', 'pizza', '🍕'], ['lody', 'ice cream', '🍦'],
      ['tort', 'cake', '🎂'], ['ciastko', 'cookie', '🍪'], ['cukierek', 'sweet', '🍬'], ['miód', 'honey', '🍯'],
      ['zupa', 'soup', '🍲'], ['ryż', 'rice', '🍚'], ['sok', 'juice', '🧃'], ['woda', 'water', '💧'],
      ['herbata', 'tea', '🍵'], ['masło', 'butter', '🧈'], ['kokos', 'coconut', '🥥'], ['awokado', 'avocado', '🥑'],
      ['czekolada', 'chocolate', '🍫'], ['naleśnik', 'pancake', '🥞'], ['frytki', 'chips', '🍟'], ['rogal', 'croissant', '🥐'],
      ['makaron', 'pasta', '🍝'], ['kanapka', 'sandwich', '🥪'], ['popcorn', 'popcorn', '🍿'], ['brokuł', 'broccoli', '🥦'],
      ['sałatka', 'salad', '🥗'],
    ],
  },
  {
    id: 'world', name: 'Świat wokół', icon: '🌈', tiers: [4, 6],
    items: [
      ['dom', 'house', '🏠'], ['auto', 'car', '🚗'], ['rower', 'bike', '🚲'], ['piłka', 'ball', '⚽'],
      ['miś', 'teddy', '🧸'], ['książka', 'book', '📕'], ['kredka', 'crayon', '🖍️'], ['zegar', 'clock', '⏰'],
      ['słońce', 'sun', '☀️'], ['księżyc', 'moon', '🌙'], ['gwiazda', 'star', '⭐'], ['chmura', 'cloud', '☁️'],
      ['deszcz', 'rain', '🌧️'], ['śnieg', 'snow', '❄️'], ['tęcza', 'rainbow', '🌈'], ['drzewo', 'tree', '🌳'],
      ['kwiat', 'flower', '🌸'], ['liść', 'leaf', '🍁'], ['góra', 'mountain', '⛰️'], ['morze', 'sea', '🌊'],
      ['ogień', 'fire', '🔥'], ['statek', 'ship', '🚢'], ['samolot', 'plane', '✈️'], ['rakieta', 'rocket', '🚀'],
      ['pociąg', 'train', '🚂'], ['autobus', 'bus', '🚌'], ['łódka', 'boat', '⛵'], ['balon', 'balloon', '🎈'],
      ['prezent', 'present', '🎁'], ['klucz', 'key', '🔑'], ['but', 'shoe', '👟'], ['czapka', 'cap', '🧢'],
      ['parasol', 'umbrella', '☂️'], ['okulary', 'glasses', '👓'], ['telefon', 'phone', '📱'], ['gitara', 'guitar', '🎸'],
      ['bęben', 'drum', '🥁'], ['kostka', 'dice', '🎲'], ['latawiec', 'kite', '🪁'], ['zamek', 'castle', '🏰'],
      ['namiot', 'tent', '⛺'], ['serce', 'heart', '❤️'], ['nos', 'nose', '👃'], ['oko', 'eye', '👁️'],
      ['ucho', 'ear', '👂'], ['ręka', 'hand', '✋'], ['noga', 'leg', '🦵'], ['ząb', 'tooth', '🦷'],
      ['szkoła', 'school', '🏫'], ['list', 'letter', '✉️'], ['koło', 'wheel', '🛞'], ['robot', 'robot', '🤖'],
      ['choinka', 'christmas tree', '🎄'], ['bałwan', 'snowman', '⛄'], ['sanki', 'sledge', '🛷'], ['dzwonek', 'bell', '🔔'],
      ['las', 'forest', '🌲'], ['flaga', 'flag', '🚩'], ['tata', 'dad', '👨'], ['mama', 'mum', '👩'],
    ],
  },
  {
    // Nazwy własne wielką literą, jak planety. Pisownia z polskiej klawiatury: Skoda, Citroen
    // (š i ë nie mają tu klawisza). guess: false – każdy obrazek to ten sam samochód.
    id: 'cars', name: 'Marki aut', icon: '🚗', tiers: [4, 6], guess: false,
    items: [
      ['Audi', 'Audi', '🚗'], ['BMW', 'BMW', '🚗'], ['Fiat', 'Fiat', '🚗'], ['Ford', 'Ford', '🚗'],
      ['Jeep', 'Jeep', '🚗'], ['Kia', 'Kia', '🚗'], ['Mini', 'Mini', '🚗'], ['Opel', 'Opel', '🚗'],
      ['Seat', 'Seat', '🚗'],
      ['Dacia', 'Dacia', '🚗'], ['Honda', 'Honda', '🚗'], ['Lexus', 'Lexus', '🚗'], ['Mazda', 'Mazda', '🚗'],
      ['Nissan', 'Nissan', '🚗'], ['Skoda', 'Skoda', '🚗'], ['Suzuki', 'Suzuki', '🚗'], ['Tesla', 'Tesla', '🚗'],
      ['Toyota', 'Toyota', '🚗'], ['Volvo', 'Volvo', '🚗'],
      ['Alfa Romeo', 'Alfa Romeo', '🚗'], ['Citroen', 'Citroen', '🚗'], ['Ferrari', 'Ferrari', '🚗'],
      ['Hyundai', 'Hyundai', '🚗'], ['Lamborghini', 'Lamborghini', '🚗'], ['Land Rover', 'Land Rover', '🚗'],
      ['Mercedes', 'Mercedes', '🚗'], ['Mitsubishi', 'Mitsubishi', '🚗'], ['Peugeot', 'Peugeot', '🚗'],
      ['Porsche', 'Porsche', '🚗'], ['Renault', 'Renault', '🚗'], ['Volkswagen', 'Volkswagen', '🚗'],
    ],
  },
  {
    // Nazwy własne (planety, Słońce, Księżyc) piszemy wielką literą, jak w szkole.
    id: 'space', name: 'Planety i gwiazdy', icon: '🪐', tiers: [4, 6],
    // Poziom „Po kolei”: te słowa (wg pola pl) w tej kolejności – Układ Słoneczny od Słońca.
    order: ['Słońce', 'Merkury', 'Wenus', 'Ziemia', 'Mars', 'Jowisz', 'Saturn', 'Uran', 'Neptun'],
    orderName: 'Po kolei od Słońca', orderIcon: '☀️',
    // co mówi żółwik przy kolejnym słowie (i = numer w kolejności, od 0)
    orderTip: i => i === 0 ? 'Najpierw Słońce – gwiazda w środku Układu Słonecznego ☀️' : `To ${i}. planeta od Słońca 🪐`,
    items: [
      ['Słońce', 'Sun', '☀️'], ['Merkury', 'Mercury', '🌑'], ['Wenus', 'Venus', '🟡'], ['Ziemia', 'Earth', '🌍'],
      ['Księżyc', 'Moon', '🌙'], ['Mars', 'Mars', '🔴'], ['Jowisz', 'Jupiter', '🟠'], ['Saturn', 'Saturn', '🪐'],
      ['Uran', 'Uranus', '🟢'], ['Neptun', 'Neptune', '🔵'], ['Pluton', 'Pluto', '🟤'],
      ['gwiazda', 'star', '⭐'], ['planeta', 'planet', '🌏'], ['kometa', 'comet', '☄️'], ['asteroida', 'asteroid', '🪨'],
      ['spadająca gwiazda', 'shooting star', '🌠'], ['galaktyka', 'galaxy', '🌌'], ['Droga Mleczna', 'Milky Way', '💫'],
      ['czarna dziura', 'black hole', '⚫'], ['Gwiazda Polarna', 'North Star', '🌟'], ['gwiazdozbiór', 'constellation', '✨'],
    ],
  },
  {
    id: 'colors', name: 'Kolory', icon: '🎨', tiers: [4, 6],
    items: [
      { pl: 'czerwony', en: 'red', color: '#e53935' }, { pl: 'zielony', en: 'green', color: '#43a047' },
      { pl: 'niebieski', en: 'blue', color: '#1e88e5' }, { pl: 'żółty', en: 'yellow', color: '#fdd835' },
      { pl: 'czarny', en: 'black', color: '#212121' }, { pl: 'biały', en: 'white', color: '#ffffff' },
      { pl: 'różowy', en: 'pink', color: '#f48fb1' }, { pl: 'fioletowy', en: 'purple', color: '#8e24aa' },
      { pl: 'pomarańczowy', en: 'orange', color: '#fb8c00' }, { pl: 'brązowy', en: 'brown', color: '#795548' },
      { pl: 'szary', en: 'grey', color: '#9e9e9e' }, { pl: 'złoty', en: 'gold', color: 'linear-gradient(135deg,#fff3a0,#d4a017 55%,#fff3a0)' },
      { pl: 'srebrny', en: 'silver', color: 'linear-gradient(135deg,#ffffff,#a8a8a8 55%,#f0f0f0)' },
    ],
  },
  {
    // Krótkie zdania: 'e' może zawierać dwa emoji – wyświetlają się obok siebie.
    id: 'sentences', name: 'Zdania', icon: '💬', tiers: [12, 18], kind: 'sentence',
    items: [
      ['Ala ma kota.', 'Ala has a cat.', '👧🐱'], ['Kot pije mleko.', 'The cat drinks milk.', '🐱🥛'],
      ['Pada deszcz.', 'It is raining.', '🌧️☂️'], ['Lis jest rudy.', 'The fox is red.', '🦊🧡'],
      ['Mysz je ser.', 'The mouse eats cheese.', '🐭🧀'], ['Mam dwa koty.', 'I have two cats.', '🐱🐱'],
      ['Mam nowy rower.', 'I have a new bike.', '🚲✨'], ['Tata jedzie autem.', 'Dad drives a car.', '👨🚗'],
      ['To jest mój dom.', 'This is my house.', '🏠❤️'], ['Pies ma piłkę.', 'The dog has a ball.', '🐶⚽'],
      ['Mama robi zupę.', 'Mum makes soup.', '👩🍲'], ['Ryba pływa w wodzie.', 'The fish swims in water.', '🐟💧'],
      ['Ptak siedzi na drzewie.', 'A bird sits on a tree.', '🐦🌳'], ['Słońce świeci.', 'The sun is shining.', '☀️✨'],
      ['Lubię lody.', 'I like ice cream.', '😋🍦'], ['Żaba skacze.', 'The frog jumps.', '🐸⬆️'],
      ['Sowa śpi w dzień.', 'The owl sleeps in the day.', '🦉💤'], ['Idę do szkoły.', 'I go to school.', '🚶🏫'],
      ['Jem jabłko.', 'I eat an apple.', '😋🍎'], ['Kura znosi jajka.', 'The hen lays eggs.', '🐔🥚'],
      ['Koń biega po łące.', 'The horse runs in the meadow.', '🐴🌼'], ['Zima jest biała.', 'Winter is white.', '❄️⛄'],
      ['Babcia piecze ciasto.', 'Grandma bakes a cake.', '👵🎂'], ['Gramy w piłkę.', 'We play football.', '⚽🙂'],
      ['Motyl lata nad kwiatem.', 'A butterfly flies over a flower.', '🦋🌸'], ['Słoń jest duży.', 'The elephant is big.', '🐘⬆️'],
      ['Mój kot jest mały.', 'My cat is small.', '🐱🤏'], ['Mama czyta książkę.', 'Mum reads a book.', '👩📖'],
      ['Dziś jest ładna pogoda.', 'The weather is nice today.', '☀️🙂'], ['Kocham moją rodzinę.', 'I love my family.', '❤️🏠'],
      ['To jest kot.', 'This is a cat.', '👉🐱'], ['Lato jest gorące.', 'Summer is hot.', '🏖️☀️'],
      ['Wiewiórka ma orzechy.', 'The squirrel has nuts.', '🐿️🌰'], ['Pingwin lubi lód.', 'The penguin likes ice.', '🐧🧊'],
    ],
  },
];

// Zamiana tablic ['pl','en','emoji'] na obiekty.
window.CATEGORIES.forEach(cat => {
  cat.items = cat.items.map(it => Array.isArray(it) ? { pl: it[0], en: it[1], e: it[2] } : it);
});
