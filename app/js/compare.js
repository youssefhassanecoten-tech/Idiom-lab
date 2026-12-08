/* ============================================================
   Сопоставительный движок:
   сходство, различия, образы, грамматика, аспекты менталитета
   ============================================================ */
(function () {
  "use strict";

  const LANGS = ["ru", "en", "ar"];

  function sym(key) {
    return window.SYMBOLS[key] || { label: key, cat: "abstract" };
  }
  function catLabel(key) {
    return window.SYMBOL_CATS[key] || key;
  }
  function labelOf(map, key, fallback) {
    return (map[key] && map[key].label) || fallback || key;
  }
  function uniq(arr) { return Array.from(new Set(arr)); }

  function symbolLabels(item) {
    return (item.symbols || []).map(k => sym(k).label);
  }
  function symbolCats(item) {
    return uniq((item.symbols || []).map(k => sym(k).cat));
  }
  function objectSymbols(item) {
    const cats = new Set(["household", "food", "money", "object"]);
    return (item.symbols || []).filter(k => cats.has(sym(k).cat));
  }
  function objectLabels(item) {
    return objectSymbols(item).map(k => sym(k).label);
  }

  function compare(a, b) {
    if (!a || !b) return null;
    const aspectsA = a.aspects || [];
    const aspectsB = b.aspects || [];
    const symbolsA = a.symbols || [];
    const symbolsB = b.symbols || [];
    const catsA = symbolCats(a);
    const catsB = symbolCats(b);

    const sharedAspects = aspectsA.filter(x => aspectsB.includes(x));
    const sharedSymbols = symbolsA.filter(x => symbolsB.includes(x));
    const sharedCats = catsA.filter(x => catsB.includes(x));
    const sharedObjects = objectLabels(a).filter(x => objectLabels(b).includes(x));
    const sameConcept = !!(a.concept && b.concept && a.concept === b.concept);
    const sameTheme = a.theme === b.theme;
    const sameGrammar = a.grammar === b.grammar;

    let score = 0;
    if (sameConcept) score += 46;
    if (sameTheme) score += 14;
    score += Math.min(18, sharedAspects.length * 6);
    score += Math.min(14, sharedSymbols.length * 7);
    score += Math.min(8, sharedCats.length * 4);
    if (sameGrammar) score += 6;
    if (sameConcept && sameTheme) score += 4;
    score = Math.min(98, score);

    let verdict, verdictTone;
    if (score >= 90) { verdict = "Полные эквиваленты"; verdictTone = "high"; }
    else if (score >= 75) { verdict = "Близкие функциональные эквиваленты"; verdictTone = "good"; }
    else if (score >= 55) { verdict = "Общий смысл, разные образы"; verdictTone = "mid"; }
    else if (score >= 35) { verdict = "Сопоставимые, но разные концепты"; verdictTone = "low"; }
    else { verdict = "Контраст культурных моделей"; verdictTone = "contrast"; }

    const common = [];
    if (sameConcept) {
      common.push({ key: "concept", title: "Общий смысловой узел", text: "«" + labelOf(window.CONCEPTS, a.concept) + "»" });
    }
    if (sameTheme) {
      common.push({ key: "theme", title: "Общая тематическая группа", text: labelOf(window.THEMES, a.theme) });
    }
    if (sharedAspects.length) {
      common.push({ key: "aspects", title: "Общие черты менталитета", text: sharedAspects.map(x => labelOf(window.ASPECTS, x)).join(", ") });
    }
    if (sharedSymbols.length) {
      common.push({ key: "symbols", title: "Совпадающие символы", text: sharedSymbols.map(x => sym(x).label).join(", ") });
    }
    if (sharedCats.length) {
      common.push({ key: "cats", title: "Общие типы образов", text: sharedCats.map(catLabel).join(", ") });
    }
    if (sharedObjects.length) {
      common.push({ key: "objects", title: "Общие бытовые реалии", text: sharedObjects.join(", ") });
    }
    if (sameGrammar) {
      common.push({ key: "grammar", title: "Сходная грамматическая модель", text: labelOf(window.GRAMMAR, a.grammar) });
    }
    if (!common.length) {
      common.push({ key: "none", title: "Совпадающих признаков мало", text: "Перед нами две разные культурные модели; ценность сопоставления — именно в контрасте." });
    }

    const onlySymbolsA = symbolsA.filter(x => !symbolsB.includes(x));
    const onlySymbolsB = symbolsB.filter(x => !symbolsA.includes(x));
    const onlyObjectsA = objectLabels(a).filter(x => !objectLabels(b).includes(x));
    const onlyObjectsB = objectLabels(b).filter(x => !objectLabels(a).includes(x));
    const onlyAspectsA = aspectsA.filter(x => !aspectsB.includes(x));
    const onlyAspectsB = aspectsB.filter(x => !aspectsA.includes(x));
    const onlyCatsA = catsA.filter(x => !catsB.includes(x));
    const onlyCatsB = catsB.filter(x => !catsA.includes(x));

    const differences = [];
    differences.push({
      key: "imagery", title: "Образный ряд",
      text: "«" + (a.imagery || a.idiom) + "» — против «" + (b.imagery || b.idiom) + "»."
    });
    if (onlySymbolsA.length || onlySymbolsB.length) {
      const parts = [];
      if (onlySymbolsA.length) parts.push(window.LANG_META[a.lang].label + ": " + onlySymbolsA.map(x => sym(x).label).join(", "));
      if (onlySymbolsB.length) parts.push(window.LANG_META[b.lang].label + ": " + onlySymbolsB.map(x => sym(x).label).join(", "));
      differences.push({ key: "symbols", title: "Уникальные символы", text: parts.join(" · ") });
    }
    if (onlyCatsA.length || onlyCatsB.length) {
      const parts = [];
      if (onlyCatsA.length) parts.push(window.LANG_META[a.lang].label + ": " + onlyCatsA.map(catLabel).join(", "));
      if (onlyCatsB.length) parts.push(window.LANG_META[b.lang].label + ": " + onlyCatsB.map(catLabel).join(", "));
      differences.push({ key: "cats", title: "Разные образные коды", text: parts.join(" · ") });
    }
    if (onlyObjectsA.length || onlyObjectsB.length) {
      const parts = [];
      if (onlyObjectsA.length) parts.push(window.LANG_META[a.lang].label + ": " + onlyObjectsA.join(", "));
      if (onlyObjectsB.length) parts.push(window.LANG_META[b.lang].label + ": " + onlyObjectsB.join(", "));
      differences.push({ key: "objects", title: "Бытовые реалии", text: parts.join(" · ") });
    }
    if (!sameGrammar) {
      differences.push({
        key: "grammar", title: "Грамматическая структура",
        text: window.LANG_META[a.lang].label + ": " + labelOf(window.GRAMMAR, a.grammar) + " (" + (a.grammarNote || "—") + "). " +
              window.LANG_META[b.lang].label + ": " + labelOf(window.GRAMMAR, b.grammar) + " (" + (b.grammarNote || "—") + ")."
      });
    }
    if (onlyAspectsA.length || onlyAspectsB.length) {
      const parts = [];
      if (onlyAspectsA.length) parts.push(window.LANG_META[a.lang].label + ": " + onlyAspectsA.map(x => labelOf(window.ASPECTS, x)).join(", "));
      if (onlyAspectsB.length) parts.push(window.LANG_META[b.lang].label + ": " + onlyAspectsB.map(x => labelOf(window.ASPECTS, x)).join(", "));
      differences.push({ key: "aspects", title: "Различия в акцентах менталитета", text: parts.join(" · ") });
    }
    if (!sameConcept) {
      differences.push({
        key: "concept", title: "Разные смысловые узлы",
        text: "«" + labelOf(window.CONCEPTS, a.concept, "не определён") + "» против «" + labelOf(window.CONCEPTS, b.concept, "не определён") + "»."
      });
    }

    const langA = window.LANG_META[a.lang].label;
    const langB = window.LANG_META[b.lang].label;
    const conceptText = sameConcept
      ? "обе единицы сходятся в концепте «" + labelOf(window.CONCEPTS, a.concept) + "»"
      : "единицы относятся к разным смысловым узлам (" + labelOf(window.CONCEPTS, a.concept, "не определён") + " / " + labelOf(window.CONCEPTS, b.concept, "не определён") + ")";
    const commonText = sharedAspects.length
      ? "Общими оказываются установки: " + sharedAspects.map(x => labelOf(window.ASPECTS, x)).join(", ") + "."
      : "Общих аспектов менталитета почти нет — различие проходит по ценностной оси.";
    const symbolText = sharedSymbols.length
      ? "Символический код частично совпадает: " + sharedSymbols.map(x => sym(x).label).join(", ") + "."
      : "Символические коды расходятся: " + (symbolLabels(a).join(", ") || "без вещного образа") + " у " + langA.toLowerCase() + " против " + (symbolLabels(b).join(", ") || "без вещного образа") + " у " + langB.toLowerCase() + ".";
    const grammarText = sameGrammar
      ? "Грамматически обе идиомы используют модель «" + labelOf(window.GRAMMAR, a.grammar) + "», что усиливает сходство."
      : "Грамматика различна: " + langA + " — " + labelOf(window.GRAMMAR, a.grammar) + "; " + langB + " — " + labelOf(window.GRAMMAR, b.grammar) + ". Это меняет модус высказывания: от описания образа к совету, запрету или обобщению.";

    const interpretation = "Сопоставление показывает, что " + conceptText + ". " +
      langA + " осмысляет явление через образ «" + (a.imagery || a.idiom) + "», а " + langB + " — через «" + (b.imagery || b.idiom) + "». " +
      commonText + " " + symbolText + " " + grammarText;

    return {
      a, b, score, verdict, verdictTone,
      sameConcept, sameTheme, sameGrammar,
      common, differences, interpretation,
      sharedAspects, sharedSymbols, sharedCats,
      onlySymbolsA, onlySymbolsB,
      onlyObjectsA, onlyObjectsB,
      symbolLabelsA: symbolLabels(a), symbolLabelsB: symbolLabels(b),
      objectLabelsA: objectLabels(a), objectLabelsB: objectLabels(b),
      catLabelsA: catsA.map(catLabel), catLabelsB: catsB.map(catLabel)
    };
  }

  function themeStats(items) {
    const stats = {};
    for (const key of Object.keys(window.THEMES)) {
      stats[key] = { key, total: 0, ru: 0, en: 0, ar: 0, items: [] };
    }
    for (const item of items) {
      if (!stats[item.theme]) {
        stats[item.theme] = { key: item.theme, total: 0, ru: 0, en: 0, ar: 0, items: [] };
      }
      const s = stats[item.theme];
      s.total++;
      if (s[item.lang] !== undefined) s[item.lang]++;
      s.items.push(item);
    }
    return Object.values(stats).filter(s => s.total > 0).sort((x, y) => y.total - x.total);
  }

  function conceptClusters(items) {
    const groups = {};
    for (const item of items) {
      if (!item.concept) continue;
      (groups[item.concept] ||= { ru: [], en: [], ar: [] })[item.lang].push(item);
    }
    return Object.entries(groups).map(([key, langs]) => {
      const langsPresent = LANGS.filter(l => langs[l].length);
      return {
        key, label: labelOf(window.CONCEPTS, key), desc: (window.CONCEPTS[key] || {}).desc || "",
        langs, langsPresent, count: langsPresent.length,
        total: LANGS.reduce((n, l) => n + langs[l].length, 0)
      };
    }).filter(c => c.count >= 2)
      .sort((a, b) => b.count - a.count || b.total - a.total);
  }

  function aspectStats(items) {
    const rows = {};
    for (const key of Object.keys(window.ASPECTS)) {
      rows[key] = { key, label: window.ASPECTS[key].label, desc: window.ASPECTS[key].desc, total: 0, ru: [], en: [], ar: [] };
    }
    for (const item of items) {
      for (const a of item.aspects || []) {
        if (!rows[a]) continue;
        rows[a].total++;
        rows[a][item.lang].push(item);
      }
    }
    return Object.values(rows).map(r => ({
      ...r,
      ruN: r.ru.length, enN: r.en.length, arN: r.ar.length,
      langs: LANGS.filter(l => r[l].length),
      langCount: LANGS.filter(l => r[l].length).length
    })).filter(r => r.total > 0).sort((a, b) => b.total - a.total);
  }

  // Для раздела «общие черты» нужны не единичные совпадения, а
  // устойчивые пересечения: в каждом представленном языке минимум
  // две идиомы (или во всех трёх — по две).
  function meaningfulShared(rows) {
    return rows.filter(r => {
      const counts = [r.ruN, r.enN, r.arN].filter(n => n > 0);
      if (r.langCount < 2) return false;
      return counts.filter(n => n >= 2).length >= 2;
    });
  }

  function topAspects(items, lang, n) {
    const stats = aspectStats(items.filter(x => x.lang === lang));
    return stats.slice(0, n || 5);
  }

  function themeLabel(key) { return labelOf(window.THEMES, key); }
  function conceptLabel(key) { return labelOf(window.CONCEPTS, key, "Не определён"); }
  function aspectLabel(key) { return labelOf(window.ASPECTS, key, key); }
  function grammarLabel(key) { return labelOf(window.GRAMMAR, key, key); }

  window.IdiomCompare = {
    compare, themeStats, conceptClusters, aspectStats, meaningfulShared, topAspects,
    symbolLabels, symbolCats, objectLabels, objectSymbols,
    themeLabel, conceptLabel, aspectLabel, grammarLabel, catLabel,
    labelOf, uniq, LANGS
  };
})();
