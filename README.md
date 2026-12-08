<div align="center">

# IdiomLab

### Idioms as a mirror of national mentality

A local-first workbench for comparative analysis of **Russian**, **English**, and **Egyptian Arabic** idioms.

[Русская версия](README.ru.md) · [Features](#features) · [Quick start](#quick-start) · [Screenshots](#screenshots) · [License](#license)

![Python](https://img.shields.io/badge/Python-3.10%2B-1f5f5b?style=flat-square&logo=python&logoColor=white)
![Languages](https://img.shields.io/badge/languages-RU%20%7C%20EN%20%7C%20AR--EG-b5532f?style=flat-square)
![Dependencies](https://img.shields.io/badge/runtime-stdlib%20only-a47c27?style=flat-square)
![License](https://img.shields.io/badge/license-Proprietary%20%C2%B7%20All%20Rights%20Reserved-1d292a?style=flat-square)

[![IdiomLab overview](docs/overview.png)](docs/overview.png)

</div>

IdiomLab turns a plain list of idioms into a structured comparative study. It identifies themes, national-mentality aspects, symbols, everyday objects and grammatical patterns; groups expressions by theme and concept; and explains where Russian, English and Egyptian Arabic worldviews converge or diverge.

The project is designed for students, linguists, translators and anyone researching cultural semantics. It runs locally, keeps imported material in the browser, and produces a standalone HTML/PDF report.

## Features

| Area | What it does |
|---|---|
| **Import** | DOCX, XLSX, TXT, CSV, MD and PDF; paste text or upload a document. Detects `idiom / lang / meaning` columns and language prefixes such as `ru:`, `en:` and `ar:`. |
| **Per-idiom analysis** | Language, thematic group, national-mentality aspects, concept, symbols, everyday realia, grammatical model and cultural commentary. |
| **Thematic groups** | 19 theme groups in the built-in corpus, with distribution by language and sample expressions. |
| **Conceptual clusters** | 25 cross-language meaning nodes such as thrift, false promises, hypocrisy, family resemblance, anger and futility. |
| **Mentality matrix** | Frequency of 38 aspects across the three corpora; shared features and language-specific accents with evidence. |
| **Pair comparison** | Similarity score, common concept and theme, shared symbols and objects, grammatical contrast, and an automatic cultural interpretation. |
| **Online lookup** | Wiktionary (ru/en/ar), with a DuckDuckGo fallback when no dictionary article is found — useful for Egyptian Arabic. |
| **Reports** | Self-contained HTML report, print/PDF, CSV and JSON export. |
| **Privacy** | The corpus and analysis work offline. Only online-lookup queries leave the machine. |

## Quick start

```bash
git clone https://github.com/youssefhassanecoten-tech/Idiom-lab.git
cd Idiom-lab
python server.py
```

The browser opens at **http://127.0.0.1:8765/**.

On Windows, double-click **`start.bat`** instead. The server uses only the Python standard library. PDF import additionally requires:

```bash
pip install pypdf
```

> You can open `app/index.html` directly for the corpus, comparison, themes, mentality and reports. DOCX/XLSX/PDF import and online lookup need the local server.

## How the analysis works

1. **Exact corpus match** — the idiom exists in the built-in corpus and receives its verified tags.
2. **Fuzzy match** — a close corpus form is found and flagged for review.
3. **Heuristic analysis** — for unknown expressions, multilingual keyword dictionaries estimate theme, mentality aspects, symbols and grammar.

Every heuristic result is marked as provisional. The card editor lets you correct the meaning, theme, aspects, concept and grammar before saving it to the library.

The corpus contains **117 idioms**: 39 Russian, 42 English and 36 Egyptian Arabic. It includes 25 cross-language conceptual clusters and 11 three-language clusters.

## Comparison model

The 0–100 similarity score combines:

- shared concept and theme;
- shared mentality aspects;
- exact symbol overlap;
- overlap of symbol categories (somatic, zoomorphic, food, household, natural, religious…);
- shared everyday realia;
- grammatical similarity.

Verdicts range from **Full equivalents** and **Close functional equivalents** to **Common meaning, different imagery**, **Comparable but distinct concepts**, and **Contrasting cultural models**. The comparison view shows what is shared, what differs, and why — with separate panels for symbols, grammar and mentality, plus a written interpretation.

## Import formats

| Format | Behaviour |
|---|---|
| `.txt`, `.md` | One idiom per line |
| `.csv`, `.tsv` | Header columns `idiom`, `lang`, `meaning` are detected automatically |
| `.docx` | Paragraphs and table rows; tables become tab-separated columns |
| `.xlsx` | First non-empty sheet; each row is an idiom |
| `.pdf` | Text extraction via optional `pypdf` |
| `.json` | IdiomLab JSON export is converted back into an import list |

## Screenshots

<p align="center">
  <img src="docs/overview.png" alt="IdiomLab overview" width="100%">
</p>

<p align="center">
  <img src="docs/compare.png" alt="Idiom comparison" width="100%">
</p>

The **Compare** screen shows the similarity score, shared and divergent symbols, the grammatical structures of each language, everyday objects used in the images, and a cultural interpretation.

<p align="center">
  <img src="docs/report.png" alt="Report builder" width="100%">
</p>

A ready-made example is available in [HTML](samples/example-report.html) and [PDF](samples/example-report.pdf). Sample lists and documents live in [`samples/`](samples).

## Project structure

```text
server.py              local server: static files, DOCX/XLSX/PDF, online lookup
start.bat              Windows launcher
app/
  index.html
  css/styles.css
  js/data.js           themes, aspects, symbols, grammar, concepts
  js/corpus*.js        RU / EN / AR-EG idiom corpus
  js/analyzer.js       matching and heuristic analysis
  js/compare.js        comparison engine and statistics
  js/report.js         standalone HTML report generator
  js/app.js            interface and interactions
samples/               demo lists, documents and a ready report
docs/                  screenshots used in this README
LICENSE                proprietary license
README.ru.md           Russian documentation
```

## Data and privacy

Imported idioms, saved comparisons and report settings are stored in the browser's `localStorage`. The corpus, heuristics and reports work offline. Online lookup sends only the queried idiom to Wiktionary and, if no article is found, to DuckDuckGo. No analytics or accounts are used.

Reset local data by removing the `idiomlab.v1` key in DevTools → Application → Local Storage.

## Limitations

- Mentality aspects are **interpretive research labels**, not claims about every speaker of a language.
- Egyptian Arabic entries use colloquial orthography and simplified transliteration; regional variants exist.
- Heuristic tagging of unknown idioms is probabilistic and must be checked for academic work.
- The built-in corpus is a demonstration collection. Extension or reuse of the corpus is governed by [LICENSE](LICENSE) and requires written permission for publication or derivative work.

## License

**Proprietary · All Rights Reserved.** See [LICENSE](LICENSE).

The source code, corpus selection and arrangement, annotations, taxonomies, documentation, visual design and the expressed IdiomLab concept/methodology are the intellectual property of **Youssef Hassan**. Viewing the public repository does not grant permission to reuse, redistribute, modify, commercialize, train models on, or build derivative products from the Work or the Idea.

Copyright does not protect abstract ideas as such. The license reserves all rights in the original expression, structure and documented methodology to the fullest extent permitted by law. For protection of an idea beyond this repository, consult a qualified intellectual-property lawyer.

For permission or collaboration, contact [@youssefhassanecoten-tech](https://github.com/youssefhassanecoten-tech).

## Author

**Youssef Hassan** · [GitHub](https://github.com/youssefhassanecoten-tech)
