/* ============================================================
   Генератор автономного HTML-отчёта (скачивание / печать)
   ============================================================ */
(function () {
  "use strict";

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const L = window.LANG_META;
  const C = window.IdiomCompare;

  function idiomLine(item, rtl) {
    const dir = rtl || item.lang === "ar" ? ' dir="rtl" lang="ar"' : "";
    return '<span class="idiom"' + dir + ">" + esc(item.idiom) + "</span>" +
      (item.translit ? '<div class="translit">' + esc(item.translit) + "</div>" : "");
  }

  function aspectChips(item) {
    return (item.aspects || []).map(a => '<span class="chip">' + esc(C.aspectLabel(a)) + "</span>").join("");
  }

  function langBadge(lang) {
    return '<span class="lang lang-' + lang + '">' + esc(L[lang].short) + "</span>";
  }

  function autoComparisons(items) {
    const clusters = C.conceptClusters(items);
    const out = [];
    for (const cl of clusters) {
      const langs = cl.langsPresent;
      if (langs.length < 2) continue;
      const a = cl.langs[langs[0]][0];
      const b = cl.langs[langs[1]][0];
      if (a && b && a.lang !== b.lang) out.push(C.compare(a, b));
      if (out.length >= 3) break;
    }
    return out;
  }

  function comparisonBlock(cmp) {
    if (!cmp) return "";
    const a = cmp.a, b = cmp.b;
    return '<article class="cmp">' +
      '<div class="cmp-head"><div>' + langBadge(a.lang) + idiomLine(a) + '<div class="muted">' + esc(a.meaning) + "</div></div>" +
      '<div class="score"><strong>' + cmp.score + '</strong><span>/ 100</span><em>' + esc(cmp.verdict) + "</em></div>" +
      "<div>" + langBadge(b.lang) + idiomLine(b) + '<div class="muted">' + esc(b.meaning) + "</div></div></div>" +
      '<table class="mini"><tbody>' +
      "<tr><th>Тема</th><td>" + esc(C.themeLabel(a.theme)) + "</td><td>" + esc(C.themeLabel(b.theme)) + "</td></tr>" +
      "<tr><th>Аспекты</th><td>" + esc((a.aspects || []).map(C.aspectLabel).join(", ")) + "</td><td>" + esc((b.aspects || []).map(C.aspectLabel).join(", ")) + "</td></tr>" +
      "<tr><th>Символы</th><td>" + esc(C.symbolLabels(a).join(", ") || "—") + "</td><td>" + esc(C.symbolLabels(b).join(", ") || "—") + "</td></tr>" +
      "<tr><th>Быт</th><td>" + esc(C.objectLabels(a).join(", ") || "—") + "</td><td>" + esc(C.objectLabels(b).join(", ") || "—") + "</td></tr>" +
      "<tr><th>Грамматика</th><td>" + esc(C.grammarLabel(a.grammar)) + "</td><td>" + esc(C.grammarLabel(b.grammar)) + "</td></tr>" +
      "</tbody></table>" +
      '<div class="two"><div><h4>Что сближает</h4><ul>' + cmp.common.map(x => "<li><b>" + esc(x.title) + ":</b> " + esc(x.text) + "</li>").join("") + "</ul></div>" +
      '<div><h4>Чем различаются</h4><ul>' + cmp.differences.map(x => "<li><b>" + esc(x.title) + ":</b> " + esc(x.text) + "</li>").join("") + "</ul></div></div>" +
      '<p class="interp">' + esc(cmp.interpretation) + "</p></article>";
  }

  function buildReportDocument(input) {
    const items = input.items || [];
    const options = Object.assign({
      includeCatalog: true, includeThemes: true, includeAspects: true,
      includeClusters: true, includeComparisons: true, includeMethod: true
    }, input.options || {});
    const title = input.title || "Идиомы как зеркало национального менталитета";
    const subtitle = input.subtitle || "Сопоставительный анализ русской, английской и египетской арабской идиоматики";
    const date = new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
    const themes = C.themeStats(items);
    const aspects = C.aspectStats(items);
    const clusters = C.conceptClusters(items);
    const shared = C.meaningfulShared(aspects);
    const unique = aspects.filter(a => a.langCount === 1);
    const comparisons = (input.comparisons && input.comparisons.length)
      ? input.comparisons
      : autoComparisons(items);
    const byLang = { ru: [], en: [], ar: [] };
    items.forEach(i => { if (byLang[i.lang]) byLang[i.lang].push(i); });

    const topThemes = themes.slice(0, 5).map(t => t.key + " («" + C.themeLabel(t.key) + "», " + t.total + ")");
    const topShared = shared.slice(0, 7);

    let conclusions = "Корпус включает <b>" + items.length + "</b> идиом: " +
      byLang.ru.length + " русских, " + byLang.en.length + " английских и " + byLang.ar.length + " египетских арабских. " +
      "Наиболее плотно представлены темы: " + topThemes.map(esc).join("; ") + ". ";
    conclusions += "Сквозными для двух и более языков оказываются <b>" + shared.length + "</b> аспектов менталитета";
    if (topShared.length) {
      conclusions += ", среди них " + topShared.slice(0, 5).map(a => "«" + esc(a.label) + "»").join(", ");
    }
    conclusions += ". ";
    if (clusters.length) {
      conclusions += "Выделено <b>" + clusters.length + "</b> межъязыковых концептуальных гнёзд — смысловых узлов, в которых языки встречаются при разной образности. ";
    }
    conclusions += "Сопоставления показывают, что совпадение смысла далеко не всегда означает совпадение образа: бережливость может опираться на копейку, пенни или пиастр, а ложное обещание — на дождь в четверг, летающую свинью или абрикос.";

    const langCards = ["ru", "en", "ar"].map(lang => {
      const top = C.topAspects(items, lang, 4);
      const profile = L[lang].profile;
      const sample = byLang[lang][0];
      return '<div class="card lang-card lang-' + lang + '">' +
        '<div class="eyebrow">' + esc(L[lang].short) + " · " + esc(L[lang].label) + "</div>" +
        "<h3>" + esc(profile.title) + "</h3><p>" + esc(profile.summary) + "</p>" +
        '<div class="chips">' + top.map(a => '<span class="chip">' + esc(a.label) + " · " + (a[lang] ? a[lang].length : 0) + "</span>").join("") + "</div>" +
        (sample ? '<div class="sample">' + idiomLine(sample) + '<div class="muted">' + esc(sample.meaning) + "</div></div>" : "") +
        "</div>";
    }).join("");

    const themeRows = options.includeThemes ? themes.map(t => {
      const examples = t.items.slice(0, 3).map(i => '<div class="ex">' + langBadge(i.lang) + idiomLine(i) + "</div>").join("");
      return '<article class="theme-card"><header><span>' + esc(C.themeLabel(t.key)) + "</span><b>" + t.total +
        '</b></header><div class="bars"><i style="width:' + Math.round(t.ru / Math.max(1, t.total) * 100) + '%;background:#b5532f"></i>' +
        '<i style="width:' + Math.round(t.en / Math.max(1, t.total) * 100) + '%;background:#1f5f5b"></i>' +
        '<i style="width:' + Math.round(t.ar / Math.max(1, t.total) * 100) + '%;background:#a47c27"></i></div>' +
        '<div class="counts">RU ' + t.ru + " · EN " + t.en + " · AR " + t.ar + '</div><div class="examples">' + examples + "</div></article>";
    }).join("") : "";

    const sharedRows = options.includeAspects ? shared.map(a => {
      const evidence = ["ru", "en", "ar"].map(lang => {
        if (!a[lang].length) return "";
        return '<div class="ev"><span class="lang lang-' + lang + '">' + esc(L[lang].short) + "</span>" +
          a[lang].slice(0, 3).map(i => '<div class="ev-item">' + idiomLine(i) + "</div>").join("") + "</div>";
      }).join("");
      return '<article class="aspect-card"><div class="aspect-head"><h3>' + esc(a.label) + "</h3><span>" + a.total + " идиом · " + a.langCount + " языка</span></div>" +
        '<p class="muted">' + esc(a.desc) + "</p><div class=\"ev-grid\">" + evidence + "</div></article>";
    }).join("") : "";

    const clusterRows = options.includeClusters ? clusters.map(cl => {
      const cells = ["ru", "en", "ar"].map(lang => {
        const arr = cl.langs[lang] || [];
        if (!arr.length) return '<td class="empty">—</td>';
        return "<td>" + arr.map(i => '<div class="cl-item">' + idiomLine(i) + '<div class="muted">' + esc(i.meaning) + "</div></div>").join("") + "</td>";
      }).join("");
      return '<article class="cluster"><header><h3>' + esc(cl.label) + '</h3><span>' + cl.count + " языка</span></header>" +
        '<p class="muted">' + esc(cl.desc) + '</p><table class="cluster-table"><thead><tr><th>RU</th><th>EN</th><th>AR-EG</th></tr></thead><tbody><tr>' + cells + "</tr></tbody></table></article>";
    }).join("") : "";

    const comparisonHtml = options.includeComparisons ? comparisons.map(comparisonBlock).join("") : "";

    const catalogRows = options.includeCatalog ? items.map(i =>
      "<tr><td>" + langBadge(i.lang) + "</td><td>" + idiomLine(i) + '<div class="muted">' + esc(i.meaning) + "</div></td><td>" +
      esc(C.themeLabel(i.theme)) + "</td><td>" + esc((i.aspects || []).map(C.aspectLabel).join(", ")) + "</td><td>" +
      esc(C.symbolLabels(i).join(", ") || "—") + "</td><td>" + esc(C.grammarLabel(i.grammar)) + "</td></tr>"
    ).join("") : "";

    let sectionNo = 0;
    const numbers = {
      method: options.includeMethod ? ++sectionNo : null,
      profiles: ++sectionNo,
      themes: options.includeThemes ? ++sectionNo : null,
      aspects: options.includeAspects ? ++sectionNo : null,
      clusters: options.includeClusters ? ++sectionNo : null,
      comparisons: options.includeComparisons ? ++sectionNo : null,
      conclusions: ++sectionNo,
      catalog: options.includeCatalog ? ++sectionNo : null
    };

    const methodHtml = options.includeMethod ? `<section>
    <h2>${numbers.method}. Материал и метод</h2>
    <p>В отчёте сопоставляются устойчивые выражения трёх языков: русского, английского и египетского арабского. Каждая идиома описана по единой схеме: буквальный образ, актуальное значение, тематическая группа, черты национального менталитета, ключевые символы, бытовые реалии и грамматическая структура.</p>
    <p>Сопоставление строится не только по смыслу, но и по тому, <b>как</b> смысл упакован: какие предметы и животные выбраны, что вынесено в начало фразы, использована ли отрицательная, сравнительная или императивная конструкция. Поэтому близкие по значению идиомы могут получать разную оценку сходства: от полного эквивалента до «общего смысла при разной образности».</p>
    <p class="muted">Разметка является исследовательской интерпретацией, а не окончательным лексикографическим описанием. Один и тот же концепт может получать разные названия в разных научных традициях.</p>
  </section>` : "";

    const sourcesHtml = options.includeMethod ? `<section class="sources">
    <h2>Источники и ограничения</h2>
    <p>Корпус составлен из широко употребительных идиом и пословиц. Русские и английские единицы даны в литературной норме; египетские — в разговорной орфографии с транслитерацией. Источники: русский фразеологический фонд; английские идиомы и пословицы в стандартном употреблении; египетский разговорный пословичный фонд. Для египетских единиц возможны региональные и орфографические варианты.</p>
    <p>Онлайн-проверка значений выполняется через Викисловарь (ru/en/ar) и, если статья не найдена, через веб-поиск. Требуется интернет-соединение и локальный сервер. Автоматическая эвристическая разметка незнакомых идиом имеет вероятностный характер и помечена в приложении как требующая проверки.</p>
  </section>` : "";

    return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root { --paper:#f7f3ea; --white:#fffdf8; --ink:#1e2a2b; --muted:#65706d; --line:#d8cfbd; --terra:#b5532f; --teal:#1f5f5b; --gold:#a47c27; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--paper); color:var(--ink); font-family:"Segoe UI", Arial, sans-serif; font-size:11pt; line-height:1.55; }
  @page { size:A4; margin:16mm 14mm; }
  .page { max-width: 920px; margin: 0 auto; padding: 34px 30px 60px; background: var(--white); }
  .cover { min-height: 92vh; display:flex; flex-direction:column; justify-content:center; page-break-after: always; border-bottom: 1px solid var(--line); }
  .eyebrow { text-transform:uppercase; letter-spacing:.14em; font-size:8pt; color:var(--terra); font-weight:700; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-size: 31pt; line-height:1.12; margin:14px 0 12px; font-weight:600; }
  h1 em { color:var(--terra); font-style:italic; }
  h2 { font-family: Georgia, serif; font-size:19pt; margin:48px 0 14px; padding-bottom:8px; border-bottom:1px solid var(--line); font-weight:600; }
  h3 { font-family: Georgia, serif; font-size:13pt; margin:0 0 8px; font-weight:600; }
  h4 { margin: 12px 0 6px; font-size:10pt; text-transform:uppercase; letter-spacing:.08em; color:var(--teal); }
  p { margin: 0 0 10px; }
  .subtitle { color:var(--muted); font-size:13pt; max-width:620px; font-family:Georgia,serif; }
  .meta { margin-top:28px; color:var(--muted); font-size:9pt; }
  .stats { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-top:34px; }
  .stat { border:1px solid var(--line); padding:12px; background:var(--paper); }
  .stat b { display:block; font-family:Georgia,serif; font-size:20pt; color:var(--terra); line-height:1.1; }
  .stat span { font-size:8pt; text-transform:uppercase; letter-spacing:.08em; color:var(--muted); }
  .cards { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .card { border:1px solid var(--line); padding:14px; background:var(--paper); }
  .lang-card h3 { min-height:34px; }
  .lang-card p { font-size:9.5pt; }
  .lang-ru { border-top:4px solid var(--terra); } .lang-en { border-top:4px solid var(--teal); } .lang-ar { border-top:4px solid var(--gold); }
  .lang { display:inline-block; font-size:7.5pt; font-weight:700; letter-spacing:.06em; padding:2px 6px; border-radius:2px; margin-right:6px; vertical-align:middle; }
  .lang-ru { background:#f0ddd2; color:#8d3f22; } .lang-en { background:#dce9e4; color:#174a47; } .lang-ar { background:#efe3c6; color:#7a5a1c; }
  .lang-badge-ru { border-top:4px solid var(--terra); } .lang-badge-en { border-top:4px solid var(--teal); } .lang-badge-ar { border-top:4px solid var(--gold); }
  .chips { display:flex; flex-wrap:wrap; gap:4px; margin:8px 0; }
  .chip { border:1px solid var(--line); background:var(--white); padding:2px 7px; font-size:8pt; border-radius:20px; }
  .idiom { font-family:Georgia,serif; font-size:12pt; font-weight:600; }
  .idiom[dir="rtl"] { font-family:"Noto Naskh Arabic","Segoe UI",Tahoma,sans-serif; line-height:1.7; }
  .translit { font-size:8pt; color:var(--muted); font-style:italic; }
  .muted { color:var(--muted); font-size:9pt; }
  .sample { margin-top:10px; padding-top:10px; border-top:1px dashed var(--line); }
  .themes { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; }
  .theme-card { border:1px solid var(--line); padding:12px; break-inside:avoid; }
  .theme-card header { display:flex; justify-content:space-between; align-items:baseline; gap:8px; }
  .theme-card header span { font-weight:600; }
  .theme-card header b { font-family:Georgia,serif; font-size:16pt; color:var(--terra); }
  .bars { display:flex; height:5px; margin:8px 0 5px; background:#e9e2d4; border-radius:3px; overflow:hidden; }
  .bars i { display:block; height:100%; }
  .counts { font-size:7.5pt; color:var(--muted); letter-spacing:.05em; }
  .examples { margin-top:7px; display:grid; gap:3px; }
  .ex { font-size:9pt; }
  .ex .idiom { font-size:10pt; }
  .aspect-card { border:1px solid var(--line); padding:13px; margin-bottom:10px; break-inside:avoid; }
  .aspect-head { display:flex; justify-content:space-between; align-items:baseline; gap:10px; }
  .aspect-head span { font-size:8pt; color:var(--muted); white-space:nowrap; }
  .ev-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:9px; }
  .ev-item { font-size:9pt; margin:4px 0; }
  .ev-item .idiom { font-size:10pt; }
  .cluster { border:1px solid var(--line); margin-bottom:14px; padding:13px; break-inside:avoid; }
  .cluster header { display:flex; justify-content:space-between; align-items:baseline; gap:10px; }
  .cluster header span { font-size:8pt; color:var(--muted); }
  .cluster-table { width:100%; border-collapse:collapse; table-layout:fixed; margin-top:8px; }
  .cluster-table th { font-size:7.5pt; text-transform:uppercase; letter-spacing:.1em; color:var(--muted); text-align:left; border-bottom:1px solid var(--line); padding:5px; }
  .cluster-table td { vertical-align:top; border-right:1px solid #eee7da; padding:7px 6px 7px 0; font-size:9pt; }
  .cluster-table td:last-child { border-right:0; }
  .cluster-table .empty { color:#b7ae9c; text-align:center; }
  .cl-item { margin-bottom:7px; }
  .cl-item .idiom { font-size:10.5pt; }
  .cmp { border:1px solid var(--line); padding:14px; margin-bottom:16px; break-inside:avoid; background:var(--paper); }
  .cmp-head { display:grid; grid-template-columns:1fr auto 1fr; gap:14px; align-items:center; }
  .score { text-align:center; min-width:105px; }
  .score strong { font-family:Georgia,serif; font-size:24pt; color:var(--terra); display:block; line-height:1; }
  .score span { font-size:7pt; color:var(--muted); }
  .score em { display:block; font-size:7.5pt; color:var(--teal); font-style:normal; margin-top:3px; }
  table.mini { width:100%; border-collapse:collapse; margin:12px 0; font-size:8.5pt; }
  table.mini th { text-align:left; color:var(--muted); font-weight:600; width:74px; padding:3px 5px; border-bottom:1px solid #eee7da; }
  table.mini td { padding:3px 5px; border-bottom:1px solid #eee7da; vertical-align:top; }
  .two { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  .two ul { margin:0; padding-left:16px; font-size:9pt; }
  .two li { margin-bottom:4px; }
  .interp { border-left:3px solid var(--teal); padding:7px 10px; background:#eef4f0; font-size:9.5pt; }
  table.catalog { width:100%; border-collapse:collapse; font-size:8pt; }
  table.catalog th { text-align:left; color:var(--muted); font-size:7pt; text-transform:uppercase; letter-spacing:.08em; border-bottom:1px solid var(--line); padding:5px; }
  table.catalog td { border-bottom:1px solid #eee7da; padding:5px; vertical-align:top; }
  table.catalog .idiom { font-size:9.5pt; }
  .conclusion { background:#f0ece1; border:1px solid var(--line); padding:16px; font-family:Georgia,serif; font-size:11pt; }
  .sources { font-size:8.5pt; color:var(--muted); }
  footer { margin-top:40px; padding-top:10px; border-top:1px solid var(--line); color:var(--muted); font-size:8pt; display:flex; justify-content:space-between; }
  @media print { .page { padding:0; } .cover { min-height: 88vh; } a { color:inherit; text-decoration:none; } }
  @media (max-width: 720px) { .cards,.themes,.ev-grid { grid-template-columns:1fr; } .cmp-head { grid-template-columns:1fr; text-align:center; } .two { grid-template-columns:1fr; } .stats { grid-template-columns:repeat(2,1fr); } }
</style>
</head>
<body>
<div class="page">
  <header class="cover">
    <div class="eyebrow">Сравнительная лингвистика · RU · EN · AR-EG</div>
    <h1>${esc(title).replace(/национального/g, "<em>национального</em>")}</h1>
    <p class="subtitle">${esc(subtitle)}</p>
    <div class="stats">
      <div class="stat"><b>${items.length}</b><span>идиом в корпусе</span></div>
      <div class="stat"><b>3</b><span>языка</span></div>
      <div class="stat"><b>${themes.length}</b><span>тематических групп</span></div>
      <div class="stat"><b>${clusters.length}</b><span>межъязыковых гнёзд</span></div>
    </div>
    <div class="meta">Отчёт сформирован ${esc(date)} · ИдиомЛаб<br>
    ${byLang.ru.length} русских · ${byLang.en.length} английских · ${byLang.ar.length} египетских арабских идиом</div>
  </header>

  ${methodHtml}

  <section>
    <h2>${numbers.profiles}. Языковые профили</h2>
    <div class="cards">${langCards}</div>
  </section>

  ${options.includeThemes ? `<section><h2>${numbers.themes}. Тематические группы</h2><div class="themes">${themeRows}</div></section>` : ""}

  ${options.includeAspects ? `<section><h2>${numbers.aspects}. Общие и различные черты менталитета</h2>
    <p>Ниже собраны аспекты, которые устойчиво встречаются как минимум в двух языках: в каждом из них представлено не менее двух идиом. Это не означает, что каждый носитель думает именно так: речь идёт о частотных культурных установках, закреплённых в идиоматике.</p>
    ${sharedRows}
    <h3 style="margin-top:26px">Языковые акценты</h3>
    <p>${["ru","en","ar"].map(lang => {
      const top = C.topAspects(items, lang, 3);
      const uniq = unique.filter(a => a[lang].length).slice(0, 3);
      return "<b>" + esc(L[lang].label) + ":</b> " + top.map(a => esc(a.label)).join(", ") +
        (uniq.length ? " (уникальные акценты: " + uniq.map(a => esc(a.label)).join(", ") + ")" : "") + ".";
    }).join(" ")}</p>
  </section>` : ""}

  ${options.includeClusters ? `<section><h2>${numbers.clusters}. Концептуальные гнёзда</h2>
    <p>Гнездо объединяет идиомы разных языков вокруг одного смыслового узла. Внутри гнезда видно, как одна и та же культурная задача решается разными образами и разной грамматикой.</p>
    ${clusterRows || "<p>Межъязыковых гнёзд не обнаружено.</p>"}</section>` : ""}

  ${options.includeComparisons ? `<section><h2>${numbers.comparisons}. Сопоставления</h2>${comparisonHtml || "<p>Сопоставления не выбраны.</p>"}</section>` : ""}

  <section>
    <h2>${numbers.conclusions}. Выводы</h2>
    <div class="conclusion">${conclusions}</div>
    <p style="margin-top:14px">Сходство идиом не следует читать как доказательство одинакового менталитета. Скорее, это следы общих практик — земледелия, приготовления пищи, торговли, религии, семейного быта, — которые разные языки по-разному переработали в образ. Наиболее продуктивный уровень сопоставления — не отдельная идиома, а <b>концептуальное гнездо</b>: именно там видны и общая логика, и культурная специфика.</p>
  </section>

  ${options.includeCatalog ? `<section><h2>${numbers.catalog}. Каталог идиом</h2>
    <table class="catalog"><thead><tr><th>Яз.</th><th>Идиома и значение</th><th>Тема</th><th>Аспекты</th><th>Символы</th><th>Грамматика</th></tr></thead><tbody>${catalogRows}</tbody></table>
  </section>` : ""}

  ${sourcesHtml}

  <footer><span>ИдиомЛаб · сравнительный анализ идиоматики</span><span>${esc(date)}</span></footer>
</div>
</body>
</html>`;
  }

  function downloadHtml(input) {
    const html = buildReportDocument(input);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "idiomlab-report.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function printHtml(input) {
    const html = buildReportDocument(input);
    const w = window.open("", "_blank");
    if (!w) return false;
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => { try { w.print(); } catch (e) {} }, 500);
    return true;
  }

  window.IdiomReport = { buildReportDocument, downloadHtml, printHtml, esc };
})();
