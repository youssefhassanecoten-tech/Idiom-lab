/* ============================================================
   Корпус идиом: RU · EN · AR-EG
   Поля:
   literal  — буквальный перевод / образ по-русски
   meaning  — актуальное значение
   theme    — тематическая группа
   aspects  — черты национального менталитета
   concept  — смысловой узел для межъязыкового сопоставления
   symbols  — ключи из SYMBOLS
   grammar  — ключ из GRAMMAR
   ============================================================ */

window.IDIOM_CORPUS = [
  /* ---------------- РУССКИЙ ---------------- */
  {
    id: "ru-01", lang: "ru", idiom: "не в своей тарелке",
    literal: "находиться не в своей тарелке",
    meaning: "чувствовать себя неловко, неуютно, не на месте",
    theme: "emotions", aspects: ["emotionality", "sensitivity"], concept: "discomfort",
    symbols: ["plate", "table"], grammar: "prepositional",
    grammarNote: "отрицание «не» + предложно-падежная форма «в своей тарелке»",
    imagery: "человек оказался не за своим прибором, вне привычного места за столом",
    note: "Бытовая посуда становится мерой психологического комфорта: «своя тарелка» — это своя среда."
  },
  {
    id: "ru-02", lang: "ru", idiom: "как рыба в воде",
    literal: "как рыба в воде",
    meaning: "чувствовать себя уверенно, свободно, в своей стихии",
    theme: "character", aspects: ["adaptability", "optimism"], concept: "adaptation",
    symbols: ["fish", "water"], grammar: "comparative",
    grammarNote: "сравнительный оборот «как + существительное»",
    imagery: "рыба в родной стихии — естественное и безошибочное движение",
    note: "Тот же образ, что в английском like a duck to water, но с рыбой вместо утки."
  },
  {
    id: "ru-03", lang: "ru", idiom: "без труда не выловишь и рыбку из пруда",
    literal: "без работы не поймаешь даже маленькую рыбу из пруда",
    meaning: "любое дело требует усилий; лёгкого результата не бывает",
    theme: "work", aspects: ["diligence", "patience"], concept: "effort_reward",
    symbols: ["fish", "pond"], grammar: "sentence",
    grammarNote: "обобщённо-личное предложение с отрицанием и союзом «и»",
    imagery: "крестьянский труд: пруд, рыба, снасть и необходимость потрудиться",
    note: "Рыбалка как базовая трудовая метафора; ср. арабское «кто сеет, тот пожинает»."
  },
  {
    id: "ru-04", lang: "ru", idiom: "работа не волк, в лес не убежит",
    literal: "работа — не волк, в лес не уйдёт",
    meaning: "работу можно отложить; она не исчезнет",
    theme: "work", aspects: ["patience", "time_flex", "fatalism"], concept: "work_delay",
    symbols: ["wolf", "forest"], grammar: "sentence",
    grammarNote: "отрицательное сравнение «не волк» + будущее время",
    imagery: "дикий волк, уходящий в лес, противопоставлен работе, которая остаётся",
    note: "Ироническая формула трудовой прокрастинации; в ней сталкиваются долг и спокойствие."
  },
  {
    id: "ru-05", lang: "ru", idiom: "семеро одного не ждут",
    literal: "семь человек не ждут одного",
    meaning: "коллектив не задерживается ради одного человека",
    theme: "friendship", aspects: ["collectivism", "solidarity"], concept: "teamwork_waiting",
    symbols: ["seven", "one"], grammar: "sentence",
    grammarNote: "числительное + отрицание + обобщённое настоящее время",
    imagery: "семь как полнота группы, один как отклонение от общего ритма",
    note: "Числовая модель коллектива: большинство задаёт темп, меньшинство подстраивается."
  },
  {
    id: "ru-06", lang: "ru", idiom: "не имей сто рублей, а имей сто друзей",
    literal: "не имей сто рублей, а имей сто друзей",
    meaning: "друзья ценнее денег и материального богатства",
    theme: "friendship", aspects: ["collectivism", "loyalty"], concept: "friends_over_money",
    symbols: ["hundred", "ruble"], grammar: "antithesis",
    grammarNote: "два императива с отрицанием и противительным «а»",
    imagery: "сто монет противопоставлены ста друзьям как двум видам капитала",
    note: "Деньги здесь конкретны (рубль), а дружба измеряется той же сотней — количественная симметрия."
  },
  {
    id: "ru-07", lang: "ru", idiom: "дома и стены помогают",
    literal: "дома даже стены помогают",
    meaning: "в родном доме легче, спокойнее и увереннее",
    theme: "home", aspects: ["home_values", "collectivism"], concept: "home_support",
    symbols: ["wall", "house"], grammar: "sentence",
    grammarNote: "обобщённо-личное предложение с усилительной частицей «и»",
    imagery: "стены как живые союзники, поддерживающие человека",
    note: "Дом наделяется агентностью: пространство способно помогать."
  },
  {
    id: "ru-08", lang: "ru", idiom: "щи да каша — пища наша",
    literal: "щи и каша — наша еда",
    meaning: "простая, привычная пища вполне достаточна",
    theme: "food", aspects: ["modesty", "pragmatism"], concept: "simple_food",
    symbols: ["cabbage_soup", "porridge"], grammar: "parallel",
    grammarNote: "именная параллельная конструкция с ритмическим повтором",
    imagery: "два базовых блюда русской кухни как формула скромного достатка",
    note: "Не бедность, а осознанная норма: простое противопоставлено изысканному."
  },
  {
    id: "ru-09", lang: "ru", idiom: "хлеб всему голова",
    literal: "хлеб — голова всего",
    meaning: "хлеб — основа жизни и главная ценность на столе",
    theme: "food", aspects: ["pragmatism", "modesty"], concept: "bread_staple",
    symbols: ["bread"], grammar: "nominal",
    grammarNote: "метафорическое именное предложение «X — голова Y»",
    imagery: "хлеб как голова, то есть глава и начало всего живого",
    note: "Гастрономическая метонимия: продукт становится мерой жизни."
  },
  {
    id: "ru-10", lang: "ru", idiom: "не красна изба углами, а красна пирогами",
    literal: "изба красива не углами, а пирогами",
    meaning: "дом ценят не по внешнему виду, а по гостеприимству и угощению",
    theme: "hospitality", aspects: ["hospitality", "pragmatism"], concept: "hospitality_action",
    symbols: ["house", "pie"], grammar: "antithesis",
    grammarNote: "двойное отрицание и противопоставление «не..., а...»",
    imagery: "убранство избы противопоставлено запаху и вкусу пирогов",
    note: "Красота дома проверяется столом: архитектура уступает пище."
  },
  {
    id: "ru-11", lang: "ru", idiom: "гость в дом — радость в дом",
    literal: "гость в дом — радость в дом",
    meaning: "приход гостя приносит в дом радость",
    theme: "hospitality", aspects: ["hospitality", "collectivism"], concept: "guest_joy",
    symbols: ["guest", "house"], grammar: "parallel",
    grammarNote: "симметричная именная формула с повтором «в дом»",
    imagery: "гость как переносчик радости через порог дома",
    note: "Гостеприимство здесь не усилие, а источник эмоционального обогащения."
  },
  {
    id: "ru-12", lang: "ru", idiom: "слово не воробей, вылетит — не поймаешь",
    literal: "слово — не воробей: выпустишь — не поймаешь",
    meaning: "сказанное нельзя вернуть; нужно следить за речью",
    theme: "speech", aspects: ["caution", "restraint"], concept: "speech_irreversible",
    symbols: ["sparrow", "word"], grammar: "conditional",
    grammarNote: "отрицательное сравнение + условно-временная конструкция",
    imagery: "слово уподоблено птице, которая улетает из рук",
    note: "Живая природа даёт модель необратимости речи; ср. арабские «стены с ушами»."
  },
  {
    id: "ru-13", lang: "ru", idiom: "семь раз отмерь, один раз отрежь",
    literal: "семь раз измерь, один раз разрежь",
    meaning: "тщательно проверь решение, прежде чем действовать",
    theme: "work", aspects: ["caution", "pragmatism"], concept: "measure_caution",
    symbols: ["seven", "one"], grammar: "imperative",
    grammarNote: "два императива, числовая антитеза семь : один",
    imagery: "портной или плотник: измерение предшествует необратимому разрезу",
    note: "Трудовая операция становится моделью рационального решения."
  },
  {
    id: "ru-14", lang: "ru", idiom: "тише едешь — дальше будешь",
    literal: "тише поедешь — дальше окажешься",
    meaning: "не спеши: терпение и осторожность помогают достичь большего",
    theme: "time", aspects: ["patience", "caution", "pragmatism"], concept: "slow_success",
    symbols: ["road"], grammar: "comparative",
    grammarNote: "сравнительная степень + условно-следственная связь",
    imagery: "дорога, на которой скорость движения определяет дальность пути",
    note: "Пространственная метафора времени: медленность не отставание, а стратегия."
  },
  {
    id: "ru-15", lang: "ru", idiom: "положиться на авось",
    literal: "положиться на «авось»",
    meaning: "надеяться на случай, действовать без гарантии",
    theme: "time", aspects: ["fatalism", "optimism"], concept: "hope_chance",
    symbols: ["fate"], grammar: "verbal",
    grammarNote: "глагол + предложная форма с субстантивированной частицей «авось»",
    imagery: "непереводимое «авось» — слепая надежда, что всё как-нибудь обойдётся",
    note: "Ключевое слово русской картины мира; в английском ближе к «hope for the best», в арабском — к упованию на Бога."
  },
  {
    id: "ru-16", lang: "ru", idiom: "Бог дал, Бог взял",
    literal: "Бог дал, Бог взял",
    meaning: "всё в жизни даётся и отнимается высшей волей",
    theme: "religion", aspects: ["religiosity", "fatalism"], concept: "divine_will",
    symbols: ["god"], grammar: "parallel",
    grammarNote: "параллелизм с повтором подлежащего и противопоставлением глаголов",
    imagery: "рука Бога как источник и изъятие блага",
    note: "Религиозная формула смирения; ср. английское man proposes, God disposes."
  },
  {
    id: "ru-17", lang: "ru", idiom: "чему быть, того не миновать",
    literal: "что должно случиться, того не избежать",
    meaning: "от судьбы не уйти",
    theme: "time", aspects: ["fatalism", "patience"], concept: "inevitability",
    symbols: ["fate"], grammar: "negative",
    grammarNote: "относительное «чему... того» + отрицание «не миновать»",
    imagery: "судьба как неизбежная траектория, которую нельзя обойти",
    note: "Фатализм выражен грамматически: будущее уже задано, человеку остаётся принять."
  },
  {
    id: "ru-18", lang: "ru", idiom: "душа в душу",
    literal: "душа в душу",
    meaning: "в полном согласии, понимании и близости",
    theme: "friendship", aspects: ["emotionality", "loyalty"], concept: "harmony",
    symbols: ["soul"], grammar: "prepositional",
    grammarNote: "тавтологическая предложная формула с повтором «душа»",
    imagery: "одна душа помещена внутрь другой — граница между людьми исчезает",
    note: "Идеал близости мыслится не как договор, а как взаимопроникновение."
  },
  {
    id: "ru-19", lang: "ru", idiom: "за словом в карман не лезет",
    literal: "не лезет за словом в карман",
    meaning: "находчив в речи, быстро и метко отвечает",
    theme: "speech", aspects: ["directness", "cunning"], concept: "eloquence",
    symbols: ["pocket", "word"], grammar: "negative",
    grammarNote: "отрицание при глаголе движения + предметная метафора кармана",
    imagery: "слова заранее лежат в кармане, как инструмент под рукой",
    note: "Речевая находчивость описывается через бытовой жест; ср. арабское «что на сердце, то на языке»."
  },
  {
    id: "ru-20", lang: "ru", idiom: "в тихом омуте черти водятся",
    literal: "в тихом омуте водятся черти",
    meaning: "тихий с виду человек может быть опасен; скрытность таит угрозу",
    theme: "danger", aspects: ["caution", "restraint"], concept: "hidden_danger",
    symbols: ["devil", "pond"], grammar: "sentence",
    grammarNote: "обобщённо-личное предложение с пространственной моделью",
    imagery: "спокойная вода скрывает нечистую силу на дне",
    note: "Тишина не равна безопасности; ср. английское still waters run deep."
  },
  {
    id: "ru-21", lang: "ru", idiom: "утро вечера мудренее",
    literal: "утро мудрее вечера",
    meaning: "решение лучше принимать на свежую голову, после отдыха",
    theme: "time", aspects: ["patience", "optimism"], concept: "morning_wisdom",
    symbols: ["morning", "evening"], grammar: "comparative",
    grammarNote: "сравнительная степень «мудренее» и временная пара утро/вечер",
    imagery: "сутки как смена состояний разума: вечер устал, утро ясно",
    note: "Время суток наделяется познавательной силой."
  },
  {
    id: "ru-22", lang: "ru", idiom: "сердце не на месте",
    literal: "сердце не на своём месте",
    meaning: "сильно тревожиться, предчувствовать недоброе",
    theme: "emotions", aspects: ["emotionality", "sensitivity"], concept: "anxiety",
    symbols: ["heart"], grammar: "negative",
    grammarNote: "отрицание + предложно-падежная локализация «не на месте»",
    imagery: "сердце сместилось, потеряло точку опоры",
    note: "Тревога телесна: чувство описывается как нарушение пространственного порядка."
  },
  {
    id: "ru-23", lang: "ru", idiom: "волков бояться — в лес не ходить",
    literal: "если боишься волков, не ходи в лес",
    meaning: "нельзя добиться результата, если боишься трудностей",
    theme: "risk", aspects: ["courage", "caution"], concept: "fear_action",
    symbols: ["wolf", "forest"], grammar: "conditional",
    grammarNote: "условно-обобщённая конструкция с инфинитивом и отрицанием",
    imagery: "лес как зона риска, волк как персонифицированная опасность",
    note: "Страх не отменяет опасности, но делает действие невозможным."
  },
  {
    id: "ru-24", lang: "ru", idiom: "в гостях хорошо, а дома лучше",
    literal: "в гостях хорошо, а дома лучше",
    meaning: "родной дом лучше любого гостеприимства",
    theme: "home", aspects: ["home_values", "privacy"], concept: "home_best",
    symbols: ["guest", "house"], grammar: "comparative",
    grammarNote: "сравнительная конструкция «хорошо..., а... лучше»",
    imagery: "чужой дом приятен, но своё пространство остаётся высшей ценностью",
    note: "Гостеприимство не отменяет ценность собственного дома."
  },
  {
    id: "ru-25", lang: "ru", idiom: "копейка рубль бережёт",
    literal: "копейка сохраняет рубль",
    meaning: "малая экономия складывается в большой достаток",
    theme: "money", aspects: ["thrift", "pragmatism"], concept: "thrift",
    symbols: ["kopeck", "ruble"], grammar: "sentence",
    grammarNote: "именное предложение с олицетворением копейки",
    imagery: "малая монета «охраняет» большую — иерархия денег",
    note: "Конкретные номиналы делают бережливость наглядной; ср. английское penny и арабский пиастр."
  },
  {
    id: "ru-26", lang: "ru", idiom: "после дождичка в четверг",
    literal: "после дождичка в четверг",
    meaning: "неизвестно когда; скорее всего никогда",
    theme: "time", aspects: ["fatalism", "humor", "time_flex"], concept: "false_promise",
    symbols: ["rain", "thursday"], grammar: "prepositional",
    grammarNote: "предложная конструкция с уменьшительным «дождичек»",
    imagery: "дождь в конкретный день недели — нарочито невероятное условие",
    note: "Ирония над обещаниями; ср. английское when pigs fly и египетское «завтра в абрикосах»."
  },
  {
    id: "ru-27", lang: "ru", idiom: "в чужом глазу соринку видит, а в своём бревна не замечает",
    literal: "в чужом глазу замечает соринку, а в своём не видит бревна",
    meaning: "человек охотно осуждает чужие мелкие недостатки, не замечая своих крупных",
    theme: "character", aspects: ["hypocrisy", "directness"], concept: "hypocrisy",
    symbols: ["eye", "speck", "log"], grammar: "antithesis",
    grammarNote: "параллельные придаточные с антитезой соринка/бревно",
    imagery: "масштаб предмета обратно пропорционален масштабу собственного недостатка",
    note: "Евангельский образ; ср. английское the pot calling the kettle black и арабского верблюда, не видящего горба."
  },
  {
    id: "ru-28", lang: "ru", idiom: "яблоко от яблони недалеко падает",
    literal: "яблоко падает недалеко от яблони",
    meaning: "ребёнок наследует качества родителей; сходство с родом неизбежно",
    theme: "family", aspects: ["family_values", "continuity"], concept: "family_resemblance",
    symbols: ["apple", "tree"], grammar: "sentence",
    grammarNote: "обобщённое предложение с пространственным отрицанием «недалеко»",
    imagery: "яблоко и яблоня как природная модель рода",
    note: "Садовый образ; ср. английское a chip off the old block и арабский кувшин с дочерью."
  },
  {
    id: "ru-29", lang: "ru", idiom: "береги честь смолоду",
    literal: "береги честь с молодости",
    meaning: "репутацию и достоинство нужно беречь с самого начала жизни",
    theme: "character", aspects: ["honor", "caution"], concept: "honor_shame",
    symbols: ["honor"], grammar: "imperative",
    grammarNote: "императив + временная форма «смолоду»",
    imagery: "честь как имущество, которое можно потерять и уже не вернуть",
    note: "Английское save face описывает стратегию сохранения лица, арабское «кто стыдился — умер» — жёсткий социальный запрет."
  },
  {
    id: "ru-30", lang: "ru", idiom: "кровь кипит",
    literal: "кровь кипит",
    meaning: "человек в сильном гневе или возбуждении",
    theme: "emotions", aspects: ["emotionality", "directness"], concept: "anger",
    symbols: ["blood", "fire"], grammar: "verbal",
    grammarNote: "физиологическая метафора с глаголом состояния",
    imagery: "кровь нагревается до кипения, как жидкость на огне",
    note: "Соматическая модель гнева; ср. английское blood boils и арабское «сжёг кровь»."
  },
  {
    id: "ru-31", lang: "ru", idiom: "лить крокодиловы слёзы",
    literal: "проливать крокодильи слёзы",
    meaning: "лицемерно плакать, изображать сочувствие",
    theme: "emotions", aspects: ["hypocrisy", "emotionality"], concept: "fake_grief",
    symbols: ["crocodile", "tear"], grammar: "verbal",
    grammarNote: "глагол + объект с метафорическим определением",
    imagery: "крокодил, плачущий над жертвой, которую собирается съесть",
    note: "Общая европейская калька; в арабском образ автохтонен и связан с нильским крокодилом."
  },
  {
    id: "ru-32", lang: "ru", idiom: "мой дом — моя крепость",
    literal: "мой дом — моя крепость",
    meaning: "дом — личное защищённое пространство, куда не допускают посторонних",
    theme: "home", aspects: ["privacy", "individualism", "home_values"], concept: "home_fortress",
    symbols: ["house", "castle"], grammar: "nominal",
    grammarNote: "именная метафора тождества «X — Y»",
    imagery: "жилище как укрепление с границей и защитой",
    note: "Калька с английского an Englishman's home is his castle; показывает, как идиома пересекает языки."
  },
  {
    id: "ru-33", lang: "ru", idiom: "не лезь в чужой монастырь со своим уставом",
    literal: "не входи в чужой монастырь со своим уставом",
    meaning: "не навязывай свои правила в чужом пространстве",
    theme: "character", aspects: ["boundaries", "caution"], concept: "meddling",
    symbols: ["monastery", "charter"], grammar: "imperative",
    grammarNote: "отрицательный императив + предложная модель пространства",
    imagery: "монастырь как мир с собственными законами и закрытой территорией",
    note: "Религиозная реалия становится метафорой границ; ср. английское mind your own business и арабский лук."
  },
  {
    id: "ru-34", lang: "ru", idiom: "обжёгшись на молоке, дуешь на воду",
    literal: "обжёгшись на молоке, дуешь на воду",
    meaning: "после неприятного опыта человек становится излишне осторожным",
    theme: "risk", aspects: ["caution", "experience"], concept: "experience_caution",
    symbols: ["milk", "water"], grammar: "conditional",
    grammarNote: "деепричастный оборот + обобщённо-личное настоящее время",
    imagery: "молоко обжигает, и человек начинает дуть даже на холодную воду",
    note: "Пищевой опыт; ср. английское once bitten, twice shy и египетское «обжёгшийся супом дует на йогурт»."
  },
  {
    id: "ru-35", lang: "ru", idiom: "толочь воду в ступе",
    literal: "толочь воду в ступе",
    meaning: "заниматься бесполезным делом, повторять бессмысленные действия",
    theme: "work", aspects: ["futility", "patience"], concept: "futility",
    symbols: ["water", "mortar", "pestle"], grammar: "verbal",
    grammarNote: "глагол + объект + инструмент в предложной форме",
    imagery: "вода не дробится пестиком: усилия есть, результата нет",
    note: "Домашняя утварь делает тщетность физически наглядной."
  },
  {
    id: "ru-36", lang: "ru", idiom: "друзья познаются в беде",
    literal: "друзья узнаются в беде",
    meaning: "истинная дружба проверяется трудностями",
    theme: "friendship", aspects: ["loyalty", "solidarity"], concept: "friend_loyalty",
    symbols: ["friend"], grammar: "sentence",
    grammarNote: "обобщённое предложение с возвратным глаголом",
    imagery: "беда как испытание, проявляющее скрытое качество отношений",
    note: "Социальная формула без вещного образа; ср. английское a friend in need и арабское «между ними хлеб и соль»."
  },
  {
    id: "ru-37", lang: "ru", idiom: "душа нараспашку",
    literal: "душа распахнута",
    meaning: "человек открытый, искренний, ничего не скрывает",
    theme: "character", aspects: ["kindness", "emotionality"], concept: "open_kindness",
    symbols: ["soul"], grammar: "prepositional",
    grammarNote: "предметно-пространственная метафора с наречием «нараспашку»",
    imagery: "душа как одежда или дверь, раскрытая настежь",
    note: "Ср. арабское «белое сердце» и английское heart of gold — три разных материала доброты."
  },
  {
    id: "ru-38", lang: "ru", idiom: "не в деньгах счастье",
    literal: "счастье не в деньгах",
    meaning: "материальное богатство не гарантирует счастья",
    theme: "money", aspects: ["modesty", "optimism"], concept: "wealth_limits",
    symbols: ["money"], grammar: "negative",
    grammarNote: "отрицательная предложная конструкция «не в деньгах»",
    imagery: "счастье находится вне денежного пространства",
    note: "Прямое отрицание денежной детерминации; ср. арабское «довольство — неисчерпаемое сокровище»."
  },
  {
    id: "ru-39", lang: "ru", idiom: "кто рано встаёт, тому Бог подаёт",
    literal: "кто рано встаёт, тому Бог даёт",
    meaning: "ранний и трудолюбивый человек получает награду",
    theme: "work", aspects: ["diligence", "religiosity"], concept: "early_start",
    symbols: ["morning", "god"], grammar: "sentence",
    grammarNote: "обобщённо-личное предложение с относительным «кто... тому»",
    imagery: "ранний подъём как условие божественного воздаяния",
    note: "Трудовая этика соединяется с религиозной санкцией; ср. английское the early bird catches the worm."
  }
];
