#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ИдиомЛаб — локальный сервер.

Запуск:
    python server.py
    python server.py --port 8765 --no-browser

Сервер отдаёт статическое приложение из app/, разбирает DOCX/XLSX/PDF
(для PDF нужен пакет pypdf) и выполняет онлайн-проверку идиом
в Викисловаре, а при отсутствии статьи — в веб-поиске.
Вся лингвистическая логика работает в браузере.
"""

from __future__ import annotations

import argparse
import io
import json
import mimetypes
import os
import re
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
import zipfile
import xml.etree.ElementTree as ET
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(__file__).resolve().parent
APP_DIR = BASE / "app"
MAX_UPLOAD = 15 * 1024 * 1024

MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
}

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
S_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PR_NS = "http://schemas.openxmlformats.org/package/2006/relationships"


def qn(ns: str, tag: str) -> str:
    return "{%s}%s" % (ns, tag)


def decode_bytes(data: bytes) -> str:
    for enc in ("utf-8-sig", "utf-16", "cp1251", "koi8-r", "latin-1"):
        try:
            text = data.decode(enc)
            if text and "\ufffd" not in text:
                return text.replace("\x00", "")
        except (UnicodeDecodeError, LookupError):
            continue
    return data.decode("utf-8", errors="replace")


def docx_paragraph_text(p) -> str:
    buf: list[str] = []
    for node in p.iter():
        if node.tag == qn(W_NS, "t"):
            buf.append(node.text or "")
        elif node.tag == qn(W_NS, "tab"):
            buf.append(" ")
        elif node.tag in (qn(W_NS, "br"), qn(W_NS, "cr")):
            buf.append(" ")
    return re.sub(r"\s+", " ", "".join(buf)).strip()


def extract_docx(data: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        try:
            xml = z.read("word/document.xml")
        except KeyError as exc:
            raise ValueError("В DOCX не найден word/document.xml.") from exc
    root = ET.fromstring(xml)
    body = root.find(qn(W_NS, "body"))
    lines: list[str] = []
    if body is not None:
        for child in list(body):
            if child.tag == qn(W_NS, "p"):
                text = docx_paragraph_text(child)
                if text:
                    lines.append(text)
            elif child.tag == qn(W_NS, "tbl"):
                # Строка таблицы превращается в строку с колонками через табуляцию:
                # это позволяет импортировать таблицы «идиома | язык | значение».
                for tr in child.findall(qn(W_NS, "tr")):
                    cells: list[str] = []
                    for tc in tr.findall(qn(W_NS, "tc")):
                        parts = [docx_paragraph_text(p) for p in tc.iter(qn(W_NS, "p"))]
                        cells.append(" ".join(x for x in parts if x))
                    if any(cells):
                        lines.append("\t".join(cells).rstrip())
    else:
        for p in root.iter(qn(W_NS, "p")):
            text = docx_paragraph_text(p)
            if text:
                lines.append(text)
    return "\n".join(lines)


def col_index(ref: str) -> int:
    m = re.match(r"([A-Z]+)", ref or "")
    if not m:
        return 0
    n = 0
    for ch in m.group(1):
        n = n * 26 + (ord(ch) - 64)
    return max(0, n - 1)


def extract_xlsx(data: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        names = set(z.namelist())
        shared: list[str] = []
        if "xl/sharedStrings.xml" in names:
            sroot = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in sroot.iter(qn(S_NS, "si")):
                shared.append("".join(t.text or "" for t in si.iter(qn(S_NS, "t"))))

        # Порядок листов из workbook.xml; читаем первый непустой лист.
        sheets: list[tuple[str, str]] = []
        if "xl/workbook.xml" in names:
            wb = ET.fromstring(z.read("xl/workbook.xml"))
            rels: dict[str, str] = {}
            if "xl/_rels/workbook.xml.rels" in names:
                rr = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
                for rel in rr:
                    rid = rel.get("Id")
                    target = rel.get("Target") or ""
                    if rid:
                        target = target.lstrip("/")
                        if not target.startswith("xl/"):
                            target = "xl/" + target
                        rels[rid] = target
            for sh in wb.iter(qn(S_NS, "sheet")):
                title = sh.get("name") or "Лист"
                rid = sh.get(qn(R_NS, "id"))
                target = rels.get(rid or "")
                if target:
                    sheets.append((title, target))
        if not sheets:
            sheets = [("Лист1", name) for name in sorted(names) if re.match(r"xl/worksheets/sheet\d+\.xml$", name)]

        for title, target in sheets:
            if target not in names:
                continue
            root = ET.fromstring(z.read(target))
            lines: list[str] = []
            for row in root.iter(qn(S_NS, "row")):
                values: dict[int, str] = {}
                for c in row.iter(qn(S_NS, "c")):
                    ref = c.get("r") or ""
                    idx = col_index(ref)
                    typ = c.get("t")
                    v = c.find(qn(S_NS, "v"))
                    if typ == "s":
                        raw = v.text if v is not None else ""
                        try:
                            val = shared[int(raw)]
                        except (ValueError, IndexError):
                            val = ""
                    elif typ == "inlineStr":
                        is_node = c.find(qn(S_NS, "is"))
                        val = "".join(t.text or "" for t in is_node.iter(qn(S_NS, "t"))) if is_node is not None else ""
                    elif typ == "b":
                        val = "TRUE" if (v is not None and v.text == "1") else "FALSE"
                    else:
                        val = v.text if v is not None else ""
                    values[idx] = (val or "").replace("\n", " ").strip()
                if not values:
                    continue
                max_idx = max(values)
                line = "\t".join(values.get(i, "") for i in range(max_idx + 1)).rstrip()
                if line.strip():
                    lines.append(line)
            if lines:
                return "\n".join(lines)
    return ""


def extract_pdf(data: bytes) -> str:
    try:
        from pypdf import PdfReader  # type: ignore
    except ImportError as exc:
        raise ValueError("Для PDF установите pypdf: pip install pypdf") from exc
    reader = PdfReader(io.BytesIO(data))
    pages: list[str] = []
    for page in reader.pages:
        try:
            text = page.extract_text() or ""
        except Exception:
            text = ""
        if text.strip():
            pages.append(text.strip())
    return "\n".join(pages)


def extract_text_file(data: bytes) -> str:
    return decode_bytes(data)


def parse_upload(filename: str, data: bytes) -> tuple[str, str]:
    ext = Path(filename).suffix.lower()
    if ext == ".docx":
        return extract_docx(data), "docx"
    if ext in (".xlsx", ".xlsm"):
        return extract_xlsx(data), "xlsx"
    if ext == ".pdf":
        return extract_pdf(data), "pdf"
    if ext in (".txt", ".csv", ".tsv", ".md", ".json"):
        return extract_text_file(data), ext.lstrip(".") or "txt"
    if ext == ".doc":
        raise ValueError("Старый формат .doc не поддерживается. Сохраните документ как .docx.")
    raise ValueError("Неподдерживаемый формат файла: " + (ext or "без расширения"))


LOOKUP_CACHE: dict[str, dict] = {}
LOOKUP_LOCK = threading.Lock()


def http_json(url: str, timeout: float = 9.0) -> dict:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "IdiomLab/1.0 (local research tool; contact: local)",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        body = resp.read()
    return json.loads(body.decode("utf-8", errors="replace"))


TEMPLATE_DROP = {
    "lb", "label", "lbl", "qualifier", "q", "qual", "n-g", "non-gloss definition",
    "gloss", "sense", "defdate", "t", "t+", "t-", "tt", "tt+", "tt-",
    "syn", "synonyms", "ant", "antonyms", "hyper", "hypo", "der", "derived",
    "bor", "borrowed", "inh", "inherited", "cog", "cognate", "doublet",
    "audio", "rhymes", "ipa", "hyphenation", "transcription-ru", "transcription",
    "по-слогам", "разг", "разг.", "книжн", "книжн.", "прост", "прост.",
    "устар", "устар.", "перен", "перен.", "собир", "собир.", "безл", "безл.",
    "фразеол", "фразеол.", "помета", "значение", "пример", "примеры",
    "example", "ux", "quote", "quote-book", "quote-journal", "quote-web",
    "coi", "infl", "inflection", "form", "plural of", "past of",
}


def _template_replacement(match: re.Match) -> str:
    body = match.group(1)
    parts = [p.strip() for p in body.split("|")]
    name = parts[0].strip().lower() if parts else ""
    if name in TEMPLATE_DROP:
        return ""
    # Для шаблонов-обёрток (cap, l, m и подобных) сохраняем последний
    # текстовый параметр, но не язык и не именованные служебные параметры.
    for part in reversed(parts[1:]):
        if not part or "=" in part:
            continue
        if re.fullmatch(r"[a-z]{2,3}(-[a-z0-9]+)?", part):
            continue
        return part
    return ""


def clean_wikitext(value: str) -> str:
    """Убирает вики-разметку, служебные шаблоны и ссылки из определения."""
    s = value
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S | re.I)
    s = re.sub(r"<ref[^>]*/>", "", s, flags=re.I)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"<[^>]+>", "", s)
    for _ in range(10):
        new = re.sub(r"\{\{([^{}]*)\}\}", _template_replacement, s)
        if new == s:
            break
        s = new
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", s)
    s = s.replace("'''", "").replace("''", "")
    s = re.sub(r"\[https?://[^\s\]]+\s*([^\]]*)\]", r"\1", s)
    s = s.replace("&nbsp;", " ").replace("&mdash;", "—").replace("&ndash;", "–")
    s = re.sub(r"&[a-z]+;", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" .;:—-")
    return s


def extract_definitions(wikitext: str) -> list[str]:
    """Берёт первые нумерованные определения из статьи Викисловаря."""
    lines = wikitext.splitlines()
    defs: list[str] = []
    started = False
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("#") and not stripped.startswith("#:") and not stripped.startswith("#*"):
            text = clean_wikitext(stripped.lstrip("#").strip())
            if text and len(text) > 1:
                defs.append(text)
                started = True
            if len(defs) >= 3:
                break
        elif started and re.match(r"^==+[^=].*==+\s*$", stripped):
            break
    return defs


def wiktionary_search(host: str, query: str, label: str, limit: int = 4) -> list[dict]:
    base = "https://%s/w/api.php" % host
    params = {
        "action": "query",
        "list": "search",
        "srsearch": query,
        "srlimit": str(limit),
        "format": "json",
        "utf8": "1",
    }
    url = base + "?" + urllib.parse.urlencode(params)
    data = http_json(url)
    hits = ((data.get("query") or {}).get("search") or [])
    # Если запрос — точная фраза, сначала пробуем страницу с этим заголовком.
    titles: list[str] = []
    normalized = query.strip()
    for hit in hits:
        title = hit.get("title") or ""
        if title and title.lower() == normalized.lower():
            titles.insert(0, title)
        elif title:
            titles.append(title)
    titles = titles[:2]

    results: list[dict] = []
    for title in titles:
        page_params = {
            "action": "parse",
            "page": title,
            "prop": "wikitext",
            "redirects": "1",
            "format": "json",
            "utf8": "1",
        }
        page_url = base + "?" + urllib.parse.urlencode(page_params)
        try:
            page_data = http_json(page_url)
        except Exception:
            continue
        wikitext = ((page_data.get("parse") or {}).get("wikitext") or {}).get("*") or ""
        defs = extract_definitions(wikitext)
        extract = "\n".join(defs[:3]).strip()
        if len(extract) > 1400:
            extract = extract[:1400].rsplit(" ", 1)[0] + "…"
        results.append(
            {
                "title": title,
                "extract": extract or "Статья найдена, но определение в Викисловаре не извлечено.",
                "url": "https://%s/wiki/%s" % (host, urllib.parse.quote(title.replace(" ", "_"))),
                "source": label,
            }
        )
    return results


def strip_html(value: str) -> str:
    import html as html_module

    text = re.sub(r"<[^>]+>", " ", value or "")
    text = html_module.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def web_search(query: str, lang: str, limit: int = 3) -> list[dict]:
    """Осторожный fallback через HTML-версию DuckDuckGo."""
    suffix = {"ru": " значение", "en": " meaning", "ar": " معنى"}.get(lang, " meaning")
    url = "https://html.duckduckgo.com/html/?" + urllib.parse.urlencode({"q": query + suffix})
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                          "(KHTML, like Gecko) Chrome/120.0 Safari/537.36",
            "Accept-Language": "ru,en;q=0.8,ar;q=0.7",
        },
    )
    with urllib.request.urlopen(req, timeout=12) as resp:
        page = resp.read().decode("utf-8", errors="replace")
    anchors = list(re.finditer(
        r'<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>', page, flags=re.S | re.I
    ))
    snippets = list(re.finditer(
        r'<a[^>]*class="result__snippet"[^>]*>(.*?)</a>', page, flags=re.S | re.I
    ))
    results: list[dict] = []
    for i, match in enumerate(anchors[:limit]):
        href = match.group(1)
        if href.startswith("//"):
            href = "https:" + href
        if "duckduckgo.com/l/" in href:
            parsed = urllib.parse.urlparse(href)
            target = urllib.parse.parse_qs(parsed.query).get("uddg")
            if target:
                href = target[0]
        title = strip_html(match.group(2))
        snippet = strip_html(snippets[i].group(1)) if i < len(snippets) else ""
        if not title or not href.startswith("http"):
            continue
        results.append(
            {
                "title": title[:160],
                "extract": (snippet or "Найден источник по запросу; откройте ссылку для чтения.")[:800],
                "url": href,
                "source": "Веб-поиск · DuckDuckGo",
            }
        )
    return results


def lookup_idiom(lang: str, query: str) -> dict:
    key = (lang or "ru") + "|" + query.strip().lower()
    with LOOKUP_LOCK:
        cached = LOOKUP_CACHE.get(key)
    if cached:
        return cached

    results: list[dict] = []
    errors: list[str] = []
    plans: list[tuple[str, str, str]] = []
    if lang == "ar":
        plans = [
            ("ar.wiktionary.org", "Викисловарь · арабский", "ar"),
            ("en.wiktionary.org", "Wiktionary · English", "en"),
        ]
    elif lang == "en":
        plans = [("en.wiktionary.org", "Wiktionary · English", "en")]
    else:
        plans = [("ru.wiktionary.org", "Викисловарь · русский", "ru")]

    for host, label, _ in plans:
        try:
            part = wiktionary_search(host, query, label)
            results.extend(part)
        except urllib.error.URLError as exc:
            errors.append(str(exc.reason if hasattr(exc, "reason") else exc))
        except Exception as exc:  # noqa: BLE001
            errors.append(str(exc))
        if len(results) >= 2:
            break

    dedup: list[dict] = []
    seen: set[str] = set()
    for r in results:
        k = (r.get("title") or "") + "|" + (r.get("source") or "")
        if k not in seen:
            seen.add(k)
            dedup.append(r)

    if not dedup:
        try:
            dedup = web_search(query, lang)
        except Exception as exc:  # noqa: BLE001
            errors.append("веб-поиск: " + str(exc))

    if not dedup and errors:
        return {
            "query": query,
            "lang": lang,
            "error": "Не удалось выполнить поиск: " + "; ".join(errors[:2]),
            "results": [],
        }

    payload = {
        "query": query,
        "lang": lang,
        "results": dedup[:5],
        "retrievedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    with LOOKUP_LOCK:
        if len(LOOKUP_CACHE) > 200:
            LOOKUP_CACHE.clear()
        LOOKUP_CACHE[key] = payload
    return payload


class Handler(BaseHTTPRequestHandler):
    server_version = "IdiomLab/1.0"
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args) -> None:
        try:
            sys.stdout.write("[%s] %s\n" % (time.strftime("%H:%M:%S"), fmt % args))
            sys.stdout.flush()
        except Exception:
            pass

    def _send(self, status: int, body: bytes, content_type: str, extra: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if extra:
            for k, v in extra.items():
                self.send_header(k, v)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._send(status, body, "application/json; charset=utf-8")

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path == "/api/health":
            self._json(HTTPStatus.OK, {"ok": True, "app": "ИдиомЛаб", "time": time.time()})
            return
        if path == "/api/lookup":
            qs = urllib.parse.parse_qs(parsed.query)
            q = (qs.get("q") or [""])[0].strip()
            lang = (qs.get("lang") or ["ru"])[0].strip()
            if lang not in ("ru", "en", "ar"):
                lang = "ru"
            if not q:
                self._json(HTTPStatus.BAD_REQUEST, {"error": "Пустой запрос."})
                return
            if len(q) > 300:
                q = q[:300]
            self._json(HTTPStatus.OK, lookup_idiom(lang, q))
            return
        if path == "/favicon.ico":
            self._send(HTTPStatus.NO_CONTENT, b"", "image/x-icon")
            return
        if path.startswith("/api/"):
            self._json(HTTPStatus.NOT_FOUND, {"error": "Неизвестный API-маршрут."})
            return
        self._serve_static(path)

    def _serve_static(self, path: str) -> None:
        rel = path.lstrip("/") or "index.html"
        if rel.endswith("/"):
            rel += "index.html"
        candidate = (APP_DIR / rel).resolve()
        try:
            candidate.relative_to(APP_DIR.resolve())
        except ValueError:
            self._json(HTTPStatus.FORBIDDEN, {"error": "Forbidden"})
            return
        if not candidate.is_file():
            if "." not in Path(rel).name:
                candidate = APP_DIR / "index.html"
            else:
                self._send(HTTPStatus.NOT_FOUND, b"Not found", "text/plain; charset=utf-8")
                return
        data = candidate.read_bytes()
        ctype = MIME.get(candidate.suffix.lower()) or mimetypes.guess_type(str(candidate))[0] or "application/octet-stream"
        self._send(HTTPStatus.OK, data, ctype)

    def do_POST(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/parse":
            self._json(HTTPStatus.NOT_FOUND, {"error": "Неизвестный маршрут."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Пустой файл."})
            return
        if length > MAX_UPLOAD:
            self._json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, {"error": "Файл больше 15 МБ."})
            return
        data = self.rfile.read(length)
        raw_name = self.headers.get("X-Filename") or "document.txt"
        filename = urllib.parse.unquote(raw_name)
        filename = os.path.basename(filename)
        try:
            text, fmt = parse_upload(filename, data)
        except ValueError as exc:
            self._json(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": str(exc)})
            return
        except (zipfile.BadZipFile, ET.ParseError) as exc:
            self._json(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": "Повреждённый файл: " + str(exc)})
            return
        except Exception as exc:  # noqa: BLE001
            self._json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "Не удалось разобрать файл: " + str(exc)})
            return
        self._json(
            HTTPStatus.OK,
            {
                "filename": filename,
                "format": fmt,
                "text": text,
                "chars": len(text),
                "lines": len([x for x in text.splitlines() if x.strip()]),
            },
        )


def port_available(port: int) -> bool:
    import socket

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(("127.0.0.1", port))
            return True
        except OSError:
            return False


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    parser = argparse.ArgumentParser(description="ИдиомЛаб — локальный сервер")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    port = args.port
    for _ in range(10):
        if port_available(port):
            break
        port += 1
    else:
        print("Не удалось найти свободный порт.", file=sys.stderr)
        return 1

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.daemon_threads = True
    url = "http://127.0.0.1:%d/" % port
    print("=" * 62)
    print("  ИдиомЛаб — локальный сервер запущен")
    print("  " + url)
    print("  Остановить: Ctrl+C")
    print("=" * 62)
    if not args.no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nОстановка сервера…")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
