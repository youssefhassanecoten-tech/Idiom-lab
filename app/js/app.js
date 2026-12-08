/* ============================================================
   ИдиомЛаб — приложение
   ============================================================ */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = window.IdiomReport.esc;
  const A = window.IdiomAnalyzer;
  const C = window.IdiomCompare;
  const L = window.LANG_META;
  const T = window.THEMES;
  const ASP = window.ASPECTS;
  const STORAGE_KEY = "idiomlab.v1";
  const MAX_ROWS = 400;

  const CORPUS = window.IDIOM_CORPUS.map(x => Object.assign({}, x, { origin: "corpus" }));

  /* ---------------- persistence ---------------- */
  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) || {};
    } catch (e) { return {}; }
  }
  const persisted = loadPersisted();

  function cleanItem(item) {
    if (!item || !item.idiom || !L[item.lang]) return null;
    return Object.assign({}, item, {
      theme: T[item.theme] ? item.theme : "character",
      aspects: (item.aspects || []).filter(k => ASP[k]),
      symbols: (item.symbols || []).filter(k => window.SYMBOLS[k]),
      grammar: window.GRAMMAR[item.grammar] ? item.grammar : "sentence",
      origin: item.origin || "imported"
    });
  }

  const state = {
    imported: (Array.isArray(persisted.imported) ? persisted.imported : []).map(cleanItem).filter(Boolean),
    savedComparisons: Array.isArray(persisted.savedComparisons) ? persisted.savedComparisons.filter(p => p && p.a && p.b) : [],
    reportTitle: persisted.reportTitle || "Идиомы как зеркало национального менталитета",
    reportSubtitle: persisted.reportSubtitle || "Сопоставительный анализ русской, английской и египетской арабской идиоматики",
    reportOptions: Object.assign({
      includeThemes: true, includeAspects: true, includeClusters: true,
      includeComparisons: true, includeCatalog: true, includeMethod: true
    }, persisted.reportOptions || {}),
    filters: { q: "", lang: "all", theme: "all", aspect: "all", sort: "theme" },
    analysis: [],
    compareA: persisted.compareA || "ru-25",
    compareB: persisted.compareB || "en-05",
    activeTab: "overview",
    lookupCache: {},
    featured: null,
    previewUrl: null,
    analysisText: ""
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        imported: state.imported,
        savedComparisons: state.savedComparisons,
        reportTitle: state.reportTitle,
        reportSubtitle: state.reportSubtitle,
        reportOptions: state.reportOptions,
        compareA: state.compareA,
        compareB: state.compareB
      }));
    } catch (e) { /* локальное хранилище может быть недоступно */ }
  }

  /* ---------------- data helpers ---------------- */
  function allItems() { return CORPUS.concat(state.imported); }
  function findItem(id) { return allItems().find(x => x.id === id) || null; }
  function langLabel(lang) { return (L[lang] || {}).label || lang; }
  function langShort(lang) { return (L[lang] || {}).short || lang; }
  function themeLabel(key) { return (T[key] || {}).label || key; }
  function conceptLabel(key) { return key ? ((window.CONCEPTS[key] || {}).label || key) : "не определён"; }
  function aspectLabel(key) { return (ASP[key] || {}).label || key; }
  function grammarLabel(key) { return (window.GRAMMAR[key] || {}).label || key; }
  function symLabel(key) { return (window.SYMBOLS[key] || {}).label || key; }
  function symbolCats(item) { return C.symbolCats(item); }
  function objectLabels(item) { return C.objectLabels(item); }
  function uid(prefix) { return (prefix || "imp") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7); }
  function shortText(text, n) {
    const s = String(text || "").replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n - 1).trim() + "…" : s;
  }
  function langBadge(lang) { return '<span class="badge ' + lang + '">' + esc(langShort(lang)) + "</span>"; }
  function idiomMarkup(item, extra) {
    const cls = "idiom" + (item.lang === "ar" ? " ar" : "") + (extra ? " " + extra : "");
    return '<span class="' + cls + '"' + (item.lang === "ar" ? ' dir="rtl" lang="ar"' : "") + ">" + esc(item.idiom) + "</span>";
  }
  function idiomButton(item) {
    return '<button class="inline-idiom" data-action="detail" data-id="' + esc(item.id) + '">' +
      idiomMarkup(item) + "</button>";
  }
  function aspectChips(item, max) {
    const list = item.aspects || [];
    const shown = list.slice(0, max || 3);
    return '<div class="chips">' + shown.map(a => '<span class="chip">' + esc(aspectLabel(a)) + "</span>").join("") +
      (list.length > shown.length ? '<span class="chip more">+' + (list.length - shown.length) + "</span>" : "") + "</div>";
  }
  function objectLine(item) {
    const objs = objectLabels(item);
    if (objs.length) return "<b>Быт:</b> " + objs.map(esc).join(" · ");
    const syms = C.symbolLabels(item);
    if (syms.length) return "<b>Символы:</b> " + syms.map(esc).join(" · ");
    return "Без вещного образа";
  }
  function statusPill(status) {
    const map = {
      corpus: ["Корпус", "status-corpus"],
      fuzzy: ["Похожая", "status-fuzzy"],
      heuristic: ["Эвристика", "status-heuristic"],
      manual: ["Вручную", "status-manual"]
    };
    const it = map[status] || ["—", "status-manual"];
    return '<span class="status-pill ' + it[1] + '">' + it[0] + "</span>";
  }
  function isDuplicate(item) {
    const n = A.normalize(item.idiom);
    return allItems().some(x => x.lang === item.lang && A.normalize(x.idiom) === n);
  }
  function pairKey(a, b) { return [a, b].sort().join("|"); }
  function isComparisonSaved(aId, bId) {
    const k = pairKey(aId, bId);
    return state.savedComparisons.some(p => pairKey(p.a, p.b) === k);
  }

  /* ---------------- toast ---------------- */
  function toast(message, tone) {
    const root = $("#toast-root");
    const el = document.createElement("div");
    el.className = "toast" + (tone ? " " + tone : "");
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(6px)";
      el.style.transition = "opacity .25s, transform .25s";
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  /* ---------------- tabs ---------------- */
  function switchTab(tab, noScroll) {
    if (!document.getElementById("view-" + tab)) tab = "overview";
    state.activeTab = tab;
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + tab));
    $$(".nav-link").forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    try { if (history.replaceState) history.replaceState(null, "", "#" + tab); } catch (e) {}
    if (!noScroll) window.scrollTo({ top: 0, behavior: "smooth" });
    if (tab === "overview") renderOverview();
    if (tab === "library") renderLibrary();
    if (tab === "themes") renderThemes();
    if (tab === "compare") { renderCompareSelects(); renderCompare(); renderClusters(); }
    if (tab === "mentality") renderMentality();
    if (tab === "report") renderReport();
  }

  /* ---------------- overview ---------------- */
  function renderOverview() {
    const items = allItems();
    const clusters = C.conceptClusters(items);
    const themes = C.themeStats(items);
    const stats = [
      [items.length, "идиом в корпусе"],
      ["3", "языка"],
      [themes.length, "тематических групп"],
      [clusters.length, "межъязыковых гнёзд"]
    ];
    $("#overview-stats").innerHTML = stats.map(s =>
      '<div class="hero-stat"><b>' + s[0] + "</b><span>" + s[1] + "</span></div>"
    ).join("");

    $("#overview-langs").innerHTML = ["ru", "en", "ar"].map(lang => {
      const arr = items.filter(x => x.lang === lang);
      const top = C.topAspects(items, lang, 3);
      const sample = arr[0];
      return '<article class="lang-card ' + lang + '">' +
        langBadge(lang) +
        "<h3>" + esc(L[lang].profile.title) + "</h3>" +
        "<p>" + esc(L[lang].profile.summary) + "</p>" +
        '<div class="chips">' + top.map(a => '<span class="chip">' + esc(a.label) + "</span>").join("") + "</div>" +
        (sample ? '<div class="sample">' + idiomMarkup(sample) +
          '<div class="gloss">' + esc(shortText(sample.meaning, 95)) + "</div></div>" : "") +
        '<button class="text-link" data-action="lang-filter" data-lang="' + lang + '">' + arr.length + " идиом · открыть →</button>" +
        "</article>";
    }).join("");

    $("#overview-themes").innerHTML = themes.slice(0, 6).map(t =>
      '<button class="theme-mini" data-action="theme-filter" data-theme="' + esc(t.key) + '">' +
      "<span><span class=\"name\">" + esc(themeLabel(t.key)) + '</span><span class="counts">RU ' + t.ru + " · EN " + t.en + " · AR " + t.ar + "</span></span>" +
      '<span class="total">' + t.total + "</span></button>"
    ).join("");

    renderFeatured(items, clusters);
  }

  function renderFeatured(items, clusters) {
    const preferred = ["thrift", "false_promise", "family_resemblance", "fake_grief", "anger", "experience_caution", "teamwork"];
    let cluster = null;
    for (const key of preferred) {
      cluster = clusters.find(c => c.key === key && c.count >= 2);
      if (cluster) break;
    }
    if (!cluster) cluster = clusters.find(c => c.count >= 2) || null;
    const box = $("#featured-block");
    if (!cluster) {
      box.innerHTML = '<div class="feature-label">Сравнение</div><h3>Корпус пока пуст</h3><p>Добавьте идиомы в библиотеку.</p>';
      return;
    }
    const entries = [];
    for (const lang of ["ru", "en", "ar"]) {
      if (cluster.langs[lang] && cluster.langs[lang].length) entries.push(cluster.langs[lang][0]);
    }
    state.featured = { cluster, entries };
    const pair = entries.length >= 2 ? [entries[0], entries[1]] : null;
    box.innerHTML = '<div class="feature-label">Один концепт · разные образы</div>' +
      "<h3>Три взгляда: " + esc(cluster.label.toLowerCase()) + "</h3>" +
      '<p>' + esc(cluster.desc) + "</p>" +
      '<div class="feature-triad">' + entries.map(x =>
        '<div class="feature-row"><span class="feature-lang">' + esc(langShort(x.lang)) + "</span><span>" +
        idiomMarkup(x) + '<span class="gloss">' + esc(shortText(x.meaning, 90)) + "</span></span></div>"
      ).join("") + "</div>" +
      (pair ? '<button class="btn" data-action="featured-compare">Открыть сопоставление →</button>' : "");
  }

  /* ---------------- library ---------------- */
  function initFilterOptions() {
    const themeSel = $("#filter-theme");
    themeSel.innerHTML = '<option value="all">Все темы</option>' +
      Object.keys(T).sort((a, b) => themeLabel(a).localeCompare(themeLabel(b), "ru"))
        .map(k => '<option value="' + esc(k) + '">' + esc(themeLabel(k)) + "</option>").join("");
    const aspSel = $("#filter-aspect");
    aspSel.innerHTML = '<option value="all">Все аспекты</option>' +
      Object.keys(ASP).sort((a, b) => aspectLabel(a).localeCompare(aspectLabel(b), "ru"))
        .map(k => '<option value="' + esc(k) + '">' + esc(aspectLabel(k)) + "</option>").join("");
  }

  function filteredItems() {
    const q = A.normalize(state.filters.q);
    let arr = allItems();
    if (state.filters.lang !== "all") arr = arr.filter(x => x.lang === state.filters.lang);
    if (state.filters.theme !== "all") arr = arr.filter(x => x.theme === state.filters.theme);
    if (state.filters.aspect !== "all") arr = arr.filter(x => (x.aspects || []).includes(state.filters.aspect));
    if (q) {
      arr = arr.filter(x => A.normalize([x.idiom, x.translit, x.meaning, x.literal, x.note].join(" ")).includes(q));
    }
    const langOrder = { ru: 0, en: 1, ar: 2 };
    const byIdiom = (a, b) => a.idiom.localeCompare(b.idiom, a.lang === "ar" ? "ar" : a.lang);
    return arr.sort((a, b) => {
      if (state.filters.sort === "lang") {
        return (langOrder[a.lang] - langOrder[b.lang]) ||
          themeLabel(a.theme).localeCompare(themeLabel(b.theme), "ru") || byIdiom(a, b);
      }
      if (state.filters.sort === "alpha") return byIdiom(a, b);
      return themeLabel(a.theme).localeCompare(themeLabel(b.theme), "ru") ||
        (langOrder[a.lang] - langOrder[b.lang]) || byIdiom(a, b);
    });
  }

  function idiomCard(item) {
    const theme = themeLabel(item.theme);
    return '<article class="idiom-card ' + item.lang + '" data-action="detail" data-id="' + esc(item.id) + '">' +
      '<div class="card-top">' + langBadge(item.lang) + '<span class="theme-tag">' + esc(theme) + "</span></div>" +
      "<h3>" + idiomMarkup(item) + "</h3>" +
      (item.translit ? '<div class="translit">' + esc(item.translit) + "</div>" : "") +
      '<p class="meaning">' + esc(item.meaning) + "</p>" +
      aspectChips(item, 3) +
      '<div class="card-foot"><span class="symbol-line">' + objectLine(item) + "</span>" +
      '<button class="card-open" data-action="detail" data-id="' + esc(item.id) + '">Разбор →</button></div>' +
      (item.origin === "corpus" ? "" : '<span class="origin-note">добавлено вами</span>') +
      "</article>";
  }

  function renderLibrary() {
    const arr = filteredItems();
    $("#library-count").textContent = "Показано " + arr.length + " из " + allItems().length;
    const chips = $$(".lang-filter .chip-btn");
    chips.forEach(b => b.classList.toggle("active", b.dataset.langFilter === state.filters.lang));
    const sortSel = $("#filter-sort");
    if (sortSel) sortSel.value = state.filters.sort;
    $("#library-hint").textContent = state.filters.q || state.filters.theme !== "all" || state.filters.aspect !== "all" ? "Фильтры активны" : "Нажмите на карточку для подробного разбора";
    const grid = $("#library-grid");
    if (!arr.length) {
      grid.innerHTML = '<div class="empty-state"><h3>Ничего не найдено</h3><p>Попробуйте изменить запрос или сбросить фильтры.</p>' +
        '<button class="btn btn-outline btn-sm" data-action="clear-filters">Сбросить фильтры</button></div>';
      return;
    }
    grid.innerHTML = arr.map(idiomCard).join("");
  }

  /* ---------------- import ---------------- */
  function setFileNote(text, tone) {
    const n = $("#file-note");
    n.textContent = text || "";
    n.className = "file-note" + (tone ? " " + tone : "");
  }

  function parseDelimitedLine(line, delim) {
    const out = [];
    let cur = "", quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
        else quoted = !quoted;
      } else if (ch === delim && !quoted) {
        out.push(cur.trim()); cur = "";
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function headerIndex(cells, names) {
    for (let i = 0; i < cells.length; i++) {
      const n = A.normalize(cells[i]);
      if (names.some(x => n === x || n.includes(x))) return i;
    }
    return -1;
  }

  function cleanLine(line) {
    return line
      .replace(/^[\s>*•·\-–—]+/, "")
      .replace(/^\d+[.)]\s+/, "")
      .replace(/^["«](.*)["»]\s*$/, "$1")
      .trim();
  }

  function parseRows(text, fixedLang) {
    let lines = String(text || "").replace(/\r/g, "").split("\n").map(l => l.trim()).filter(Boolean);
    let truncated = false;
    if (lines.length > MAX_ROWS) { lines = lines.slice(0, MAX_ROWS); truncated = true; }

    let rows = [];
    const sample = lines.slice(0, 10);
    let delim = null;
    if (sample.some(l => l.includes("\t"))) delim = "\t";
    else if (sample.filter(l => l.includes(";")).length >= 2) delim = ";";
    else if (sample.some(l => (l.match(/,/g) || []).length >= 2) && /idiom|идиом|phrase|expression|lang|язык/i.test(sample.join(" "))) delim = ",";

    if (delim) {
      const parsed = lines.map(l => parseDelimitedLine(l, delim));
      let headerRow = -1;
      let idiomIdx = -1;
      let langIdx = -1;
      let meaningIdx = -1;
      const headLimit = Math.min(parsed.length, 6);
      for (let i = 0; i < headLimit; i++) {
        const cells = parsed[i];
        const ii = headerIndex(cells, ["idiom", "идиома", "expression", "phrase", "proverb", "пословица", "выражение"]);
        const li = headerIndex(cells, ["lang", "language", "язык"]);
        const mi = headerIndex(cells, ["meaning", "значение", "translation", "перевод"]);
        if (ii >= 0 && (li >= 0 || mi >= 0 || cells.length > 1)) {
          headerRow = i; idiomIdx = ii; langIdx = li; meaningIdx = mi;
          break;
        }
      }
      const body = headerRow >= 0 ? parsed.slice(headerRow + 1) : parsed;
      body.forEach(cells => {
        if (headerRow < 0 && cells.filter(Boolean).length < 2) return;
        const idiom = cleanLine((idiomIdx >= 0 ? cells[idiomIdx] : (cells.find(c => c)) || ""));
        if (!idiom || idiom.length < 2) return;
        let rowLang = "";
        if (langIdx >= 0) {
          const raw = (cells[langIdx] || "").trim().toLowerCase();
          rowLang = /^(ru|rus|рус|russian)/.test(raw) ? "ru" : /^(en|eng|англ|english)/.test(raw) ? "en" : /^(ar|ara|arab|араб|مصر|عربي)/.test(raw) ? "ar" : "";
        } else if (idiomIdx < 0 && cells.length > 1) {
          const raw = (cells[1] || "").trim().toLowerCase();
          if (/^(ru|рус)/.test(raw)) rowLang = "ru";
          else if (/^(en|англ)/.test(raw)) rowLang = "en";
          else if (/^(ar|араб)/.test(raw)) rowLang = "ar";
        }
        rows.push({ text: idiom, lang: rowLang, meaning: meaningIdx >= 0 ? (cells[meaningIdx] || "").trim() : "" });
      });
    } else {
      for (const original of lines) {
        if (original.startsWith("#")) continue;
        let line = cleanLine(original);
        let rowLang = "";
        let m = line.match(/^\[(ru|en|ar|ar-eg)\]\s*(.+)$/i);
        if (m) { rowLang = m[1].toLowerCase() === "ar-eg" ? "ar" : m[1].toLowerCase(); line = m[2].trim(); }
        if (!rowLang) {
          m = line.match(/^(ru|en|ar|ar-eg|рус(?:ский)?|англ(?:ийский)?|араб(?:ский)?)\s*[:|–—-]\s*(.+)$/i);
          if (m) {
            const v = m[1].toLowerCase();
            rowLang = /^ru|рус/.test(v) ? "ru" : /^en|англ/.test(v) ? "en" : "ar";
            line = m[2].trim();
          }
        }
        if (!line || line.length < 2) continue;
        rows.push({ text: line, lang: rowLang, meaning: "" });
      }
    }

    const seen = new Set();
    rows = rows.filter(r => {
      const rl = fixedLang !== "auto" ? fixedLang : (r.lang || A.detectLanguage(r.text));
      const key = rl + "|" + A.normalize(r.text);
      if (seen.has(key)) return false;
      seen.add(key);
      r.lang = rl;
      return true;
    });

    return { rows, truncated };
  }

  function analyzeList() {
    const text = $("#import-text").value.trim();
    if (!text) { toast("Вставьте список идиом или загрузите файл.", "err"); return; }
    const fixed = $("#import-lang").value;
    const parsed = parseRows(text, fixed);
    if (!parsed.rows.length) { toast("Не удалось распознать строки со списком.", "err"); return; }
    state.analysisText = text;
    state.analysis = parsed.rows.map(row => {
      const w = A.analyzeText(row.text, row.lang);
      if (row.meaning && w.data && (w.status === "heuristic" || w.status === "fuzzy")) {
        w.data.meaning = row.meaning;
        w.meaningHint = row.meaning;
      }
      w.added = isDuplicate(w.data);
      return w;
    });
    renderAnalysis();
    if (parsed.truncated) toast("Обработаны первые " + MAX_ROWS + " строк.", "err");
    const target = $("#import-summary");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function analysisStats() {
    const s = { corpus: 0, fuzzy: 0, heuristic: 0, added: 0 };
    state.analysis.forEach(w => {
      if (s[w.status] !== undefined) s[w.status]++;
      if (w.added) s.added++;
    });
    return s;
  }

  function renderAnalysis() {
    const summary = $("#import-summary");
    const results = $("#import-results");
    if (!state.analysis.length) { summary.innerHTML = ""; results.innerHTML = ""; return; }
    const s = analysisStats();
    summary.innerHTML = '<div class="summary-bar">' +
      '<span><strong>' + state.analysis.length + "</strong> строк</span>" +
      '<span class="sep"></span>' +
      '<span><strong>' + s.corpus + "</strong> в корпусе</span>" +
      '<span><strong>' + s.fuzzy + "</strong> похожих</span>" +
      '<span><strong>' + s.heuristic + "</strong> эвристика</span>" +
      '<span class="sep"></span>' +
      '<span>' + s.added + " уже в библиотеке</span></div>" +
      '<div class="analysis-tools">' +
      '<button class="btn btn-primary btn-sm" data-action="add-all-analysis">Добавить всё в библиотеку</button>' +
      '<button class="btn btn-outline btn-sm" data-action="export-analysis">Скачать разбор CSV</button>' +
      '<button class="btn btn-link btn-sm" data-action="clear-analysis">Скрыть результаты</button>' +
      "</div>";
    const rows = state.analysis.map((w, i) => {
      const d = w.data;
      return "<tr>" +
        "<td>" + (i + 1) + "</td>" +
        "<td>" + idiomMarkup(d) + '<div class="sub">' + esc(shortText(w.explanation, 140)) + "</div>" +
        (w.meaningHint ? '<div class="sub">Значение из файла: ' + esc(shortText(w.meaningHint, 120)) + "</div>" : "") + "</td>" +
        "<td>" + langBadge(d.lang) + "</td>" +
        "<td>" + statusPill(w.status) + "</td>" +
        "<td>" + esc(themeLabel(d.theme)) + "</td>" +
        "<td>" + esc((d.aspects || []).map(aspectLabel).join(", ")) + "</td>" +
        "<td>" + esc(C.symbolLabels(d).join(", ") || "—") + "</td>" +
        '<td><span class="confidence">' + Math.round((w.confidence || 0) * 100) + "%</span></td>" +
        '<td class="actions-cell">' +
        '<button class="btn btn-link btn-sm" data-action="analysis-detail" data-index="' + i + '">Разбор</button>' +
        '<button class="btn btn-link btn-sm" data-action="analysis-lookup" data-index="' + i + '">Интернет</button>' +
        '<button class="btn ' + (w.added ? "btn-ghost" : "btn-outline") + ' btn-sm" data-action="analysis-add" data-index="' + i + '"' + (w.added ? " disabled" : "") + ">" +
        (w.added ? "В библиотеке" : "+ В библиотеку") + "</button>" +
        "</td></tr>";
    }).join("");
    results.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' +
      "<th>#</th><th>Идиома</th><th>Яз.</th><th>Источник</th><th>Тема</th><th>Аспекты</th><th>Символы</th><th>Уверен.</th><th></th>" +
      "</tr></thead><tbody>" + rows + "</tbody></table></div>";
  }

  function addAnalysis(index) {
    const w = state.analysis[index];
    if (!w) return false;
    if (w.added) { toast("Эта идиома уже есть в библиотеке."); return false; }
    if (isDuplicate(w.data)) {
      w.added = true;
      toast("Идиома уже есть в библиотеке — дубль не добавлен.");
      renderAnalysis();
      return false;
    }
    const item = Object.assign({}, w.data, {
      id: uid("imp"),
      origin: "imported",
      status: w.status,
      confidence: w.confidence,
      addedAt: new Date().toISOString()
    });
    delete item.matched;
    const cleaned = cleanItem(item);
    if (!cleaned) return false;
    state.imported.unshift(cleaned);
    w.added = true;
    saveState();
    renderAll();
    renderAnalysis();
    return true;
  }

  function addAllAnalysis() {
    let n = 0;
    state.analysis.forEach(w => {
      if (w.added) return;
      if (isDuplicate(w.data)) { w.added = true; return; }
      const item = Object.assign({}, w.data, {
        id: uid("imp"),
        origin: "imported",
        status: w.status,
        confidence: w.confidence,
        addedAt: new Date().toISOString()
      });
      delete item.matched;
      const cleaned = cleanItem(item);
      if (!cleaned) return;
      state.imported.unshift(cleaned);
      w.added = true;
      n++;
    });
    if (n) saveState();
    renderAll();
    renderAnalysis();
    toast(n ? "Добавлено идиом: " + n : "Новых идиом нет — всё уже в библиотеке.", n ? "ok" : "");
  }

  /* ---------------- themes ---------------- */
  function renderThemes() {
    const items = allItems();
    const stats = C.themeStats(items);
    const shared = stats.filter(s => [s.ru, s.en, s.ar].filter(Boolean).length >= 2).length;
    const unique = stats.length - shared;
    $("#theme-summary").innerHTML =
      '<span class="summary-card"><b>' + stats.length + "</b> тем в корпусе</span>" +
      '<span class="summary-card"><b>' + shared + "</b> общих тем (2–3 языка)</span>" +
      '<span class="summary-card"><b>' + unique + "</b> тем с одним языком</span>" +
      '<span class="summary-card"><b>' + items.length + "</b> идиом</span>";
    $("#themes-grid").innerHTML = stats.map(t => {
      const langs = [t.ru, t.en, t.ar].filter(Boolean).length;
      const examples = [];
      for (const lang of ["ru", "en", "ar"]) {
        const first = t.items.find(x => x.lang === lang);
        if (first) examples.push(first);
      }
      return '<article class="theme-card">' +
        '<div class="theme-card-head"><div><h3>' + esc(themeLabel(t.key)) + '</h3><div class="theme-desc">' + esc((T[t.key] || {}).desc || "") + "</div></div>" +
        '<div class="theme-total">' + t.total + "<small>идиом</small></div></div>" +
        '<div class="theme-bar"><span class="seg-ru" style="width:' + (t.ru / t.total * 100) + '%"></span><span class="seg-en" style="width:' + (t.en / t.total * 100) + '%"></span><span class="seg-ar" style="width:' + (t.ar / t.total * 100) + '%"></span></div>' +
        '<div class="theme-counts"><span>RU <b>' + t.ru + "</b></span><span>EN <b>" + t.en + "</b></span><span>AR <b>" + t.ar + "</b></span></div>" +
        '<div class="theme-examples">' + examples.slice(0, 3).map(x =>
          '<div class="theme-example">' + langBadge(x.lang) + idiomMarkup(x) + '<span class="gloss">' + esc(shortText(x.meaning, 70)) + "</span></div>"
        ).join("") + "</div>" +
        '<div class="theme-footer"><span class="' + (langs >= 2 ? "shared-mark" : "unique-mark") + '">' +
        (langs >= 2 ? "общая тема · " + langs + " языка" : "уникальный акцент") + "</span>" +
        '<button class="text-link" data-action="theme-filter" data-theme="' + esc(t.key) + '">Показать идиомы →</button></div>' +
        "</article>";
    }).join("");
  }

  /* ---------------- mentality ---------------- */
  function renderMentality() {
    const items = allItems();
    const aspects = C.aspectStats(items);
    const shared = C.meaningfulShared(aspects);
    const max = Math.max(1, ...aspects.map(a => Math.max(a.ruN, a.enN, a.arN)));
    $("#shared-aspects-count").textContent = shared.length + " сквозных аспектов";

    const header = '<thead><tr><th>Аспект менталитета</th><th>RU</th><th>EN</th><th>AR-EG</th></tr></thead>';
    const rows = aspects.map(a => {
      const cells = [["ru", a.ruN, a.ru], ["en", a.enN, a.en], ["ar", a.arN, a.ar]].map(([lang, n, arr]) =>
        '<td class="mx-cell"><div class="mx-inner">' +
        (n ? '<span class="mx-num">' + n + '</span><span class="mx-bar"><i style="width:' + Math.round(n / max * 100) + "%;background:var(--" + lang + ')"></i></span>' : '<span class="mx-zero">—</span>') +
        "</div></td>"
      ).join("");
      return '<tr><td><div class="mx-aspect"><b>' + esc(a.label) + "</b><span>" + esc(a.desc) + "</span></div></td>" + cells + "</tr>";
    }).join("");
    $("#mentality-matrix").innerHTML = '<table class="matrix">' + header + "<tbody>" + rows + "</tbody></table>";

    $("#shared-aspects").innerHTML = shared.length ? shared.map(a => {
      const evidence = ["ru", "en", "ar"].map(lang => {
        const arr = a[lang] || [];
        return '<div class="evidence-col ' + lang + '"><div class="e-head">' + esc(langShort(lang)) + " · " + arr.length + "</div>" +
          (arr.length ? arr.slice(0, 3).map(x => '<div class="e-item"><button class="inline-idiom" data-action="detail" data-id="' + esc(x.id) + '">' + idiomMarkup(x) + "</button></div>").join("") : '<div class="e-empty">нет</div>') +
          "</div>";
      }).join("");
      return '<article class="aspect-shared-card"><div class="aspect-shared-head"><h3>' + esc(a.label) + "</h3><span>" + a.total + " идиом · " + a.langCount + " языка</span></div>" +
        '<p>' + esc(a.desc) + '</p><div class="evidence-grid">' + evidence + "</div></article>";
    }).join("") : '<div class="empty-state">Сквозных аспектов пока нет.</div>';

    $("#unique-aspects").innerHTML = ["ru", "en", "ar"].map(lang => {
      const uniq = aspects.filter(a => a.langCount === 1 && a[lang].length).slice(0, 4);
      return '<article class="unique-card ' + lang + '">' + langBadge(lang) + "<h3>" + esc(L[lang].profile.title) + "</h3>" +
        (uniq.length ? uniq.map(a => {
          const x = a[lang][0];
          return '<div class="u-item"><b>' + esc(a.label) + "</b><span>" + idiomMarkup(x) + " · " + esc(shortText(x.meaning, 65)) + "</span></div>";
        }).join("") : '<div class="u-item"><span>Уникальных аспектов не выявлено.</span></div>') +
        "</article>";
    }).join("");

    const topShared = shared.slice(0, 4).map(a => "«" + a.label.toLowerCase() + "»").join(", ");
    const topFor = lang => aspects.filter(a => a[lang + "N"] > 0)
      .slice().sort((a, b) => b[lang + "N"] - a[lang + "N"] || b.total - a.total)
      .slice(0, 3).map(a => a.label.toLowerCase()).join(", ");
    const ruTop = topFor("ru");
    const enTop = topFor("en");
    const arTop = topFor("ar");
    $("#mentality-conclusion").innerHTML = '<div class="kicker">Что показывает матрица</div>' +
      "Сквозные опоры трёх корпусов — " + esc(topShared) + ". При этом русский корпус сильнее акцентирует " + esc(ruTop) +
      ", английский — " + esc(enTop) + ", египетский — " + esc(arTop) + ". " +
      "Это не характеры народов, а <em>частотные способы объяснять поведение</em>: через судьбу, дом, гостя, деньги, страх или социальное лицо.";
  }

  /* ---------------- compare ---------------- */
  function renderCompareSelects() {
    const items = allItems();
    const selA = $("#compare-a"), selB = $("#compare-b");
    if (!selA || !selB) return;
    const group = lang => '<optgroup label="' + esc(langLabel(lang)) + '">' +
      items.filter(x => x.lang === lang).map(x =>
        '<option value="' + esc(x.id) + '">' + esc(langShort(lang)) + " — " + esc(x.idiom) + "</option>"
      ).join("") + "</optgroup>";
    const opts = '<option value="">— выберите идиому —</option>' + ["ru", "en", "ar"].map(group).join("");
    selA.innerHTML = opts;
    selB.innerHTML = opts;
    if (findItem(state.compareA)) selA.value = state.compareA;
    else { state.compareA = null; selA.value = ""; }
    if (findItem(state.compareB)) selB.value = state.compareB;
    else { state.compareB = null; selB.value = ""; }
  }

  function renderCompare() {
    const a = findItem(state.compareA);
    const b = findItem(state.compareB);
    const box = $("#compare-result");
    const sug = $("#compare-suggestions");
    if (a) {
      const list = A.suggestEquivalents(a, 4, allItems()).filter(x => x.score > 10);
      sug.innerHTML = list.length ? '<span class="suggestion-label">Похожие в других языках</span>' +
        list.map(x => '<button class="suggestion" data-action="select-b" data-id="' + esc(x.item.id) + '">' +
          esc(langShort(x.item.lang)) + " · " + esc(shortText(x.item.idiom, 38)) + '<span class="score">' + Math.round(x.score) + "</span></button>").join("") : "";
    } else sug.innerHTML = "";

    if (!a || !b) {
      box.innerHTML = '<div class="compare-placeholder"><h3>Выберите две идиомы</h3>' +
        "<p>Можно взять готовую пару из подсказок или нажать «Подобрать эквивалент» — программа найдёт ближайшую по смыслу идиому другого языка.</p>" +
        '<button class="btn btn-primary" data-action="auto-match">Подобрать эквивалент</button></div>';
      return;
    }
    const cmp = C.compare(a, b);
    const saved = isComparisonSaved(a.id, b.id);
    const side = (x) =>
      '<div class="cmp-side"><div class="top">' + langBadge(x.lang) + '<span class="muted">' + esc(themeLabel(x.theme)) + "</span></div>" +
      "<h2" + (x.lang === "ar" ? ' class="ar" dir="rtl" lang="ar"' : "") + ">" + esc(x.idiom) + "</h2>" +
      (x.translit ? '<div class="translit">' + esc(x.translit) + "</div>" : "") +
      '<div class="meaning">' + esc(x.meaning) + "</div>" +
      '<div class="literal"><b>Буквально:</b> ' + esc(x.literal || "—") + "</div></div>";
    const symbolRow = (label, av, bv) => '<div class="row"><span class="lang-label">' + label + "</span>" +
      '<span class="val">' + (av || "—") + "</span><span class=\"lang-label\">" + (bv || "—") + "</span></div>";

    box.innerHTML = '<div class="compare-result">' +
      '<div class="compare-hero">' + side(a) +
      '<div class="cmp-score"><div class="score-ring" style="--score:' + cmp.score + '"><div><b>' + cmp.score + '</b><small>из 100</small></div></div>' +
      '<div class="verdict ' + cmp.verdictTone + '">' + esc(cmp.verdict) + "</div></div>" + side(b) + "</div>" +
      '<div class="compare-panels">' +
      '<div class="cmp-panel"><h3>Символы и быт</h3>' +
      '<div class="row"><span class="lang-label">СИМВОЛЫ · ' + esc(langShort(a.lang)) + '</span><span class="val">' + esc(C.symbolLabels(a).join(", ") || "—") + "</span></div>" +
      '<div class="row"><span class="lang-label">СИМВОЛЫ · ' + esc(langShort(b.lang)) + '</span><span class="val">' + esc(C.symbolLabels(b).join(", ") || "—") + "</span></div>" +
      '<div class="row"><span class="lang-label">БЫТОВЫЕ РЕАЛИИ</span><span class="val serif">' + esc(langShort(a.lang)) + ": " + esc(C.objectLabels(a).join(", ") || "—") + " · " + esc(langShort(b.lang)) + ": " + esc(C.objectLabels(b).join(", ") || "—") + "</span></div>" +
      '<div class="row"><span class="lang-label">ТИПЫ ОБРАЗОВ</span><span class="val">' + esc(langShort(a.lang)) + ": " + esc(cmp.catLabelsA.join(", ") || "—") + " · " + esc(langShort(b.lang)) + ": " + esc(cmp.catLabelsB.join(", ") || "—") + "</span></div></div>" +
      '<div class="cmp-panel"><h3>Грамматика</h3>' +
      '<div class="row"><span class="lang-label">' + esc(langShort(a.lang)) + " · " + esc(grammarLabel(a.grammar)) + '</span><span class="val">' + esc(a.grammarNote || "—") + "</span></div>" +
      '<div class="row"><span class="lang-label">' + esc(langShort(b.lang)) + " · " + esc(grammarLabel(b.grammar)) + '</span><span class="val">' + esc(b.grammarNote || "—") + "</span></div>" +
      '<div class="row"><span class="lang-label">ОБРАЗ</span><span class="val serif">' + esc(shortText(a.imagery, 95)) + "</span></div>" +
      '<div class="row"><span class="lang-label">ОБРАЗ</span><span class="val serif">' + esc(shortText(b.imagery, 95)) + "</span></div></div>" +
      '<div class="cmp-panel"><h3>Тема и менталитет</h3>' +
      '<div class="row"><span class="lang-label">ТЕМА · ' + esc(langShort(a.lang)) + '</span><span class="val">' + esc(themeLabel(a.theme)) + "</span></div>" +
      '<div class="row"><span class="lang-label">ТЕМА · ' + esc(langShort(b.lang)) + '</span><span class="val">' + esc(themeLabel(b.theme)) + "</span></div>" +
      '<div class="row"><span class="lang-label">АСПЕКТЫ · ' + esc(langShort(a.lang)) + '</span><span class="val">' + esc((a.aspects || []).map(aspectLabel).join(", ")) + "</span></div>" +
      '<div class="row"><span class="lang-label">АСПЕКТЫ · ' + esc(langShort(b.lang)) + '</span><span class="val">' + esc((b.aspects || []).map(aspectLabel).join(", ")) + "</span></div></div>" +
      "</div>" +
      '<div class="common-grid">' +
      '<div class="common-card"><h3><span class="mark"></span>Что сближает</h3><ul>' +
      cmp.common.map(x => "<li><b>" + esc(x.title) + "</b>" + esc(x.text) + "</li>").join("") + "</ul></div>" +
      '<div class="common-card diff"><h3><span class="mark"></span>Чем различаются</h3><ul>' +
      cmp.differences.map(x => "<li><b>" + esc(x.title) + "</b>" + esc(x.text) + "</li>").join("") + "</ul></div></div>" +
      '<div class="interpretation">' + esc(cmp.interpretation) + "</div>" +
      '<div class="compare-actions">' +
      '<button class="btn ' + (saved ? "btn-ghost" : "btn-primary") + '" data-action="toggle-save-compare">' + (saved ? "Убрать из отчёта" : "Добавить в отчёт") + "</button>" +
      '<button class="btn btn-outline" data-action="analysis-lookup" data-id="' + esc(b.id) + '">Найти B в интернете</button>' +
      '<button class="btn btn-link btn-sm" data-action="swap-compare">Поменять местами</button>' +
      (saved ? '<span class="saved-badge">Пара сохранена для отчёта</span>' : "") +
      "</div></div>";
  }

  function autoMatch() {
    let a = findItem(state.compareA);
    if (!a) a = allItems().find(x => x.lang === "ru") || allItems()[0];
    if (!a) return;
    const list = A.suggestEquivalents(a, 10, allItems()).filter(x => x.item.lang !== a.lang);
    let b = list.length ? list[0].item : allItems().find(x => x.lang !== a.lang);
    if (!b) { toast("В корпусе нет идиомы другого языка.", "err"); return; }
    state.compareA = a.id;
    state.compareB = b.id;
    saveState();
    if (state.activeTab !== "compare") switchTab("compare");
    else { renderCompareSelects(); renderCompare(); }
    toast("Подобрана пара: " + a.idiom + " ↔ " + b.idiom, "ok");
  }

  function renderClusters() {
    const items = allItems();
    const clusters = C.conceptClusters(items);
    $("#cluster-count").textContent = clusters.length + " гнёзд";
    if (!clusters.length) {
      $("#concept-clusters").innerHTML = '<div class="empty-state">Межъязыковых гнёзд пока нет.</div>';
      return;
    }
    $("#concept-clusters").innerHTML = clusters.map((cl, idx) =>
      '<details class="cluster"' + (idx === 0 ? " open" : "") + "><summary>" +
      '<div class="cluster-title"><strong>' + esc(cl.label) + "</strong><span>" + esc(cl.desc) + "</span></div>" +
      '<div class="cluster-langs">' + cl.langsPresent.map(l => '<span class="badge ' + l + '">' + esc(langShort(l)) + "</span>").join("") + "</div>" +
      '<span class="cluster-count-text">' + cl.total + " идиом</span>" +
      '<span class="cluster-chevron" aria-hidden="true">⌄</span></summary>' +
      '<div class="cluster-body"><div class="cluster-cols">' + ["ru", "en", "ar"].map(lang => {
        const arr = cl.langs[lang] || [];
        return '<div class="cluster-col"><div class="col-head"><span class="badge ' + lang + '">' + esc(langShort(lang)) + "</span><span>" + arr.length + "</span></div>" +
          (arr.length ? arr.map(x => '<div class="cluster-item"><button class="cluster-idiom" data-action="detail" data-id="' + esc(x.id) + '">' + idiomMarkup(x) + "</button>" +
            '<div class="gloss">' + esc(shortText(x.meaning, 88)) + "</div></div>").join("") : '<div class="cluster-empty">—</div>') + "</div>";
      }).join("") + "</div>" +
      (cl.langsPresent.length >= 2 ? '<div class="cluster-actions"><button class="btn btn-outline btn-sm" data-action="compare-cluster" data-concept="' + esc(cl.key) + '">Сопоставить языки →</button></div>' : "") +
      "</div></details>"
    ).join("");
  }

  function compareCluster(concept) {
    const clusters = C.conceptClusters(allItems());
    const cl = clusters.find(c => c.key === concept);
    if (!cl) return;
    const langA = cl.langsPresent[0], langB = cl.langsPresent[1];
    const a = cl.langs[langA] && cl.langs[langA][0];
    const b = cl.langs[langB] && cl.langs[langB][0];
    if (!a || !b) return;
    state.compareA = a.id; state.compareB = b.id;
    saveState();
    switchTab("compare");
  }

  /* ---------------- report ---------------- */
  function buildReportInput() {
    const items = allItems();
    const comparisons = state.savedComparisons.map(p => {
      const a = findItem(p.a), b = findItem(p.b);
      return a && b ? C.compare(a, b) : null;
    }).filter(Boolean);
    return {
      title: state.reportTitle,
      subtitle: state.reportSubtitle,
      items,
      comparisons,
      options: Object.assign({}, state.reportOptions)
    };
  }

  function renderReport() {
    const items = allItems();
    const themes = C.themeStats(items);
    const aspects = C.meaningfulShared(C.aspectStats(items));
    const titleInput = $("#report-title-input");
    const subInput = $("#report-subtitle-input");
    if (document.activeElement !== titleInput) titleInput.value = state.reportTitle;
    if (document.activeElement !== subInput) subInput.value = state.reportSubtitle;
    const opts = {
      "report-opt-themes": "includeThemes",
      "report-opt-aspects": "includeAspects",
      "report-opt-clusters": "includeClusters",
      "report-opt-comparisons": "includeComparisons",
      "report-opt-catalog": "includeCatalog",
      "report-opt-method": "includeMethod"
    };
    Object.entries(opts).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.checked = !!state.reportOptions[key];
    });
    $("#report-stats").innerHTML =
      '<div class="report-stat"><b>' + items.length + "</b><span>идиом</span></div>" +
      '<div class="report-stat"><b>' + themes.length + "</b><span>тем</span></div>" +
      '<div class="report-stat"><b>' + aspects.length + "</b><span>общих аспектов</span></div>" +
      '<div class="report-stat"><b>' + state.savedComparisons.length + "</b><span>избранных пар</span></div>";
    const savedBox = $("#saved-comparisons");
    if (!state.savedComparisons.length) {
      savedBox.innerHTML = '<h4>Избранные сопоставления</h4><div class="saved-empty">Пока пусто. Добавьте пару на странице «Сравнение» — или отчёт автоматически выберет три концептуальных гнезда.</div>';
    } else {
      savedBox.innerHTML = "<h4>Избранные сопоставления</h4>" + state.savedComparisons.map((p, i) => {
        const a = findItem(p.a), b = findItem(p.b);
        if (!a || !b) return "";
        return '<div class="saved-pair"><div class="pair-names"><b>' + esc(shortText(a.idiom, 34)) + " ↔ " + esc(shortText(b.idiom, 34)) + "</b>" +
          esc(langShort(a.lang)) + " / " + esc(langShort(b.lang)) + '</div><button data-action="remove-saved" data-index="' + i + '" title="Убрать из отчёта" aria-label="Убрать из отчёта">×</button></div>';
      }).join("");
    }
    const count = state.savedComparisons.length;
    const navCount = $("#report-nav-count");
    if (navCount) { navCount.hidden = !count; navCount.textContent = count; }
  }

  function exportCSV() {
    const items = allItems();
    const rows = [["id", "lang", "idiom", "translit", "literal", "meaning", "theme", "theme_label", "concept", "concept_label", "aspects", "symbols", "grammar", "grammar_label", "grammar_note", "note", "origin"]];
    items.forEach(x => rows.push([
      x.id, x.lang, x.idiom, x.translit || "", x.literal || "", x.meaning || "",
      x.theme, themeLabel(x.theme), x.concept || "", conceptLabel(x.concept),
      (x.aspects || []).map(aspectLabel).join("; "),
      (x.symbols || []).map(symLabel).join("; "),
      x.grammar, grammarLabel(x.grammar), x.grammarNote || "", x.note || "", x.origin || ""
    ]));
    downloadFile("idiomlab-corpus.csv", csv(rows), "text/csv;charset=utf-8");
    toast("CSV со всем корпусом скачан.", "ok");
  }

  function exportAnalysisCSV() {
    if (!state.analysis.length) { toast("Сначала разберите список.", "err"); return; }
    const rows = [["idiom", "lang", "status", "confidence", "theme", "theme_label", "concept", "aspects", "symbols", "grammar", "meaning", "explanation"]];
    state.analysis.forEach(w => {
      const d = w.data;
      rows.push([
        d.idiom, d.lang, w.status, Math.round((w.confidence || 0) * 100) + "%",
        d.theme, themeLabel(d.theme), conceptLabel(d.concept),
        (d.aspects || []).map(aspectLabel).join("; "),
        (d.symbols || []).map(symLabel).join("; "),
        grammarLabel(d.grammar), d.meaning, w.explanation
      ]);
    });
    downloadFile("idiomlab-analysis.csv", csv(rows), "text/csv;charset=utf-8");
    toast("Разбор списка скачан в CSV.", "ok");
  }

  function exportJSON() {
    const payload = {
      app: "ИдиомЛаб", version: 1, generatedAt: new Date().toISOString(),
      items: allItems(), savedComparisons: state.savedComparisons,
      reportOptions: state.reportOptions
    };
    downloadFile("idiomlab-data.json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    toast("JSON с данными скачан.", "ok");
  }

  function csv(rows) {
    return "\ufeff" + rows.map(r => r.map(cell => {
      const s = String(cell == null ? "" : cell);
      return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(";")).join("\r\n");
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ---------------- modal ---------------- */
  function modalShell(eyebrow, title, body, actions, opts) {
    const narrow = opts && opts.narrow ? " narrow" : "";
    const titleClass = opts && opts.arabic ? ' class="ar" dir="rtl" lang="ar"' : "";
    return '<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal-panel' + narrow + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><div><div class="eyebrow">' + esc(eyebrow) + "</div><h2" + titleClass + ">" + esc(title) + "</h2></div>" +
      '<button class="modal-close" data-action="close-modal" aria-label="Закрыть">×</button></div>' +
      '<div class="modal-body">' + body + "</div>" +
      (actions ? '<div class="modal-actions">' + actions + "</div>" : "") +
      "</div></div>";
  }

  function openModal(html) {
    const root = $("#modal-root");
    root.innerHTML = html;
    document.body.classList.add("modal-open");
    const focusable = root.querySelector("input, button, select, textarea");
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 30);
  }

  function closeModal() {
    const root = $("#modal-root");
    root.innerHTML = "";
    document.body.classList.remove("modal-open");
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
  }

  function openDetailData(item, transientIndex) {
    if (!item) return;
    const isTransient = Number.isInteger(transientIndex);
    const symByCat = {};
    (item.symbols || []).forEach(k => {
      const cat = (window.SYMBOLS[k] || {}).cat || "abstract";
      (symByCat[cat] ||= []).push(k);
    });
    const symbolGroups = Object.entries(symByCat).map(([cat, keys]) =>
      '<div class="symbol-group"><div class="sg-head">' + esc(window.SYMBOL_CATS[cat] || cat) + '</div><div class="detail-symbols">' +
      keys.map(k => '<span class="chip' + (["household", "food", "money", "object"].includes(cat) ? " gold" : "") + '">' + esc(symLabel(k)) + "</span>").join("") +
      "</div></div>"
    ).join("");
    const aspects = (item.aspects || []).map(a => {
      const info = ASP[a] || { label: a, desc: "" };
      return '<div class="aspect-row"><b>' + esc(info.label) + "</b><span>" + esc(info.desc) + "</span></div>";
    }).join("");
    const statusText = isTransient ? "Результат разбора списка" : (item.origin === "corpus" ? "Базовый корпус" : (item.status === "manual" ? "Добавлено вручную" : "Импортировано и размечено"));
    const body =
      '<div class="detail-grid"><div>' +
      (item.translit ? '<div class="detail-block"><h4>Транслитерация</h4><p>' + esc(item.translit) + "</p></div>" : "") +
      '<div class="detail-block"><h4>Значение</h4><p class="big-meaning">' + esc(item.meaning) + "</p></div>" +
      (item.literal ? '<div class="detail-block"><h4>Буквально</h4><p>' + esc(item.literal) + "</p></div>" : "") +
      (item.imagery ? '<div class="detail-block"><h4>Образ</h4><p>' + esc(item.imagery) + "</p></div>" : "") +
      (item.note ? '<div class="detail-block"><h4>Культурный комментарий</h4><p>' + esc(item.note) + "</p></div>" : "") +
      (symbolGroups ? '<div class="detail-block"><h4>Символы и бытовые реалии</h4>' + symbolGroups + "</div>" : "") +
      "</div><aside>" +
      '<div class="detail-meta">' +
      '<div class="meta-row"><span>Язык</span><b>' + esc(langLabel(item.lang)) + "</b></div>" +
      '<div class="meta-row"><span>Тема</span><b>' + esc(themeLabel(item.theme)) + "</b></div>" +
      '<div class="meta-row"><span>Концепт</span><b>' + esc(conceptLabel(item.concept)) + "</b></div>" +
      '<div class="meta-row"><span>Грамматика</span><b>' + esc(grammarLabel(item.grammar)) + "</b></div>" +
      '<div class="meta-row"><span>Источник</span><b>' + esc(statusText) + "</b></div>" +
      (item.confidence && (item.origin !== "corpus" || isTransient) ? '<div class="meta-row"><span>Уверенность</span><b>' + Math.round(item.confidence * 100) + "%</b></div>" : "") +
      "</div>" +
      (aspects ? '<div class="detail-block" style="margin-top:16px"><h4>Национальные аспекты</h4><div class="aspect-list">' + aspects + "</div></div>" : "") +
      '<div class="detail-block" style="margin-top:16px"><h4>Грамматическая модель</h4><p>' + esc(item.grammarNote || "—") + "</p></div>" +
      (item.status === "heuristic" ? '<div class="detail-note">Эвристическая разметка: значение и часть признаков могут быть неточными. Уточните по словарю или отредактируйте карточку.</div>' : "") +
      "</aside></div>";
    const actions = isTransient
      ? '<button class="btn btn-outline btn-sm" data-action="analysis-lookup" data-index="' + transientIndex + '">Найти в интернете</button>' +
        '<button class="btn btn-primary btn-sm" data-action="analysis-add" data-index="' + transientIndex + '">Добавить в библиотеку</button>' +
        '<button class="btn btn-ghost btn-sm" data-action="close-modal">Закрыть</button>'
      : '<button class="btn btn-outline btn-sm" data-action="lookup" data-id="' + esc(item.id) + '">Найти в интернете</button>' +
        '<button class="btn btn-outline btn-sm" data-action="compare-as-a" data-id="' + esc(item.id) + '">Сравнить как A</button>' +
        '<button class="btn btn-outline btn-sm" data-action="compare-as-b" data-id="' + esc(item.id) + '">Сравнить как B</button>' +
        (item.origin !== "corpus" ? '<button class="btn btn-ghost btn-sm" data-action="edit-item" data-id="' + esc(item.id) + '">Изменить</button>' +
          '<button class="btn btn-link btn-sm" data-action="delete-item" data-id="' + esc(item.id) + '">Удалить</button>' : "");
    openModal(modalShell(isTransient ? "Разбор списка · " + langLabel(item.lang) : langLabel(item.lang) + " · карточка идиомы", item.idiom, body, actions, { arabic: item.lang === "ar" }));
  }

  function openDetail(id) {
    const item = findItem(id);
    if (item) openDetailData(item);
  }

  function externalLinks(item) {
    const q = item.idiom;
    const wikt = "https://" + (item.lang === "ar" ? "ar" : item.lang) + ".wiktionary.org/wiki/" + encodeURIComponent(q);
    return '<div class="external-links">' +
      '<a href="' + esc(wikt) + '" target="_blank" rel="noopener">Викисловарь</a>' +
      '<a href="' + esc("https://www.google.com/search?q=" + encodeURIComponent(q + " idiom meaning")) + '" target="_blank" rel="noopener">Google</a>' +
      '<a href="' + esc("https://www.bing.com/search?q=" + encodeURIComponent(q + " meaning idiom")) + '" target="_blank" rel="noopener">Bing</a>' +
      '</div>';
  }

  async function openLookup(item) {
    if (!item) return;
    const key = item.lang + "|" + A.normalize(item.idiom);
    openModal(modalShell("Интернет-поиск · " + langLabel(item.lang), item.idiom,
      '<div id="lookup-body"><div class="lookup-loading"><div class="spinner"></div>Ищу в Викисловаре…</div></div>',
      '<button class="btn btn-outline btn-sm" data-action="close-modal">Закрыть</button>', { arabic: item.lang === "ar" }));
    const render = (data) => {
      const body = $("#lookup-body");
      if (!body) return;
      if (data.error) {
        body.innerHTML = '<div class="offline-note">' + esc(data.error) + "</div>" +
          '<p class="muted" style="font-size:12px">Онлайн-поиск доступен при запуске через <code>start.bat</code> и подключении к интернету. Ниже — прямые ссылки на словари и поисковики.</p>' +
          externalLinks(item);
        return;
      }
      const results = data.results || [];
      body.innerHTML = (results.length ? results.map(r =>
        '<div class="lookup-result"><div class="lookup-source">' + esc(r.source || "Викисловарь") + "</div><h4>" + esc(r.title) + "</h4>" +
        "<p>" + esc(shortText(r.extract || "Нет текста определения.", 900)) + "</p>" +
        '<a class="text-link" href="' + esc(r.url) + '" target="_blank" rel="noopener">Открыть источник →</a></div>'
      ).join("") : '<div class="offline-note">В Викисловаре не нашлось статьи с таким заголовком. Попробуйте поиск по ссылкам ниже.</div>') +
        '<p class="muted" style="font-size:11px;margin-top:10px">Материал интернета может быть неполным. Для египетского диалекта проверяйте региональные варианты написания.</p>' +
        externalLinks(item);
    };
    if (state.lookupCache[key]) { render(state.lookupCache[key]); return; }
    if (location.protocol === "file:") {
      render({ error: "Приложение открыто как файл: локальный сервер не запущен." });
      return;
    }
    try {
      const res = await fetch("/api/lookup?lang=" + encodeURIComponent(item.lang) + "&q=" + encodeURIComponent(item.idiom));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка поиска");
      state.lookupCache[key] = data;
      render(data);
    } catch (e) {
      render({ error: "Не удалось выполнить онлайн-поиск: " + (e.message || "сервер недоступен") + "." });
    }
  }

  function themeOptions(selected) {
    return Object.keys(T).sort((a, b) => themeLabel(a).localeCompare(themeLabel(b), "ru"))
      .map(k => '<option value="' + esc(k) + '"' + (k === selected ? " selected" : "") + ">" + esc(themeLabel(k)) + "</option>").join("");
  }
  function conceptOptions(selected) {
    return '<option value="">— не определён —</option>' +
      Object.keys(window.CONCEPTS).sort((a, b) => conceptLabel(a).localeCompare(conceptLabel(b), "ru"))
        .map(k => '<option value="' + esc(k) + '"' + (k === selected ? " selected" : "") + ">" + esc(conceptLabel(k)) + "</option>").join("");
  }
  function grammarOptions(selected) {
    return Object.keys(window.GRAMMAR).map(k =>
      '<option value="' + esc(k) + '"' + (k === selected ? " selected" : "") + ">" + esc(grammarLabel(k)) + "</option>"
    ).join("");
  }

  function openItemEditor(item) {
    const isEdit = !!item;
    const base = item || { lang: "ru", theme: "character", aspects: [] };
    const h = base.idiom ? A.heuristic(base.idiom, base.lang) : null;
    const aspects = base.aspects && base.aspects.length ? base.aspects : (h ? h.aspects : []);
    const checks = Object.keys(ASP).sort((a, b) => aspectLabel(a).localeCompare(aspectLabel(b), "ru")).map(k =>
      '<label class="check-chip"><input type="checkbox" name="aspects" value="' + esc(k) + '"' + (aspects.includes(k) ? " checked" : "") + ">" + esc(aspectLabel(k)) + "</label>"
    ).join("");
    const body = '<form id="item-form" data-id="' + esc(base.id || "") + '">' +
      '<div class="form-grid">' +
      '<div class="form-field full"><label for="edit-idiom">Идиома *</label><input id="edit-idiom" name="idiom" required value="' + esc(base.idiom || "") + '" placeholder="например, не в своей тарелке"></div>' +
      '<div class="form-field"><label for="edit-lang">Язык</label><select id="edit-lang" name="lang">' +
      ["ru", "en", "ar"].map(l => '<option value="' + l + '"' + (base.lang === l ? " selected" : "") + ">" + esc(langLabel(l)) + "</option>").join("") + "</select></div>" +
      '<div class="form-field"><label for="edit-translit">Транслитерация</label><input id="edit-translit" name="translit" value="' + esc(base.translit || "") + '" placeholder="для арабского"></div>' +
      '<div class="form-field full"><label for="edit-meaning">Значение</label><input id="edit-meaning" name="meaning" value="' + esc(base.meaning && base.meaning.indexOf("Значение не найдено") !== 0 ? base.meaning : "") + '" placeholder="оставить пустым — будет эвристическое описание"></div>' +
      '<div class="form-field full"><label for="edit-literal">Буквально</label><input id="edit-literal" name="literal" value="' + esc(base.literal && base.literal !== "—" ? base.literal : "") + '"></div>' +
      '<div class="form-field"><label for="edit-theme">Тема</label><select id="edit-theme" name="theme">' + themeOptions(base.theme) + "</select></div>" +
      '<div class="form-field"><label for="edit-concept">Смысловой концепт</label><select id="edit-concept" name="concept">' + conceptOptions(base.concept) + "</select></div>" +
      '<div class="form-field"><label for="edit-grammar">Грамматическая модель</label><select id="edit-grammar" name="grammar">' + grammarOptions(base.grammar || (h && h.grammar) || "sentence") + "</select></div>" +
      '<div class="form-field"><label for="edit-grammar-note">Комментарий к грамматике</label><input id="edit-grammar-note" name="grammarNote" value="' + esc(base.grammarNote || (h && h.grammarNote) || "") + '"></div>' +
      '<div class="form-field full"><label>Национальные аспекты</label><div class="check-chips">' + checks + "</div></div>" +
      '<div class="form-field full"><label for="edit-imagery">Образ</label><input id="edit-imagery" name="imagery" value="' + esc(base.imagery || "") + '"></div>' +
      '<div class="form-field full"><label for="edit-note">Комментарий</label><textarea id="edit-note" name="note" rows="2">' + esc(base.note || "") + "</textarea></div>" +
      "</div></form>";
    const actions = '<button class="btn btn-primary btn-sm" type="submit" form="item-form">' + (isEdit ? "Сохранить изменения" : "Добавить идиому") + "</button>" +
      '<button class="btn btn-outline btn-sm" data-action="close-modal">Отмена</button>';
    openModal(modalShell(isEdit ? "Редактирование" : "Новая идиома", isEdit ? base.idiom : "Добавить свою идиому", body, actions, { narrow: true, arabic: base.lang === "ar" }));
  }

  function saveItemForm(form) {
    const fd = new FormData(form);
    const idiom = String(fd.get("idiom") || "").trim();
    if (!idiom) { toast("Введите идиому.", "err"); return; }
    const id = form.dataset.id || "";
    const existing = id ? findItem(id) : null;
    const lang = String(fd.get("lang") || "ru");
    const h = A.heuristic(idiom, lang);
    const aspects = fd.getAll("aspects").filter(k => ASP[k]);
    const theme = String(fd.get("theme") || "character");
    const concept = String(fd.get("concept") || "") || h.concept || null;
    const item = {
      id: existing ? existing.id : uid("imp"),
      lang,
      idiom,
      translit: String(fd.get("translit") || "").trim(),
      literal: String(fd.get("literal") || "").trim() || (existing && existing.literal) || h.literal || "—",
      meaning: String(fd.get("meaning") || "").trim() || (existing && existing.meaning) || h.meaning,
      theme,
      aspects: aspects.length ? aspects : h.aspects,
      concept,
      symbols: existing && existing.symbols && existing.symbols.length ? existing.symbols : h.symbols,
      grammar: String(fd.get("grammar") || "") || (existing ? existing.grammar : h.grammar),
      grammarNote: String(fd.get("grammarNote") || "").trim() || (existing ? existing.grammarNote : h.grammarNote),
      imagery: String(fd.get("imagery") || "").trim() || (existing && existing.imagery) || h.imagery,
      note: String(fd.get("note") || "").trim() || (existing && existing.note) || "Добавлено вручную.",
      origin: "imported",
      status: "manual",
      confidence: 1,
      addedAt: (existing && existing.addedAt) || new Date().toISOString()
    };
    if (existing) {
      const idx = state.imported.findIndex(x => x.id === existing.id);
      if (idx >= 0) state.imported[idx] = cleanItem(item);
    } else {
      state.imported.unshift(cleanItem(item));
    }
    saveState();
    closeModal();
    renderAll();
    toast(existing ? "Карточка обновлена." : "Идиома добавлена в библиотеку.", "ok");
  }

  function deleteItem(id) {
    const item = findItem(id);
    if (!item || item.origin === "corpus") return;
    if (!window.confirm("Удалить «" + item.idiom + "» из библиотеки? Действие можно отменить только вручную.")) return;
    state.imported = state.imported.filter(x => x.id !== id);
    state.savedComparisons = state.savedComparisons.filter(p => p.a !== id && p.b !== id);
    if (state.compareA === id) state.compareA = null;
    if (state.compareB === id) state.compareB = null;
    saveState();
    closeModal();
    renderAll();
    toast("Идиома удалена.", "ok");
  }

  function toggleSaveComparison() {
    const a = findItem(state.compareA), b = findItem(state.compareB);
    if (!a || !b) return;
    const k = pairKey(a.id, b.id);
    const idx = state.savedComparisons.findIndex(p => pairKey(p.a, p.b) === k);
    if (idx >= 0) {
      state.savedComparisons.splice(idx, 1);
      toast("Пара убрана из отчёта.");
    } else {
      state.savedComparisons.push({ a: a.id, b: b.id, at: new Date().toISOString() });
      toast("Пара добавлена в отчёт.", "ok");
    }
    saveState();
    renderCompare();
    renderReport();
  }

  /* ---------------- report actions ---------------- */
  function previewReport() {
    const html = window.IdiomReport.buildReportDocument(buildReportInput());
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    openModal(modalShell("Предпросмотр отчёта", "Так будет выглядеть документ",
      '<iframe class="preview-frame" src="' + state.previewUrl + '" title="Предпросмотр отчёта"></iframe>',
      '<button class="btn btn-primary btn-sm" data-action="download-report">Скачать HTML</button>' +
      '<button class="btn btn-outline btn-sm" data-action="print-report">Печать / PDF</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="close-modal">Закрыть</button>', { narrow: true }));
  }

  function printReport() {
    const ok = window.IdiomReport.printHtml(buildReportInput());
    if (!ok) toast("Браузер заблокировал новое окно. Разрешите всплывающие окна для печати.", "err");
  }

  function downloadReport() {
    window.IdiomReport.downloadHtml(buildReportInput());
    toast("HTML-отчёт скачан.", "ok");
  }

  /* ---------------- import file ---------------- */
  async function handleFile(file) {
    if (!file) return;
    const name = file.name || "document";
    const ext = (name.split(".").pop() || "").toLowerCase();
    const allowed = ["docx", "xlsx", "xlsm", "txt", "csv", "tsv", "md", "json", "pdf"];
    if (!allowed.includes(ext)) { toast("Формат ." + ext + " не поддерживается. Сохраните как DOCX, XLSX, TXT или CSV.", "err"); return; }
    if (file.size > 15 * 1024 * 1024) { toast("Файл больше 15 МБ.", "err"); return; }
    const dz = $("#dropzone");
    dz.classList.add("busy");
    setFileNote("Читаю «" + name + "»…");
    try {
      let text = "", format = ext;
      if (["docx", "xlsx", "xlsm", "pdf"].includes(ext)) {
        if (location.protocol === "file:") {
          throw new Error("Для чтения " + ext.toUpperCase() + " запустите приложение через start.bat (локальный сервер).");
        }
        const res = await fetch("/api/parse", {
          method: "POST",
          headers: { "X-Filename": encodeURIComponent(name) },
          body: file
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Не удалось разобрать файл.");
        text = data.text || "";
        format = data.format || ext;
        if (!text.trim()) throw new Error("В документе не найден текст.");
        if (data.warning) toast(data.warning, "err");
      } else {
        text = await file.text();
      }
      if (!text.trim()) throw new Error("Файл пуст или текст не извлекается.");
      if (ext === "json") {
        try {
          const parsed = JSON.parse(text);
          const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : []);
          if (list.length && list[0] && list[0].idiom) {
            text = "idiom\tlang\tmeaning\n" + list.map(x =>
              [x.idiom, x.lang || "", x.meaning || ""].map(v => String(v).replace(/\t/g, " ")).join("\t")
            ).join("\n");
            format = "json → список";
          }
        } catch (e) { /* оставляем JSON как текст */ }
      }
      $("#import-text").value = text;
      const lines = text.split("\n").filter(x => x.trim()).length;
      setFileNote("«" + name + "» · " + format.toUpperCase() + " · строк: " + lines + ". Проверьте список и нажмите «Разобрать список».", "ok");
      toast("Файл загружен: " + lines + " строк.", "ok");
    } catch (e) {
      setFileNote(e.message || "Ошибка чтения файла.", "err");
      toast(e.message || "Ошибка чтения файла.", "err");
    } finally {
      dz.classList.remove("busy");
      const input = $("#file-input");
      if (input) input.value = "";
    }
  }

  function setupDropzone() {
    const dz = $("#dropzone");
    const input = $("#file-input");
    dz.addEventListener("click", () => input.click());
    dz.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
    });
    input.addEventListener("change", () => handleFile(input.files && input.files[0]));
    ["dragenter", "dragover"].forEach(ev => dz.addEventListener(ev, e => {
      e.preventDefault(); e.stopPropagation(); dz.classList.add("dragover");
    }));
    ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, e => {
      e.preventDefault(); e.stopPropagation(); dz.classList.remove("dragover");
    }));
    dz.addEventListener("drop", e => {
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
  }

  function loadDemo() {
    $("#import-text").value = [
      "не в своей тарелке",
      "копейка рубль бережёт",
      "семь раз отмерь, один раз отрежь",
      "собаку съел",
      "a fish out of water",
      "when pigs fly",
      "once bitten, twice shy",
      "the elephant in the room",
      "بكرة في المشمش",
      "اللي على راسه بطحة يحسس عليها",
      "عين الحسود فيها عود",
      "الضيف على العين والراس"
    ].join("\n");
    setFileNote("Демонстрационный список: 12 строк, три языка и одна идиома вне корпуса.", "ok");
    toast("Пример загружен — нажмите «Разобрать список».", "ok");
  }

  /* ---------------- server status ---------------- */
  async function checkServer() {
    const dot = $("#server-dot");
    const stateEl = $("#server-state");
    if (location.protocol === "file:") {
      dot.classList.add("offline");
      if (stateEl) stateEl.innerHTML = '<span class="dot"></span> офлайн-режим: DOCX/XLSX и поиск недоступны';
      if (stateEl) stateEl.classList.add("offline");
      return;
    }
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) throw new Error("offline");
      dot.classList.add("online");
      if (stateEl) { stateEl.innerHTML = '<span class="dot"></span> локальный сервер подключён'; stateEl.classList.add("online"); }
    } catch (e) {
      dot.classList.add("offline");
      if (stateEl) { stateEl.innerHTML = '<span class="dot"></span> сервер недоступен: TXT/CSV работают, DOCX/XLSX — нет'; stateEl.classList.add("offline"); }
    }
  }

  /* ---------------- global render ---------------- */
  function renderAll() {
    renderOverview();
    renderLibrary();
    renderThemes();
    renderMentality();
    renderCompareSelects();
    renderCompare();
    renderClusters();
    renderReport();
  }

  /* ---------------- events ---------------- */
  function handleAction(actionEl, e) {
    const action = actionEl.dataset.action;
    switch (action) {
      case "close-modal": closeModal(); break;
      case "modal-backdrop": closeModal(); break;
      case "add-manual": openItemEditor(null); break;
      case "clear-filters":
        state.filters = { q: "", lang: "all", theme: "all", aspect: "all", sort: "theme" };
        $("#library-search").value = "";
        $("#filter-theme").value = "all";
        $("#filter-aspect").value = "all";
        renderLibrary();
        break;
      case "analyze-list": analyzeList(); break;
      case "load-demo": loadDemo(); break;
      case "clear-import":
        $("#import-text").value = "";
        setFileNote("");
        state.analysis = [];
        renderAnalysis();
        break;
      case "clear-analysis":
        state.analysis = [];
        renderAnalysis();
        break;
      case "add-all-analysis": addAllAnalysis(); break;
      case "export-analysis": exportAnalysisCSV(); break;
      case "analysis-add": {
        const idx = Number(actionEl.dataset.index);
        const ok = addAnalysis(idx);
        if (ok && actionEl.closest("#modal-root")) closeModal();
        break;
      }
      case "analysis-detail": {
        const idx = Number(actionEl.dataset.index);
        const w = state.analysis[idx];
        if (w) openDetailData(w.data, idx);
        break;
      }
      case "analysis-lookup": {
        if (actionEl.dataset.index !== undefined) {
          const w = state.analysis[Number(actionEl.dataset.index)];
          if (w) openLookup(w.data);
        } else {
          const item = findItem(actionEl.dataset.id);
          if (item) openLookup(item);
        }
        break;
      }
      case "detail": openDetail(actionEl.dataset.id); break;
      case "lang-filter":
        state.filters = { q: "", lang: actionEl.dataset.lang, theme: "all", aspect: "all", sort: state.filters.sort };
        $("#library-search").value = "";
        $("#filter-theme").value = "all";
        $("#filter-aspect").value = "all";
        switchTab("library");
        break;
      case "theme-filter":
        state.filters = { q: "", lang: "all", theme: actionEl.dataset.theme, aspect: "all", sort: state.filters.sort };
        $("#library-search").value = "";
        $("#filter-theme").value = actionEl.dataset.theme;
        $("#filter-aspect").value = "all";
        switchTab("library");
        break;
      case "lookup": {
        const item = findItem(actionEl.dataset.id);
        if (item) openLookup(item);
        break;
      }
      case "compare-as-a":
        state.compareA = actionEl.dataset.id;
        closeModal(); saveState(); switchTab("compare");
        break;
      case "compare-as-b":
        state.compareB = actionEl.dataset.id;
        closeModal(); saveState(); switchTab("compare");
        break;
      case "edit-item": {
        const item = findItem(actionEl.dataset.id);
        if (item) openItemEditor(item);
        break;
      }
      case "delete-item": deleteItem(actionEl.dataset.id); break;
      case "swap-compare": {
        const t = state.compareA; state.compareA = state.compareB; state.compareB = t;
        saveState(); renderCompareSelects(); renderCompare();
        break;
      }
      case "auto-match": autoMatch(); break;
      case "featured-compare": {
        const entries = state.featured && state.featured.entries ? state.featured.entries : [];
        if (entries.length >= 2) {
          state.compareA = entries[0].id;
          state.compareB = entries[1].id;
          saveState();
          switchTab("compare");
        }
        break;
      }
      case "select-b":
        state.compareB = actionEl.dataset.id;
        saveState(); renderCompareSelects(); renderCompare();
        break;
      case "toggle-save-compare": toggleSaveComparison(); break;
      case "compare-cluster": compareCluster(actionEl.dataset.concept); break;
      case "remove-saved": {
        state.savedComparisons.splice(Number(actionEl.dataset.index), 1);
        saveState(); renderReport(); renderCompare();
        toast("Сопоставление убрано из отчёта.");
        break;
      }
      case "preview-report": previewReport(); break;
      case "download-report": downloadReport(); break;
      case "print-report": printReport(); break;
      case "export-csv": exportCSV(); break;
      case "export-json": exportJSON(); break;
      case "load-saved":
        state.compareA = actionEl.dataset.a;
        state.compareB = actionEl.dataset.b;
        saveState(); switchTab("compare");
        break;
      default: break;
    }
  }

  function bindEvents() {
    document.addEventListener("click", e => {
      const tabBtn = e.target.closest("[data-tab]");
      if (tabBtn) {
        e.preventDefault();
        switchTab(tabBtn.dataset.tab);
        return;
      }
      const langBtn = e.target.closest("[data-lang-filter]");
      if (langBtn) {
        state.filters.lang = langBtn.dataset.langFilter;
        renderLibrary();
        return;
      }
      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      if (actionEl.dataset.action === "modal-backdrop" && e.target !== actionEl) return;
      handleAction(actionEl, e);
    });

    document.addEventListener("input", e => {
      if (e.target.id === "library-search") {
        state.filters.q = e.target.value;
        renderLibrary();
      } else if (e.target.id === "report-title-input") {
        state.reportTitle = e.target.value;
        saveState();
      } else if (e.target.id === "report-subtitle-input") {
        state.reportSubtitle = e.target.value;
        saveState();
      }
    });

    document.addEventListener("change", e => {
      if (e.target.id === "filter-theme") { state.filters.theme = e.target.value; renderLibrary(); }
      else if (e.target.id === "filter-aspect") { state.filters.aspect = e.target.value; renderLibrary(); }
      else if (e.target.id === "filter-sort") { state.filters.sort = e.target.value; renderLibrary(); }
      else if (e.target.id === "compare-a") {
        state.compareA = e.target.value || null; saveState(); renderCompare();
      } else if (e.target.id === "compare-b") {
        state.compareB = e.target.value || null; saveState(); renderCompare();
      } else if (/^report-opt-/.test(e.target.id)) {
        const map = {
          "report-opt-themes": "includeThemes",
          "report-opt-aspects": "includeAspects",
          "report-opt-clusters": "includeClusters",
          "report-opt-comparisons": "includeComparisons",
          "report-opt-catalog": "includeCatalog",
          "report-opt-method": "includeMethod"
        };
        if (map[e.target.id]) { state.reportOptions[map[e.target.id]] = e.target.checked; saveState(); }
      }
    });

    document.addEventListener("submit", e => {
      if (e.target && e.target.id === "item-form") {
        e.preventDefault();
        saveItemForm(e.target);
      }
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && $("#modal-root").innerHTML) closeModal();
    });

    setupDropzone();
  }

  /* ---------------- init ---------------- */
  function init() {
    initFilterOptions();
    bindEvents();
    const hash = (location.hash || "").replace("#", "");
    const initial = ["overview", "library", "import", "themes", "compare", "mentality", "report"].includes(hash) ? hash : "overview";
    renderAll();
    switchTab(initial, true);
    checkServer();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
