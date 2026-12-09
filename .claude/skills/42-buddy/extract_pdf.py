#!/usr/bin/env python3
"""Extract clean, ligature-fixed text from a PDF.

Designed to be run by a coding agent as the first step of a "read the
subject" workflow: point it at a PDF (or let it auto-discover one) and
it prints the full text, page by page, ready for further analysis.

Usage:
    python3 extract_pdf.py [pdf_path] [-o out.txt] [--json] [--headings]

    pdf_path   optional path to the PDF; when omitted, the newest *.pdf
               under the current directory (or --dir) is used.
    -o/--out   write the text output to a file instead of stdout.
    --json     emit structured JSON (metadata + per-page text) instead of
               plain text.
    --headings extract only the section headings (structure outline) by
               font size — a fast overview of the subject's chapters.
    --dir      directory to search for PDFs when no path is given.

Exit codes: 0 success, 2 usage, 3 no PDF found, 4 file error, 5 corrupt
or not a PDF, 6 encrypted, 7 extraction produced no text.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import pymupdf

EXIT_OK = 0
EXIT_USAGE = 2
EXIT_NO_PDF = 3
EXIT_FILE_ERROR = 4
EXIT_CORRUPT = 5
EXIT_ENCRYPTED = 6
EXIT_EMPTY = 7

PUA_LIGATURES = {
    "\ue003": "ff",
    "\ue004": "fi",
    "\ue005": "fl",
}


def fix_ligatures(text: str) -> str:
    """Replace ligature glyphs encoded as Private Use Area code points."""
    for code, glyph in PUA_LIGATURES.items():
        text = text.replace(code, glyph)
    return text


def discover_pdfs(directory: Path) -> list[Path]:
    """Return *.pdf files under directory, newest first."""
    pdfs = sorted(directory.rglob("*.pdf"), key=lambda p: p.stat().st_mtime,
                  reverse=True)
    return pdfs


@dataclass(frozen=True)
class LineInfo:
    """A single text line plus the largest font size it uses."""
    page: int
    text: str
    size: float


class PdfError(Exception):
    """Raised when a PDF cannot be processed."""


def open_document(path: Path) -> pymupdf.Document:
    """Open the PDF or raise PdfError with a distinct message."""
    if not path.exists():
        raise PdfError(f"file not found: {path}")
    try:
        doc = pymupdf.open(path)
    except Exception as exc:
        raise PdfError(f"cannot open PDF: {exc}") from exc
    if doc.needs_pass:
        doc.close()
        raise PdfError("PDF is password-protected; decrypt it first")
    if not doc.is_pdf:
        doc.close()
        raise PdfError(f"not a PDF file: {path}")
    if doc.page_count == 0:
        doc.close()
        raise PdfError("PDF contains no pages")
    return doc


def render_pages(doc: pymupdf.Document) -> list[str]:
    """Extract and clean the text of every page."""
    pages: list[str] = []
    for i in range(doc.page_count):
        raw = doc[i].get_text() or ""
        pages.append(fix_ligatures(raw))
    return pages


def collect_lines(doc: pymupdf.Document) -> list[LineInfo]:
    """Flatten every text line with its largest span font size."""
    lines: list[LineInfo] = []
    for i in range(doc.page_count):
        page = doc[i].get_text("dict")
        for block in page.get("blocks", []):
            for line in block.get("lines", []):
                text = "".join(s["text"] for s in line["spans"]).strip()
                if not text:
                    continue
                size = max(s["size"] for s in line["spans"])
                lines.append(LineInfo(i + 1, fix_ligatures(text), size))
    return lines


def body_font_size(lines: list[LineInfo]) -> float:
    """Most common font size, weighted by characters — the body text."""
    weights = Counter(round(line.size, 1) for line in lines
                      for _ in line.text)
    return weights.most_common(1)[0][0]


def is_page_number(text: str) -> bool:
    """True for a standalone short digit run (footer page number)."""
    return text.isdigit() and len(text) <= 4


def is_chapter_marker(text: str) -> bool:
    """True for the standard 42 chapter label, e.g. 'Chapter IV'."""
    return re.fullmatch(r"Chapter\s+[IVXLCM]+", text) is not None


def extract_headings(doc: pymupdf.Document) -> tuple[list[LineInfo], float]:
    """Return (headings, body size): lines notably larger than body text.

    A chapter marker ('Chapter IV') is merged with the title line that
    follows it, since 42 subjects render them on separate lines.
    """
    lines = collect_lines(doc)
    body = body_font_size(lines)
    threshold = body * 1.3

    headings: list[LineInfo] = []
    index = 0
    while index < len(lines):
        line = lines[index]
        if line.size < threshold or is_page_number(line.text):
            index += 1
            continue
        if (is_chapter_marker(line.text) and index + 1 < len(lines)
                and lines[index + 1].size >= threshold):
            title = lines[index + 1].text
            merged = f"{line.text} — {title}"
            headings.append(LineInfo(line.page, merged, line.size))
            index += 2
            continue
        headings.append(line)
        index += 1
    return headings, body


def format_headings(headings: list[LineInfo]) -> str:
    """Render the heading outline as plain text, page by page."""
    return "\n".join(f"--- Page {h.page} ---\n{h.text}" for h in headings)


def build_headings_json(headings: list[LineInfo], source: str,
                        body: float) -> str:
    """Serialize the heading outline to a JSON string."""
    payload = {
        "source": source,
        "mode": "headings",
        "body_font_size": body,
        "headings": [
            {"page": h.page, "text": h.text} for h in headings
        ],
    }
    return json.dumps(payload, ensure_ascii=False, indent=2)


def build_json(metadata: dict, pages: list[str], source: str) -> str:
    """Serialize metadata and per-page text to a JSON string."""
    payload = {
        "source": source,
        "pages": len(pages),
        "title": metadata.get("title", ""),
        "author": metadata.get("author", ""),
        "content": [
            {"page": i + 1, "text": pages[i]} for i in range(len(pages))
        ],
    }
    return json.dumps(payload, ensure_ascii=False, indent=2)


def run(pdf_path: str, output_path: Optional[str], as_json: bool,
        headings_only: bool, search_dir: str) -> int:
    """Execute extraction and return a process exit code."""
    if pdf_path:
        path = Path(pdf_path)
        if not path.exists():
            print(f"error: file not found: {pdf_path}", file=sys.stderr)
            return EXIT_FILE_ERROR
    else:
        candidates = discover_pdfs(Path(search_dir))
        if not candidates:
            print(f"error: no PDF found under {search_dir}",
                  file=sys.stderr)
            return EXIT_NO_PDF
        path = candidates[0]
        print(f"using {path} (newest PDF found)", file=sys.stderr)

    doc, err = None, None
    try:
        doc = open_document(path)
    except PdfError as exc:
        err = str(exc)
    if err:
        print(f"error: {err}", file=sys.stderr)
        if "cannot open" in err or "file not found" in err:
            return EXIT_CORRUPT
        if "password-protected" in err:
            return EXIT_ENCRYPTED
        return EXIT_FILE_ERROR
    assert doc is not None

    page_count = doc.page_count
    metadata = dict(doc.metadata)
    source = str(path)

    if headings_only:
        return emit_headings(doc, as_json, output_path, source, page_count)

    pages = render_pages(doc)
    total_text = "\n\n".join(f"--- Page {i + 1} ---\n{pages[i]}"
                             for i in range(len(pages)) if pages[i].strip())
    doc.close()

    if not total_text.strip():
        print("error: no extractable text (image-only PDF?); OCR would be "
              "required", file=sys.stderr)
        return EXIT_EMPTY

    content = build_json(metadata, pages, source) if as_json else total_text
    if output_path:
        Path(output_path).write_text(content, encoding="utf-8")
        print(f"saved {output_path} ({page_count} pages, "
              f"{len(total_text)} chars)", file=sys.stderr)
    else:
        sys.stdout.write(content)
    return EXIT_OK


def emit_headings(doc: pymupdf.Document, as_json: bool,
                  output_path: Optional[str], source: str,
                  page_count: int) -> int:
    """Write the heading outline to stdout or a file and return exit code."""
    headings, body = extract_headings(doc)
    doc.close()

    if not headings:
        print("warning: no headings detected; run without --headings for "
              "the full text", file=sys.stderr)
        return EXIT_OK

    content = (build_headings_json(headings, source, body) if as_json
               else format_headings(headings))
    if output_path:
        Path(output_path).write_text(content, encoding="utf-8")
        print(f"saved {output_path} ({len(headings)} headings from "
              f"{page_count} pages)", file=sys.stderr)
    else:
        sys.stdout.write(content)
    return EXIT_OK


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract clean text from a PDF (auto-discovers one).")
    parser.add_argument("pdf", nargs="?", default=None,
                        help="path to the PDF (optional)")
    parser.add_argument("-o", "--out", default=None,
                        help="write output to a file instead of stdout")
    parser.add_argument("--json", action="store_true",
                        help="emit JSON with metadata and per-page text")
    parser.add_argument("--headings", action="store_true",
                        help="extract only the section headings outline")
    parser.add_argument("--dir", default=".",
                        help="directory to search for PDFs (default: .)")
    args = parser.parse_args()

    return run(args.pdf, args.out, args.json, args.headings, args.dir)


if __name__ == "__main__":
    sys.exit(main())
