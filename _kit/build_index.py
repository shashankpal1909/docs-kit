#!/usr/bin/env python3
"""Build _kit/manifest.js (window.DOCS = [...]) for the docs kit.

Usage:  uv run ~/docs/_kit/build_index.py

Walks ~/docs for *.html (skips _kit/ except _kit/showcase/, and the root index.html), reads
<meta name="doc:project|group|title|summary|tags|order"> plus headings and body text, and writes
manifest.js next to this script. Stdlib only.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

KIT = Path(__file__).resolve().parent
ROOT = KIT.parent
BODY_LIMIT = 4000
ACCENT_IDS = ("yellow", "orange", "red", "blue", "green", "teal", "violet", "graphite")
SKIP_TAGS = {"script", "style", "svg", "noscript", "template", "head"}
BLOCK_TAGS = {
    "p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "td", "th", "br",
    "section", "article", "pre", "figure", "figcaption", "dt", "dd", "dl", "table", "aside",
    "header", "footer", "main", "blockquote", "button", "summary", "details",
}
VOID = {"meta", "link", "br", "hr", "img", "input", "area", "base", "col", "embed", "source", "track", "wbr"}


def slug(text: str, used: set[str]) -> str:
    """Same algorithm as kit.js so generated heading ids match."""
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "section"
    s, i = base, 2
    while s in used:
        s = f"{base}-{i}"
        i += 1
    used.add(s)
    return s


class DocParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta: dict[str, str] = {}
        self.title = ""
        self.in_title = False
        self.in_body = False
        self.skip = 0
        self.all_ids: set[str] = set()
        self.headings: list[dict] = []
        self._cur: dict | None = None
        self.parts: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.all_ids.add(a["id"])
        if tag == "meta":
            name = a.get("name") or ""
            if name.startswith("doc:"):
                self.meta[name[4:]] = (a.get("content") or "").strip()
            return
        if tag == "title":
            self.in_title = True
        elif tag == "body":
            self.in_body = True
        if tag in VOID:
            if tag in BLOCK_TAGS and self.in_body and not self.skip:
                self.parts.append(" ")
            return
        if tag in SKIP_TAGS:
            self.skip += 1
            return
        if not self.in_body or self.skip:
            return
        if tag in BLOCK_TAGS:
            self.parts.append(" ")
        if tag in ("h2", "h3"):
            self._cur = {"level": int(tag[1]), "id": a.get("id") or "", "text": []}

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag in SKIP_TAGS:
            self.skip = max(0, self.skip - 1)
            return
        if not self.in_body or self.skip:
            return
        if tag in BLOCK_TAGS:
            self.parts.append(" ")
        if tag in ("h2", "h3") and self._cur is not None:
            text = re.sub(r"\s+", " ", "".join(self._cur["text"])).strip()
            if text:
                self.headings.append({"level": self._cur["level"], "id": self._cur["id"], "text": text})
            self._cur = None

    def handle_data(self, data):
        if self.in_title:
            self.title += data
            return
        if not self.in_body or self.skip:
            return
        self.parts.append(data)
        if self._cur is not None:
            self._cur["text"].append(data)

    def body_text(self) -> str:
        text = re.sub(r"\s+", " ", "".join(self.parts)).strip()
        if len(text) > BODY_LIMIT:
            text = text[:BODY_LIMIT].rsplit(" ", 1)[0]
        return text


def parse_doc(path: Path) -> dict:
    rel = path.relative_to(ROOT).as_posix()
    parts = rel.split("/")
    p = DocParser()
    p.feed(path.read_text(encoding="utf-8", errors="replace"))
    p.close()

    used = set(p.all_ids)
    headings = []
    for h in p.headings:
        hid = h["id"] or slug(h["text"], used)
        headings.append({"level": h["level"], "id": hid, "text": h["text"]})

    m = p.meta
    warnings = []
    for key in ("project", "group", "title", "summary"):
        if not m.get(key):
            warnings.append(f"missing doc:{key}")
    try:
        order = float(m["order"]) if m.get("order") else 999
    except ValueError:
        order = 999
        warnings.append("bad doc:order")
    if m.get("accent") and m["accent"] not in ACCENT_IDS:
        warnings.append(f"unknown doc:accent {m['accent']!r} (ignored)")
    if order == int(order):
        order = int(order)

    entry = {
        "path": rel,
        "project": m.get("project") or (parts[0] if len(parts) >= 3 else "misc"),
        "group": m.get("group") or (parts[1] if len(parts) >= 3 else "general"),
        "title": m.get("title") or re.sub(r"\s+", " ", p.title).strip() or path.stem,
        "summary": m.get("summary", ""),
        "tags": [t.strip() for t in m.get("tags", "").split(",") if t.strip()],
        "order": order,
        **({"accent": m["accent"]} if m.get("accent") in ACCENT_IDS else {}),
        "updated": dt.date.fromtimestamp(path.stat().st_mtime).isoformat(),
        "headings": headings,
        "body": p.body_text(),
    }
    return entry, warnings


def project_root(rel_parts: tuple) -> Path:
    """Folder that holds a doc's project.json: the first path segment, or _kit/showcase for the kit's own tour."""
    if rel_parts[0] == "_kit":
        return KIT / "showcase"
    return ROOT / rel_parts[0]


def read_project(folder: Path, name: str) -> dict:
    f = folder / "project.json"
    if not f.is_file():
        return {}
    try:
        raw = json.loads(f.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"warn  {f.relative_to(ROOT)}: unreadable ({exc})")
        return {}
    out = {}
    if raw.get("accent") in ACCENT_IDS:
        out["accent"] = raw["accent"]
    elif raw.get("accent") is not None:
        print(f"warn  {f.relative_to(ROOT)}: unknown accent {raw.get('accent')!r} (ignored)")
    if isinstance(raw.get("title"), str) and raw["title"].strip():
        out["title"] = raw["title"].strip()
    return out


def find_docs() -> list[Path]:
    out = []
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT).parts
        if any(part.startswith(".") for part in rel):
            continue
        if rel == ("index.html",):
            continue
        if rel[0] == "_kit" and not (len(rel) > 2 and rel[1] == "showcase"):
            continue
        out.append(path)
    return out


def main() -> int:
    docs, problems = [], 0
    for path in find_docs():
        try:
            entry, warnings = parse_doc(path)
        except Exception as exc:  # keep going; report at the end
            print(f"ERROR {path.relative_to(ROOT)}: {exc}", file=sys.stderr)
            problems += 1
            continue
        for w in warnings:
            print(f"warn  {entry['path']}: {w}")
        docs.append(entry)

    docs.sort(key=lambda d: (d["project"].lower(), d["group"].lower(), d["order"], d["title"].lower()))
    projects_cfg = {}
    for d in docs:
        if d["project"] not in projects_cfg:
            cfg = read_project(project_root(tuple(d["path"].split("/"))), d["project"])
            if cfg:
                projects_cfg[d["project"]] = cfg
    body = ",\n".join(json.dumps(d, ensure_ascii=True, separators=(",", ":")) for d in docs)
    out = (
        "/* GENERATED by _kit/build_index.py. Do not edit; run: uv run ~/docs/_kit/build_index.py */\n"
        f"window.DOCS=[\n{body}\n];\n"
        f"window.DOCS_PROJECTS={json.dumps(projects_cfg, ensure_ascii=True, separators=(',', ':'), sort_keys=True)};\n"
    )
    (KIT / "manifest.js").write_text(out, encoding="utf-8")

    projects = {d["project"] for d in docs}
    groups = {(d["project"], d["group"]) for d in docs}
    print(f"manifest.js: {len(docs)} docs, {len(projects)} projects, {len(groups)} groups, {len(out) // 1024} KiB")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
