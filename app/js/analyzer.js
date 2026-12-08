/* ============================================================
   Анализатор идиом
   1) точное/нечёткое совпадение с корпусом;
   2) эвристическая разметка незнакомого материала:
      язык, тема, аспекты менталитета, символы, грамматика.
   ============================================================ */
(function () {
  "use strict";

  const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(AR_DIACRITICS, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/ё/g, "е")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectLanguage(text) {
    if (/[\u0600-\u06FF]/.test(text)) return "ar";
    if (/[А-Яа-яЁё]/.test(text)) return "ru";
    return "en";
  }

  function tokenSet(text) {
    return new Set(normalize(text).split(" ").filter(Boolean));
  }

  function jaccard(a, b) {
    const A = tokenSet(a), B = tokenSet(b);
    if (!A.size || !B.size) return 0;
    let inter = 0;
    for (const t of A) if (B.has(t)) inter++;
    return inter / (A.size + B.size - inter);
  }

  function containment(a, b) {
    const A = normalize(a), B = normalize(b);
    if (!A || !B) return 0;
    if (A === B) return 1;
    if (A.length > 5 && B.length > 5 && (A.includes(B) || B.includes(A))) {
      return Math.min(A.length, B.length) / Math.max(A.length, B.length);
    }
    return 0;
  }

  function findCorpusMatch(text, lang) {
    const n = normalize(text);
    let exact = null;
    let best = { score: 0, item: null };
    for (const item of window.IDIOM_CORPUS) {
      if (lang && item.lang !== lang) continue;
      const ni = normalize(item.idiom);
      if (ni === n) { exact = item; break; }
      const score = Math.max(jaccard(n, ni), containment(n, ni));
      if (score > best.score) best = { score, item };
    }
    return { exact, fuzzy: best.score >= 0.64 ? best : null };
  }

  /* ---------------- эвристические словари ---------------- */

  const SYMBOL_WORDS = {
    hand: ["рук", "ладон", "длан", "пальц", "hand", "palm", "finger", "يد", "ايد", "كف", "صوابع", "اصابع"],
    eye: ["глаз", "око", "eye", "eyes", "عين", "عيون"],
    head: ["голов", "head", "راس", "رأس", "دماغ"],
    heart: ["сердц", "heart", "قلب"],
    blood: ["кров", "blood", "دم"],
    tongue: ["язык", "tongue", "لسان"],
    leg: ["ног", "leg", "legs", "رجل", "رجلين"],
    ear: ["ух", "ear", "ears", "ودن", "ودان", "اذن", "آذان"],
    forehead: ["лоб", "forehead"],
    face: ["лиц", "face", "وش", "وجه"],
    soul: ["душ", "soul", "روح"],
    tear: ["слез", "слёз", "tear", "tears", "دمع", "دموع"],
    lips: ["губ", "lips", "شفايف", "شفتين"],
    wound: ["ран", "wound", "بطحة", "جرح"],
    hump: ["горб", "hump", "سنام"],
    blindness: ["слеп", "blind", "اعمى", "عمي"],
    bread: ["хлеб", "bread", "عيش", "خبز"],
    salt: ["сол", "salt", "ملح"],
    porridge: ["каш", "porridge", "عصيدة"],
    cabbage_soup: ["щи", "cabbage"],
    pie: ["пирог", "pie", "فطير"],
    butter: ["масл", "butter", "زبدة"],
    egg: ["яйц", "яиц", "egg", "بيض", "بيضة"],
    cake: ["торт", "кекс", "cake", "كيك", "كيكة"],
    tea: ["чай", "tea", "شاي"],
    coffee: ["кофе", "coffee", "قهوة", "بن"],
    milk: ["молок", "milk", "لبن", "حليب"],
    honey: ["мед", "мёд", "honey", "عسل"],
    fish: ["рыб", "fish", "سمك", "سمكة"],
    apricot: ["абрикос", "apricot", "مشمش"],
    onion: ["лук", "onion", "بصل", "بصلة"],
    yogurt: ["йогурт", "yogurt", "زبادي", "لبن"],
    soup: ["суп", "soup", "شوربة", "شربة"],
    apple: ["яблок", "apple", "تفاح", "تفاحة"],
    dog: ["собак", "пёс", "пес", "dog", "كلب"],
    cat: ["кош", "кот", "cat", "قطة", "قط"],
    wolf: ["волк", "wolf", "ديب", "ذئب"],
    goose: ["гус", "goose", "وز", "إوز"],
    camel: ["верблюд", "camel", "جمل"],
    monkey: ["обезьян", "monkey", "قرد"],
    gazelle: ["газел", "gazelle", "غزال"],
    crocodile: ["крокодил", "crocodile", "تمساح"],
    elephant: ["слон", "elephant", "فيل"],
    sparrow: ["вороб", "sparrow", "عصفور"],
    duck: ["утк", "утк", "duck", "بطة", "بط"],
    worm: ["черв", "worm", "دودة", "دود"],
    pig: ["свин", "порос", "pig", "خنزير", "خنزيرة"],
    donkey: ["осёл", "осел", "donkey", "حمار"],
    chicken: ["куриц", "куд", "chicken", "فرخة", "دجاج"],
    bird: ["птиц", "bird", "طير", "عصفور"],
    feather: ["перо", "перь", "feather", "ريش", "ريشة"],
    horse: ["лошад", "конь", "horse", "حصان"],
    house: ["дом", "жилищ", "house", "home", "بيت", "دار"],
    wall: ["стен", "wall", "حيطة", "حيطان", "جدار"],
    door: ["двер", "door", "باب"],
    gate: ["ворот", "gate", "بوابة"],
    stove: ["печ", "stove", "بوتاجاز", "طابونة"],
    plate: ["тарелк", "plate", "طبق"],
    table: ["стол", "table", "ترابيزة", "طربيزة"],
    spoon: ["ложк", "spoon", "معلقة"],
    pot: ["горшок", "котел", "pot", "حلة", "قدر"],
    jar: ["кувшин", "jar", "جرة", "زير"],
    kettle: ["чайник", "kettle", "براد"],
    blanket: ["одеял", "blanket", "لحاف"],
    pocket: ["карман", "pocket", "جيب"],
    bag: ["мешок", "сумк", "bag", "شنطة", "كيس"],
    nail: ["гвозд", "nail", "مسمار"],
    hammer: ["молот", "hammer", "شاكوش"],
    basket: ["корзин", "basket", "سلة", "قفة"],
    sieve: ["сит", "sieve", "غربال"],
    book: ["книг", "book", "كتاب"],
    cover: ["обложк", "cover", "غلاف"],
    wheel: ["колес", "wheel", "عجلة"],
    castle: ["крепост", "замок", "castle", "قلعة"],
    well: ["колодец", "well", "بير"],
    key: ["ключ", "key", "مفتاح"],
    mortar: ["ступ", "mortar", "هون", "جرن"],
    pestle: ["пестик", "pestle", "مدق"],
    road: ["дорог", "road", "طريق", "سكة"],
    path: ["пут", "path", "مسار"],
    forest: ["лес", "forest", "غابة"],
    water: ["вод", "water", "مية", "ماء", "موية"],
    sea: ["мор", "sea", "بحر"],
    river: ["рек", "river", "نهر"],
    pond: ["пруд", "pond", "بركة"],
    stone: ["камен", "stone", "حجر"],
    mountain: ["гора", "горы", "гору", "горой", "горах", "горам", "mountain", "جبل"],
    sky: ["неб", "sky", "سما"],
    cloud: ["облак", "cloud", "سحابة"],
    moon: ["лун", "moon", "قمر"],
    sun: ["солнц", "sun", "شمس"],
    wind: ["ветер", "ветр", "wind", "ريح"],
    storm: ["бур", "storm", "عاصفة"],
    fire: ["огн", "fire", "نار"],
    grass: ["трав", "grass", "نجيلة"],
    tree: ["дерев", "tree", "شجرة"],
    wood: ["древес", "wood", "خشب"],
    garden: ["сад", "garden", "جنينة"],
    fence: ["забор", "fence", "سور"],
    speck: ["соринк", "speck"],
    log: ["бревн", "log"],
    seed: ["семя", "семен", "seed", "بذرة"],
    harvest: ["урожай", "harvest", "حصاد"],
    god: ["бог", "господ", "god", "الله", "ربنا", "رب"],
    devil: ["чёрт", "черт", "дьявол", "devil", "إبليس", "ابليس", "شيطان"],
    paradise: ["рай", "paradise", "جنة"],
    hell: ["ад", "hell", "جهنم"],
    ghost: ["дух", "призрак", "ghost", "عفريت"],
    cross: ["крест", "cross", "صليب"],
    church: ["церков", "church", "كنيسة"],
    mosque: ["мечет", "mosque", "جامع", "مسجد"],
    monastery: ["монастыр", "monastery", "دير"],
    kopeck: ["копейк", "kopeck"],
    ruble: ["рубл", "ruble"],
    penny: ["пенни", "penny"],
    piaster: ["пиастр", "piaster", "قرش"],
    money: ["деньг", "money", "فلوس", "نقود"],
    treasure: ["сокровищ", "treasure", "كنز"],
    white: ["бел", "white", "ابيض", "بيضا"],
    black: ["чёрн", "черн", "black", "اسود", "سودا"],
    blue: ["син", "голуб", "blue", "ازرق"],
    silver: ["серебр", "silver", "فضة", "فضي"],
    gold: ["золот", "gold", "دهب", "ذهب"],
    seven: ["сем", "seven", "سبعة", "سبع"],
    one: ["один", "одн", "one", "واحد", "واحدة"],
    two: ["два", "две", "two", "اتنين"],
    three: ["три", "three", "تلاتة"],
    hundred: ["сто", "hundred", "مية"],
    nine: ["девят", "nine", "تسعة"],
    morning: ["утр", "morning", "صباح"],
    evening: ["вечер", "evening", "مسا"],
    tomorrow: ["завтра", "tomorrow", "بكرة"],
    thursday: ["четверг", "thursday", "خميس"],
    saturday: ["суббот", "saturday", "سبت"],
    year: ["год", "year", "سنة"],
    past: ["прошл", "past", "فات"],
    time: ["время", "time", "وقت"],
    guest: ["гост", "guest", "ضيف", "ضيوف"],
    neighbor: ["сосед", "neighbor", "جار"],
    elder: ["старш", "eld", "كبير"],
    mother: ["мать", "матер", "mother", "أم", "ام"],
    daughter: ["дочь", "дочер", "daughter", "بنت"],
    enemy: ["враг", "enemy", "عدو"],
    friend: ["друг", "friend", "صديق", "صحاب"],
    doctor: ["врач", "доктор", "doctor", "دكتور"],
    business: ["дело", "business", "مصلحة", "شغل"],
    action: ["действ", "поступ", "action", "فعل"],
    word: ["слов", "word", "كلام", "كلمة"],
    pain: ["боль", "pain", "وجع", "ألم"],
    fate: ["судьб", "fate", "قسمة", "نصيب"],
    honor: ["чест", "honor", "شرف"],
    life: ["жизн", "life", "حياة", "عيش"],
    death: ["смерт", "death", "موت", "ميت"],
    hope: ["надежд", "hope", "أمل", "امل"]
  };

  const THEME_WORDS = {
    family: ["семь", "мать", "матер", "отец", "отц", "сын", "дочь", "дочер", "род", "родител", "брат", "сестр", "бабуш", "дед", "family", "mother", "father", "son", "daughter", "brother", "sister", "parent", "child", "blood", "عيلة", "عايلة", "اهل", "أسرة", "اسرة", "ام", "اب", "ابن", "بنت", "ولد", "اخ", "اخت", "جد", "جدة", "دم"],
    work: ["работ", "труд", "дело", "мастер", "делай", "work", "job", "labor", "labour", "task", "cook", "stitch", "practice", "flog", "شغل", "عمل", "صنعة", "تعب"],
    money: ["деньг", "рубл", "копейк", "богат", "бедн", "монет", "цен", "money", "penny", "dollar", "coin", "rich", "poor", "cost", "pay", "فلوس", "قرش", "غني", "فقير", "سعر", "مصاريف"],
    food: ["хлеб", "щи", "каш", "пирог", "суп", "йогурт", "лук", "абрикос", "рыб", "масл", "яблок", "молок", "мед", "food", "bread", "cake", "tea", "butter", "soup", "fish", "apple", "onion", "apricot", "soup", "yogurt", "عيش", "خبز", "شوربة", "زبادي", "بصل", "مشمش", "سمك", "تفاح", "أكل", "اكل"],
    home: ["дом", "стен", "двер", "ворот", "печ", "изб", "квартир", "сосед", "home", "house", "wall", "door", "gate", "castle", "neighbor", "room", "بيت", "دار", "حيطة", "باب", "جار", "غرفة", "قلعة"],
    speech: ["слов", "язык", "реч", "молч", "говор", "сказ", "тайна", "шепот", "word", "speak", "speech", "tongue", "talk", "secret", "say", "lip", "كلام", "كلمة", "لسان", "سر", "قال", "حكي", "صمت"],
    emotions: ["сердц", "кров", "слез", "гнев", "зл", "страх", "люб", "тревог", "радост", "печал", "heart", "blood", "tear", "anger", "fear", "love", "joy", "sad", "anxiety", "قلب", "دم", "دموع", "غضب", "خوف", "حب", "فرح", "حزن", "زعل"],
    friendship: ["друг", "друж", "товарищ", "вместе", "свой", "friend", "friendship", "together", "mate", "صديق", "صحاب", "مع بعض", "حباب"],
    risk: ["риск", "опасн", "осторож", "страх", "смел", "боят", "risk", "danger", "careful", "fear", "brave", "safe", "خطر", "خوف", "حذر", "شجاع"],
    time: ["время", "день", "завтра", "утр", "вечер", "ждать", "год", "никогда", "потом", "time", "day", "tomorrow", "morning", "evening", "wait", "year", "never", "later", "وقت", "يوم", "بكرة", "صباح", "مسا", "استنى", "سنة", "عمر", "بعدين"],
    religion: ["бог", "господ", "чёрт", "черт", "рай", "грех", "молит", "вера", "судьб", "god", "devil", "paradise", "sin", "pray", "faith", "fate", "الله", "ربنا", "إبليس", "ابليس", "جنة", "حرام", "دين", "قسمة", "نصيب"],
    mind: ["ум", "голов", "дум", "мысл", "глуп", "слеп", "mind", "head", "think", "stupid", "smart", "idea", "blind", "عقل", "دماغ", "فكرة", "غبي", "اعمى"],
    danger: ["опас", "угроз", "волк", "смерт", "страх", "danger", "threat", "wolf", "death", "fear", "خطر", "موت", "خوف", "ديب"],
    nature: ["дожд", "ветер", "ветр", "облак", "неб", "солнц", "лун", "лес", "вод", "мор", "реч", "пруд", "трав", "дерев", "яблон", "сад", "бур", "снег", "мороз", "погод", "rain", "wind", "cloud", "sky", "sun", "moon", "forest", "water", "sea", "river", "grass", "tree", "garden", "storm", "weather", "مطر", "ريح", "سحابة", "سما", "شمس", "قمر", "غابة", "مية", "بحر", "نهر", "نجيلة", "شجرة", "جنينة", "عاصفة", "طقس"],
    cunning: ["хитр", "обман", "лжат", "лицемер", "манипул", "cunning", "deceive", "lie", "fake", "manipulate", "حيلة", "كذب", "نفاق", "خداع"],
    hospitality: ["гост", "угощ", "стол", "хлеб", "соль", "сосед", "guest", "treat", "table", "bread", "salt", "neighbor", "ضيف", "عيش", "ملح", "جار", "كرم"],
    health: ["здоров", "болез", "врач", "лекар", "health", "sick", "doctor", "medicine", "صحة", "مرض", "دكتور", "دوا"],
    appearance: ["внешн", "вид", "лиц", "обложк", "одёж", "одежд", "appearance", "look", "face", "cover", "clothes", "شكل", "وش", "لبس", "غلاف"]
  };

  const THEME_DEFAULT_ASPECTS = {
    family: ["family_values", "continuity"],
    work: ["diligence", "patience"],
    money: ["thrift", "pragmatism"],
    food: ["modesty", "pragmatism"],
    home: ["home_values", "hospitality"],
    animals: ["adaptability"],
    body: ["emotionality"],
    speech: ["caution", "directness"],
    emotions: ["emotionality"],
    friendship: ["loyalty", "collectivism"],
    risk: ["caution", "courage"],
    time: ["patience", "time_flex"],
    religion: ["religiosity", "fatalism"],
    mind: ["directness"],
    character: [],
    nature: ["optimism"],
    danger: ["caution"],
    cunning: ["cunning", "humor"],
    hospitality: ["hospitality", "kindness"],
    health: ["pragmatism", "caution"],
    appearance: ["tolerance", "caution"]
  };

  const ASPECT_RULES = [
    { aspects: ["religiosity", "fatalism"], words: ["бог", "господ", "чёрт", "черт", "рай", "грех", "судьб", "авось", "god", "devil", "paradise", "sin", "fate", "الله", "ربنا", "إبليس", "ابليس", "حرام", "قسمة", "نصيب", "جنة"] },
    { aspects: ["family_values", "continuity"], words: ["мать", "матер", "отец", "отц", "сын", "дочь", "дочер", "род", "семь", "mother", "father", "son", "daughter", "family", "blood", "ام", "اب", "ابن", "بنت", "عيلة", "عايلة", "أهل", "اهل", "دم"] },
    { aspects: ["hospitality", "solidarity"], words: ["гост", "сосед", "угощ", "хлеб", "соль", "guest", "neighbor", "bread", "salt", "ضيف", "جار", "عيش", "ملح"] },
    { aspects: ["thrift", "pragmatism"], words: ["деньг", "рубл", "копейк", "цен", "money", "penny", "dollar", "coin", "فلوس", "قرش", "سعر"] },
    { aspects: ["diligence", "patience"], words: ["работ", "труд", "мастер", "work", "labor", "practice", "شغل", "عمل", "صنعة", "تعب"] },
    { aspects: ["caution"], words: ["осторож", "опас", "риск", "боят", "страх", "careful", "danger", "risk", "fear", "safe", "خطر", "حذر", "خوف"] },
    { aspects: ["emotionality"], words: ["сердц", "кров", "слез", "гнев", "люб", "heart", "blood", "tear", "anger", "love", "قلب", "دم", "دموع", "غضب", "زعل"] },
    { aspects: ["collectivism", "solidarity"], words: ["вместе", "рука", "рук", "семер", "сто друзей", "together", "hand", "many", "friend", "يد", "ايد", "مع بعض", "صحاب"] },
    { aspects: ["honor", "shame"], words: ["чест", "стыд", "репутац", "лицо", "honor", "shame", "face", "شرف", "كسوف", "عرق"] },
    { aspects: ["envy"], words: ["завист", "завиду", "сглаз", "envy", "evil eye", "حسد", "حسود", "عين"] },
    { aspects: ["time_flex"], words: ["завтра", "потом", "подожд", "tomorrow", "later", "wait", "بكرة", "بعدين", "استنى"] },
    { aspects: ["directness"], words: ["прям", "слово", "язык", "сказать", "straight", "speak", "word", "tongue", "كلام", "لسان", "صراحة"] },
    { aspects: ["kindness"], words: ["добр", "душа", "белое сердце", "kind", "heart of gold", "قلب ابيض", "ابيض", "طيب"] },
    { aspects: ["experience"], words: ["опыт", "обжёг", "обжег", "укус", "experience", "burn", "bite", "اتلسع", "تجربة"] },
    { aspects: ["futility"], words: ["бесполез", "впустую", "толочь", "мёртв", "мертв", "futile", "dead", "useless", "ميت", "حرام"] },
    { aspects: ["boundaries"], words: ["чужой", "своё дело", "свое дело", "не лезь", "own business", "mind your", "مخص", "تدخل", "بصل"] },
    { aspects: ["privacy", "individualism"], words: ["дом", "крепост", "границ", "home", "castle", "own", "private", "بيت", "قلعة", "خصوصية"] },
    { aspects: ["humor"], words: ["абрикос", "свинь", "крокодил", "четверг", "apricot", "pig", "crocodile", "مشمش", "خنزير", "تمساح"] }
  ];

  function matchesKeyword(text, keyword) {
    const kw = normalize(keyword);
    if (!kw) return false;
    // Для арабского короткие ключи (ام، اب، دم) нельзя искать подстрокой:
    // иначе «كلام» превращается в «мать». Сравниваем с началом слова,
    // отбрасывая определённый артикль ال.
    if (/[\u0600-\u06FF]/.test(kw) && kw.length <= 4 && !kw.includes(" ")) {
      return text.split(" ").some(word => {
        const w = word.startsWith("ال") && word.length > 3 ? word.slice(2) : word;
        return w === kw || (w.startsWith(kw) && w.length <= kw.length + 2);
      });
    }
    return text.includes(kw);
  }

  function collectSymbols(text, lang) {
    const found = [];
    for (const [key, words] of Object.entries(SYMBOL_WORDS)) {
      if (words.some(w => matchesKeyword(text, w))) found.push(key);
    }
    return found.slice(0, 7);
  }

  function guessTheme(text, symbols) {
    let best = { theme: "character", score: 0 };
    for (const [theme, words] of Object.entries(THEME_WORDS)) {
      let score = 0;
      for (const w of words) if (matchesKeyword(text, w)) score++;
      if (score > best.score) best = { theme, score };
    }
    if (best.score === 0 && symbols.length) {
      const cats = new Set(symbols.map(s => (window.SYMBOLS[s] || {}).cat));
      if (cats.has("food")) return "food";
      if (cats.has("household")) return "home";
      if (cats.has("religion")) return "religion";
      if (cats.has("money")) return "money";
      if (cats.has("somatism")) return "body";
      if (cats.has("nature")) return "nature";
      // Животное в идиоме чаще описывает характер, чем образует
      // самостоятельную тему «животные».
      if (cats.has("animal")) return "character";
    }
    return best.theme;
  }

  function guessAspects(text, theme, symbols) {
    const result = new Set(THEME_DEFAULT_ASPECTS[theme] || []);
    for (const rule of ASPECT_RULES) {
      if (rule.words.some(w => matchesKeyword(text, w))) {
        rule.aspects.forEach(a => result.add(a));
      }
    }
    if (symbols.includes("heart") || symbols.includes("tear")) result.add("emotionality");
    if (symbols.includes("hand") && theme === "work") result.add("collectivism");
    if (symbols.includes("god")) { result.add("religiosity"); result.add("fatalism"); }
    return Array.from(result).slice(0, 4);
  }

  function guessGrammar(text, lang) {
    const t = text.trim();
    const words = t.split(/\s+/).filter(Boolean);
    if (lang === "ar") {
      if (/[؟?]$/.test(t)) {
        return { grammar: "question", note: "вопросительная интонация; в арабском письме — знак ؟" };
      }
      if (/(^|\s)ما\s+\S+ش(\s|$)/.test(t) || /ش(\s|$)/.test(t) && /(^|\s)ما(\s|$)/.test(t)) {
        return { grammar: "dialect", note: "египетское циркумфиксное отрицание ما ... ش" };
      }
      if (/(^|\s)(يا|بلاش)(\s|$)/.test(t)) {
        return { grammar: "imperative", note: "обращение يا или запрет بلاش + побуждение" };
      }
      if (/(اللي|الذي|التي)/.test(t)) {
        return { grammar: "sentence", note: "относительная конструкция с اللي / الذي" };
      }
      if (/(زي|أكتر|اكتر|قد|قبل)/.test(t)) {
        return { grammar: "comparative", note: "сравнительная или количественная модель (زي، قد، قبل)" };
      }
      if (words.length <= 4) {
        return { grammar: "nominal", note: "краткая именная формула без глагола" };
      }
      return { grammar: "sentence", note: "развёрнутое предложение с диалектной грамматикой" };
    }
    if (lang === "en") {
      if (/^(don't|do not|never|let|look|hit|speak|mind|make|break|keep|put|save|flog|stop)\b/i.test(t)) {
        const negative = /^(don't|do not|never)\b/i.test(t);
        return { grammar: negative ? "negative" : "imperative", note: negative ? "отрицательный императив в начале фразы" : "побудительная конструкция в начале фразы" };
      }
      if (/(^|\s)(no|not|never|can't|cannot)(\s|$)/i.test(t)) {
        return { grammar: "negative", note: "смысл задаётся отрицанием" };
      }
      if (/\b(as|like)\b.+\b(as|to)\b|\bthan\b|\bbetter\b|\bgreener\b|\blouder\b|\bthicker\b/i.test(t)) {
        return { grammar: "comparative", note: "сравнительная конструкция as...as / like / than" };
      }
      if (/^(the|a|an)\b/i.test(t) && words.length <= 7) {
        return { grammar: "nominal", note: "именная фраза с артиклем и определением" };
      }
      if (/,/.test(t) && words.length > 5) {
        return { grammar: "sentence", note: "две предикативные части, соединённые запятой" };
      }
      return { grammar: words.length <= 4 ? "nominal" : "verbal", note: words.length <= 4 ? "краткая именная формула" : "глагольная или предикативная конструкция" };
    }
    if (/^(не|ни)\b/i.test(t)) {
      return { grammar: "negative", note: "отрицание в начале высказывания" };
    }
    if (/^(береги|положись|семь|тише|точи|лей|держи|знай|иди|смотри|учись)\b/i.test(t)) {
      return { grammar: "imperative", note: "побудительная форма глагола" };
    }
    if (/\bкак\b|\bчем\b|\bлучше\b|\bдальше\b|\bмудренее\b|\bтише\b/i.test(t)) {
      return { grammar: "comparative", note: "сравнительный оборот или сравнительная степень" };
    }
    if (/, а |\s—\s/.test(t)) {
      return { grammar: "antithesis", note: "противопоставление двух частей" };
    }
    if (/[?]$/.test(t)) {
      return { grammar: "question", note: "вопросительная форма" };
    }
    if (/(?:^|\s)[а-яё]+(?:ть|ться|ешь|ишь|ет|ит|ут|ют|ал|ял|ил|ел|ла|ло|ли)(?=\s|$|[.,!?;:—])/i.test(t)) {
      return { grammar: "verbal", note: "в основе — глагольная форма или глагольное сказуемое" };
    }
    if (words.length <= 4) {
      return { grammar: "nominal", note: "краткая именная формула" };
    }
    return { grammar: "sentence", note: "развёрнутое предложение с обобщённым смыслом" };
  }

  function heuristic(text, lang) {
    const n = normalize(text);
    const symbols = collectSymbols(n, lang);
    const theme = guessTheme(n, symbols);
    const aspects = guessAspects(n, theme, symbols);
    const g = guessGrammar(text, lang);
    const symbolLabels = symbols.map(s => (window.SYMBOLS[s] || {}).label).filter(Boolean);
    const confidence = Math.min(0.58, 0.26 + (theme !== "character" ? 0.08 : 0) + Math.min(symbols.length, 3) * 0.04 + Math.min(aspects.length, 3) * 0.03);
    return {
      id: null,
      lang,
      idiom: text,
      translit: "",
      literal: "—",
      meaning: "Значение не найдено в корпусе: идиома размечена эвристически и требует проверки.",
      theme,
      aspects,
      concept: null,
      symbols,
      grammar: g.grammar,
      grammarNote: "Автоматическая оценка: " + g.note,
      imagery: symbolLabels.length ? "Образный ряд: " + symbolLabels.join(", ") + "." : "Образный ряд не распознан автоматически.",
      note: "Эвристическая разметка. Проверьте значение, тему и аспекты вручную или уточните по словарю.",
      status: "heuristic",
      confidence
    };
  }

  function analyzeText(raw, langHint) {
    const text = String(raw || "").trim();
    if (!text) return null;
    const lang = langHint && langHint !== "auto" ? langHint : detectLanguage(text);
    const { exact, fuzzy } = findCorpusMatch(text, lang);
    if (exact) {
      return {
        input: text, lang, status: "corpus", confidence: 1,
        matchedId: exact.id, matched: exact,
        data: Object.assign({}, exact, { idiom: text, status: "corpus", confidence: 1 }),
        explanation: "Точное совпадение с корпусом: «" + exact.idiom + "» (" + window.LANG_META[exact.lang].label + ")."
      };
    }
    if (fuzzy) {
      const data = Object.assign({}, fuzzy.item, {
        idiom: text,
        status: "fuzzy",
        confidence: Math.min(0.86, 0.55 + fuzzy.score * 0.35),
        note: "Близкое совпадение с корпусной идиомой «" + fuzzy.item.idiom + "». Проверьте, не вариант ли это той же единицы."
      });
      return {
        input: text, lang, status: "fuzzy", confidence: data.confidence,
        matchedId: fuzzy.item.id, matched: fuzzy.item, data,
        explanation: "Похоже на корпусную идиому «" + fuzzy.item.idiom + "» (сходство " + Math.round(fuzzy.score * 100) + "%)."
      };
    }
    const data = heuristic(text, lang);
    return {
      input: text, lang, status: "heuristic", confidence: data.confidence,
      matchedId: null, matched: null, data,
      explanation: "Совпадений в корпусе нет — применена эвристическая разметка. Значение и часть признаков требуют проверки."
    };
  }

  function suggestEquivalents(item, limit, sourcePool) {
    if (!item) return [];
    const pool = (sourcePool || window.IDIOM_CORPUS).filter(x => x.lang !== item.lang && x.id !== item.id);
    const scored = pool.map(x => ({ item: x, score: quickSimilarity(item, x) }))
      .sort((a, b) => b.score - a.score);
    return scored.slice(0, limit || 5);
  }

  function quickSimilarity(a, b) {
    let s = 0;
    if (a.concept && b.concept && a.concept === b.concept) s += 55;
    if (a.theme === b.theme) s += 18;
    const sharedAspects = (a.aspects || []).filter(x => (b.aspects || []).includes(x));
    s += Math.min(15, sharedAspects.length * 5);
    const sharedSymbols = (a.symbols || []).filter(x => (b.symbols || []).includes(x));
    s += Math.min(12, sharedSymbols.length * 6);
    return Math.min(99, s);
  }

  window.IdiomAnalyzer = {
    normalize, detectLanguage, findCorpusMatch, analyzeText,
    heuristic, suggestEquivalents, quickSimilarity
  };
})();
