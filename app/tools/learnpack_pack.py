"""Build the bundled LearnPack v1 pack for CO2013 from Zstudy's compiled course.

web/course.json and web/sources.json are the single source of truth.  This
script only reorganises them into LearnPack's bundle format and renders the
figures Zstudy draws from library/*.pdf; nothing is invented and no knowledge
text is rewritten:

  * lesson.points           -> "## Tổng hợp kiến thức"
  * lesson.case / solution  -> "## Ví dụ có lời giải" (SQL/algebra/schema fenced)
  * lesson.trap             -> "## Chỗ dễ nhầm" callout
  * lesson.figure           -> "## Hình minh họa" (WebP from library/*.pdf, or SVG)
  * short questions (qs)    -> "## Hỏi nhanh" (question + accepted answer + why)
  * write questions         -> "## Tự luận" (question + suggested solution + rubric)
  * refs                    -> "## Nguồn tham khảo" + lesson.resources
  * choice questions        -> practice quiz items (options/answer/explanation verbatim)

Outputs (and nothing else):
  web/learnpack/packs/co2013.json        full bundle served by the LearnPack app
  web/learnpack/packs/index.json         course-card summary read by the app home
  web/learnpack/media/figures/fig-*.*    PDF crops/full pages (.webp) + custom diagrams (.svg)
  web/co2013.learnpack.json              the same bundle as one shareable file
  web/co2013-learnpack.zip               a co2013/ pack folder (course.json + media + README)

Usage (from the app directory):
  py -3.12 tools/learnpack_pack.py
  py -3.12 tools/learnpack_pack.py --refresh-media
  py -3.12 tools/learnpack_pack.py --no-media            # skip PDF rendering, reuse existing files
  py -3.12 tools/learnpack_pack.py --no-question-figures  # quiz questions stay plain text
  py -3.12 tools/learnpack_pack.py --prune-media          # delete unused fig-* files

PDF figures need PyMuPDF + Pillow (available under .work/lib for Python 3.12);
the script adds that folder to sys.path when the imports fail, so PYTHONPATH is
optional.  If the libraries are missing the PDF figures are skipped, reported
and the pack is still written (custom SVG diagrams need only the standard
library).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
COURSE_JSON = WEB / "course.json"
SOURCES_JSON = WEB / "sources.json"
LIBRARY_JS = WEB / "library.js"
PACKS_DIR = WEB / "learnpack" / "packs"
PACK_PATH = PACKS_DIR / "co2013.json"
INDEX_PATH = PACKS_DIR / "index.json"
MEDIA_DIR = WEB / "learnpack" / "media" / "figures"
MEDIA_URL = "/learnpack/media/figures"
ZIP_PATH = WEB / "co2013-learnpack.zip"
EXPORT_PATH = WEB / "co2013.learnpack.json"

PACK_ID = "co2013"
PACK_TITLE = "CO2013 · Hệ cơ sở dữ liệu"
ACCENT = "#6746e8"
VERSION = "1.2.0"
# Zstudy's server.py defaults to port 2013; the LearnPack schema requires http(s)
# resource URLs, so resources carry this absolute prefix.  Links inside the
# lesson body are site-root-relative (/pdf/doc#page=n) and are intercepted by
# Zstudy's LearnPack overlay (or open the PDF directly when standalone).
PDF_BASE = "http://127.0.0.1:2013"
FEATURES = {
    "browser": False,
    "notes": True,
    "timer": True,
    "focusMode": True,
    "review": True,
    "studyStats": True,
}
ROMAN = ("I", "II", "III", "IV", "V", "VI", "VII", "VIII")
CUSTOM_FIGURES = {"bt": "Cây B+", "grant": "Sơ đồ cấp quyền", "graph": "Đồ thị HOC"}
FIGURE_WIDTH = 1200  # rendered width in px for full pages and lab crops
WEBP_QUALITY = 86

# ---------------------------------------------------------------------------
# Markdown helpers
# ---------------------------------------------------------------------------

# SQL / T-SQL / Cypher statement starts that can begin a solution code block.
_SQL_CODE_WORDS = {
    "SELECT", "CREATE", "INSERT", "UPDATE", "DELETE", "ALTER", "DROP", "FROM", "WHERE",
    "JOIN", "LEFT", "RIGHT", "INNER", "OUTER", "GROUP", "ORDER", "HAVING", "UNION",
    "VALUES", "EXEC", "EXECUTE", "DECLARE", "SET", "RETURN", "BEGIN", "END", "IF",
    "THROW", "GO", "MATCH", "WITH", "AND", "OR", "ON", "USE", "PRINT", "COMMIT",
    "ROLLBACK", "FETCH", "OPEN", "CLOSE", "DEALLOCATE", "WAITFOR", "ELSE", "MERGE",
    "TRUNCATE", "GRANT", "REVOKE", "DENY", "AS", "AFTER", "RETURNS", "INSTEAD", "OF",
    "WHILE", "TRY", "CATCH", "INTO", "BY", "TOP", "OUTPUT",
}
# Statement starts that make a block SQL for highlighting (MATCH/RETURN are
# Cypher, so they are deliberately absent and those blocks use plaintext).
_SQL_LANG_WORDS = _SQL_CODE_WORDS - {"MATCH", "RETURN", "WITH"}
_SCHEMA_RE = re.compile(r"^[A-Z][A-Z0-9_]*\(")
_FENCE_RE = re.compile(r"^```")


def _md_alt(text: str) -> str:
    """Escape the few characters that would end a Markdown image alt text."""
    return text.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")


def _fence(code: str, lang: str) -> str:
    fence = "```"
    while fence in code:
        fence += "`"
    return f"{fence}{lang}\n{code}\n{fence}"


def _schema_like(s: str) -> bool:
    """Is this line a relational-schema definition such as ``COURSE(Number, Name, Credits)``?

    A line that merely starts with an entity name but is really prose (for
    example "SV(MaSV, HoTen) và CLB(MaCLB, Ten) có khóa ...") is rejected: with
    no PK/FK/arrow marker it may carry at most two lowercase words outside the
    parentheses.
    """
    if not _SCHEMA_RE.match(s) or not ("," in s or "→" in s or "PK(" in s or "FK" in s):
        return False
    if "PK(" in s or "FK" in s or "→" in s:
        return True
    bare = re.sub(r"\([^()]*\)", "", s)
    return len(re.findall(r"[a-zà-ỹ]+", bare)) <= 2


def _is_code_line(line: str, previous_was_code: bool) -> bool:
    """Does a solution line belong to a fenced code block?

    Deliberately conservative: SQL/T-SQL statement starts, Cypher MATCH/RETURN,
    relational-schema lines such as ``COURSE(Number, Name, Credits)``, algebra
    lines with ``←``, and continuation lines (indented or starting with a
    keyword/parenthesis) after code.  Everything else stays prose.
    """
    s = line.strip()
    if not s:
        return False
    first = re.match(r"[A-Za-z_][A-Za-z0-9_]*", s)
    word = first.group(0) if first else ""
    if word in _SQL_CODE_WORDS:
        return True
    if s.startswith(("--", ")", "(", ",", ";")):
        return True
    if _schema_like(s):
        return True
    if "←" in s:
        return True
    if previous_was_code and (line[:1].isspace() or word in _SQL_CODE_WORDS):
        return True
    return False


def _code_lang(lines: list[str]) -> str:
    """'sql' for SQL/T-SQL blocks, 'plaintext' for schemas, algebra and Cypher."""
    for s in (ln.strip() for ln in lines):
        first = re.match(r"[A-Za-z_][A-Za-z0-9_]*", s)
        if first and first.group(0) in _SQL_LANG_WORDS:
            return "sql"
    return "plaintext"


def _append_block(blocks: list[tuple[str, list[str]]], kind: str, line: str) -> None:
    line = line.rstrip()
    if blocks and blocks[-1][0] == kind:
        blocks[-1][1].append(line)
    else:
        blocks.append((kind, [line]))


def format_solution(text: str) -> str:
    """Format a solution verbatim, fencing code/schema/algebra lines.

    Prose lines become separate paragraphs (the authored notes put one idea per
    line) and code lines keep their indentation inside a fence.  A schema line
    that continues with an explanation ("DONG(...) → SP. Nên kiểm tra ...")
    has its schema sentence fenced and leaves the explanation as prose.  The
    text itself is never rewritten; tests assert every source line survives
    word for word.
    """
    blocks: list[tuple[str, list[str]]] = []
    previous_was_code = False
    for raw in text.splitlines():
        s = raw.strip()
        if not s:
            previous_was_code = False
            continue
        if _schema_like(s):
            # Fence the schema sentence(s); a trailing explanation stays prose.
            boundary = re.search(r"\.\s+", s)
            if boundary:
                head = s[:boundary.start() + 1]
                tail = s[boundary.end():].strip()
                _append_block(blocks, "code", head)
                if tail:
                    _append_block(blocks, "prose", tail)
                previous_was_code = not tail
                continue
        is_code = _is_code_line(raw, previous_was_code)
        _append_block(blocks, "code" if is_code else "prose", raw)
        previous_was_code = is_code
    out = []
    for kind, lines in blocks:
        if kind == "code":
            out.append(_fence("\n".join(lines), _code_lang(lines)))
        else:
            out.append("\n\n".join(ln.strip() for ln in lines))
    return "\n\n".join(out)


def prompt_markdown(prompt: str) -> str:
    """A question prompt as Markdown: one line stays inline, extra lines are fenced."""
    if "\n" not in prompt:
        return prompt
    first, rest = prompt.split("\n", 1)
    lang = "sql" if re.match(r"\s*(SELECT|CREATE|INSERT|UPDATE|DELETE|ALTER|DROP|DECLARE|EXEC|SET)\b", rest) else "plaintext"
    return f"{first.strip()}\n\n{_fence(rest.strip(), lang)}"


def _split_ref(ref: str, sources: dict, where: str) -> tuple[str, int]:
    """Validate an ``doc:page`` reference against sources.json and split it."""
    if ":" not in ref:
        raise ValueError(f"{where}: ref {ref!r} has no page")
    doc, page_s = ref.split(":", 1)
    if doc not in sources:
        raise ValueError(f"{where}: ref {ref!r} names an unknown source")
    try:
        page = int(page_s)
    except ValueError as exc:
        raise ValueError(f"{where}: ref {ref!r} has a non-numeric page") from exc
    if not 1 <= page <= sources[doc]["pages"]:
        raise ValueError(f"{where}: ref {ref!r} is outside 1..{sources[doc]['pages']}")
    return doc, page


# ---------------------------------------------------------------------------
# Figures: crop map from web/library.js, PDF rendering, custom SVG diagrams
# ---------------------------------------------------------------------------


def load_crops() -> dict:
    """Read the ``const crops = {...}`` map from web/library.js (lab1..lab10)."""
    js = LIBRARY_JS.read_text(encoding="utf-8")
    match = re.search(r"const crops\s*=\s*\{(.*?)\};", js, re.S)
    if not match:
        raise SystemExit("web/library.js: could not find the crops map")
    crops = {}
    for name, body in re.findall(r"(lab\d+)\s*:\s*\[([^\]]+)\]", match.group(1)):
        vals = [v.strip() for v in body.split(",")]
        if len(vals) != 5:
            raise SystemExit(f"web/library.js: crop {name} should have 5 numbers")
        page = int(vals[0])
        x, y, x2, y2 = (float(v) for v in vals[1:])
        if not (0 <= x < x2 <= 1 and 0 <= y < y2 <= 1):
            raise SystemExit(f"web/library.js: crop {name} is not inside the page")
        crops[name] = {"page": page, "crop": (x, y, x2, y2)}
    if len(crops) < 10:
        raise SystemExit(f"web/library.js: expected lab1..lab10 crops, found {sorted(crops)}")
    return crops


def figure_info(fig: str, sources: dict, crops: dict, lab_label: str) -> dict:
    """Classify a figure id from course.json and work out caption/file name."""
    if fig in crops:
        crop = crops[fig]
        n = fig[3:]
        page = crop["page"]
        if not 1 <= page <= sources["lab"]["pages"]:
            raise ValueError(f"lab crop {fig} uses page {page}, outside lab source")
        return {
            "kind": "lab", "doc": "lab", "page": page, "crop": crop["crop"],
            "caption": f"{lab_label} · Hình {n}", "file": f"fig-{fig}.webp",
        }
    if fig in CUSTOM_FIGURES:
        return {
            "kind": "custom", "doc": None, "page": None, "crop": None,
            "caption": CUSTOM_FIGURES[fig], "file": f"fig-{fig}.svg",
        }
    if ":" in fig:
        doc, page = _split_ref(fig, sources, f"figure {fig}")
        if not re.fullmatch(r"[A-Za-z0-9_-]+", doc):
            raise ValueError(f"figure {fig}: source id {doc!r} is not filename-safe")
        return {
            "kind": "page", "doc": doc, "page": page, "crop": None,
            "caption": f"{sources[doc]['title']} · tr. {page}",
            "file": f"fig-{doc}-{page}.webp",
        }
    raise ValueError(f"figure {fig!r}: unknown figure id")


def _custom_svg(fig: str) -> str:
    """Standalone SVG copies of the three diagrams Zstudy draws in library.js.

    Coordinates mirror shapes() in web/library.js (bt, grant, graph); the
    standalone file adds xmlns and a font-family so it can be used in <img>.
    """
    def line(x, y, a, b):
        marker = "" if fig == "bt" else f' marker-end="url(#marker{fig})"'
        return f'<path d="M{x:g} {y:g} L{a:g} {b:g}" stroke="#9386d7" stroke-width="2.5"{marker}/>'

    def box(x, y, text, w=80):
        return (f'<rect x="{x - w / 2:g}" y="{y - 16:g}" width="{w:g}" height="32" rx="7" '
                f'fill="#f2efff" stroke="#9076f6" stroke-width="1.4"/>'
                f'<text x="{x:g}" y="{y + 5:g}" font-weight="650">{text}</text>')

    def label(x, y, text):
        return f'<text x="{x:g}" y="{y:g}" fill="#625797" font-size="14">{text}</text>'

    if fig == "bt":
        svg = (line(310, 42, 155, 80) + line(310, 42, 465, 80)
               + "".join(line(155 if i < 2 else 465, 99, 80 + i * 153, 150) for i in range(4))
               + box(310, 30, "40") + box(155, 90, "20") + box(465, 90, "65"))
        for i, text in enumerate(["5 · 12", "20 · 25 · 31", "40 · 42", "65 · 77"]):
            svg += box(80 + i * 153, 160, text, 136) + label(80 + i * 153, 200, f"L{i + 1}")
    elif fig == "grant":
        svg = (line(103, 101, 262, 49) + line(105, 110, 486, 67) + line(323, 47, 482, 61)
               + line(323, 56, 486, 164) + box(70, 105, "O", 60) + box(293, 44, "A", 60)
               + box(520, 65, "B", 60) + box(520, 167, "C", 60))
        svg += (label(159, 51, "SELECT + GO") + label(413, 40, "SELECT")
                + label(229, 136, "SELECT") + label(397, 147, "SELECT")
                + label(215, 197, "GO = WITH GRANT OPTION"))
    elif fig == "graph":
        svg = (line(155, 52, 454, 52) + line(155, 61, 454, 147) + line(155, 160, 454, 160)
               + box(115, 52, "A") + box(115, 160, "B") + box(500, 52, "X") + box(500, 160, "Y"))
        svg += label(307, 41, "HOC") + label(312, 95, "HOC") + label(307, 150, "HOC")
    else:
        raise ValueError(f"unknown custom figure {fig!r}")
    markers = ""
    if fig != "bt":
        markers = (f'<defs><marker id="marker{fig}" markerWidth="8" markerHeight="8" refX="7" '
                   f'refY="4" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#9386d7"/></marker></defs>')
    aria = {"bt": "Cây B+", "grant": "Sơ đồ cấp quyền", "graph": "Đồ thị học môn"}[fig]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 216" width="620" height="216" '
            f'role="img" aria-label="{aria}" text-anchor="middle" font-size="16" fill="#2c2256" '
            f'font-family="Inter, \'Segoe UI\', system-ui, sans-serif">{markers}{svg}</svg>')


def _import_render_libs():
    """Return (fitz, PIL.Image) or (None, None); tries .work/lib as a fallback."""
    def attempt():
        try:
            import pymupdf as fitz  # type: ignore
        except ImportError:
            try:
                import fitz  # type: ignore
            except ImportError:
                return None, None
        try:
            from PIL import Image  # type: ignore
        except ImportError:
            return None, None
        return fitz, Image

    fitz, image = attempt()
    if fitz is not None:
        return fitz, image
    libdir = ROOT / ".work" / "lib"
    if libdir.is_dir():
        sys.path.insert(0, str(libdir))
        fitz, image = attempt()
        if fitz is not None:
            return fitz, image
    return None, None


def _render_pdf_figure(info: dict, path: Path, sources: dict, libs) -> None:
    """Render one PDF figure (full page or crop) to WebP via a temp file."""
    fitz, Image = libs
    doc, page_no = info["doc"], info["page"]
    pdf_path = ROOT / "library" / f"{doc}.pdf"
    if not pdf_path.is_file():
        raise FileNotFoundError(f"missing PDF library/{doc}.pdf")
    pdf = fitz.open(str(pdf_path))
    try:
        if pdf.page_count != sources[doc]["pages"]:
            raise ValueError(f"library/{doc}.pdf has {pdf.page_count} pages, sources.json says {sources[doc]['pages']}")
        page = pdf[page_no - 1]
        rect = page.rect
        if info["crop"]:
            x0, y0, x1, y1 = info["crop"]
            clip = fitz.Rect(
                rect.x0 + rect.width * x0, rect.y0 + rect.height * y0,
                rect.x0 + rect.width * x1, rect.y0 + rect.height * y1,
            )
            scale = max(0.6, min(5.0, FIGURE_WIDTH / clip.width))
            pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), clip=clip, alpha=False)
        else:
            scale = FIGURE_WIDTH / rect.width
            pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
        image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_name(path.name + ".tmp")
        try:
            image.save(tmp, format="WEBP", quality=WEBP_QUALITY, method=6)
            os.replace(tmp, path)
        finally:
            if tmp.exists():
                tmp.unlink()
    finally:
        pdf.close()


def used_figures(course: dict, include_choice_figures: bool) -> list[str]:
    """Every figure id that should be rendered, in course order."""
    out: list[str] = []

    def add(fig):
        if fig and fig not in out:
            out.append(fig)

    for lesson in course["lessons"]:
        add(lesson.get("figure"))
    for q in course["questions"]:
        if q.get("fig") and (q["kind"] != "choice" or include_choice_figures):
            add(q["fig"])
    return out


def prepare_figures(figs: list[str], sources: dict, crops: dict, *, no_media: bool,
                    refresh: bool, prune: bool, log=print) -> tuple[dict, list[tuple[str, str]]]:
    """Ensure the needed image files exist; return (registry, not-embedded list)."""
    lab_label = sources.get("lab", {}).get("title", "Lab 2 · Ánh xạ ERD và EERD").split(" · ")[0]
    libs = None if no_media else _import_render_libs()
    if not no_media and libs[0] is None:
        log("! PyMuPDF/Pillow không khả dụng: bỏ qua hình PDF, vẫn tạo sơ đồ SVG.")
    registry: dict[str, dict] = {}
    failed: dict[str, str] = {}
    for fig in figs:
        info = figure_info(fig, sources, crops, lab_label)
        path = MEDIA_DIR / info["file"]
        info["url"] = f"{MEDIA_URL}/{info['file']}"
        exists = path.is_file() and path.stat().st_size > 0
        if refresh or not exists:
            if info["kind"] == "custom":
                try:
                    path.parent.mkdir(parents=True, exist_ok=True)
                    tmp = path.with_name(path.name + ".tmp")
                    tmp.write_text(_custom_svg(fig), encoding="utf-8")
                    os.replace(tmp, path)
                except OSError as exc:
                    failed[fig] = f"không ghi được SVG: {exc}"
            elif no_media:
                if not exists:
                    failed[fig] = "bỏ qua vì --no-media"
            elif libs[0] is None:
                failed[fig] = "thiếu PyMuPDF/Pillow"
            else:
                try:
                    _render_pdf_figure(info, path, sources, libs)
                except Exception as exc:  # noqa: BLE001 - one bad figure must not stop the pack
                    failed[fig] = f"{type(exc).__name__}: {exc}"
        info["available"] = path.is_file() and path.stat().st_size > 0
        if not info["available"] and fig not in failed:
            failed[fig] = "thiếu tệp media"
        registry[fig] = info
    if prune and MEDIA_DIR.is_dir():
        wanted = {info["file"] for info in registry.values()}
        for stale in sorted(MEDIA_DIR.glob("fig-*")):
            if stale.is_file() and stale.name not in wanted:
                stale.unlink()
    return registry, sorted(failed.items())


# ---------------------------------------------------------------------------
# Pack building
# ---------------------------------------------------------------------------


def _join_vi(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " và " + items[-1]


def _image_md(info: dict) -> str:
    """Markdown image; PDF figures link to the PDF page, custom SVGs stand alone."""
    img = f"![{_md_alt(info['caption'])}]({info['url']})"
    if info["kind"] in ("lab", "page"):
        return f"[{img}](/pdf/{info['doc']}#page={info['page']})"
    return img


def _available_figure(figures: dict, fig: str | None) -> dict | None:
    if not fig:
        return None
    info = figures.get(fig)
    return info if info and info.get("available") else None


def _resources(lesson: dict, sources: dict) -> list[dict]:
    out = []
    for ref in lesson["refs"]:
        doc, page = _split_ref(ref, sources, f"lesson {lesson['id']}")
        out.append({
            "title": f"{sources[doc]['title']} · tr. {page}",
            "url": f"{PDF_BASE}/pdf/{doc}#page={page}",
        })
    return out


def _source_links(lesson: dict, lesson_qs: list[dict], sources: dict) -> str:
    """Group every ref used by the lesson and its questions, one link per page."""
    refs: list[str] = []
    seen: set[str] = set()
    for ref in list(lesson["refs"]) + [r for q in lesson_qs for r in q.get("ref", [])]:
        if ref not in seen:
            seen.add(ref)
            refs.append(ref)
    order: list[str] = []
    pages: dict[str, set[int]] = {}
    for ref in refs:
        doc, page = _split_ref(ref, sources, f"lesson {lesson['id']}")
        if doc not in pages:
            pages[doc] = set()
            order.append(doc)
        pages[doc].add(page)
    lines = []
    for doc in order:
        links = ", ".join(f"[tr. {p}](/pdf/{doc}#page={p})" for p in sorted(pages[doc]))
        lines.append(f"- **{sources[doc]['title']}**: {links}")
    return "\n".join(lines)


def estimate_duration(body: str, n_choice: int, n_short: int, n_write: int) -> str:
    """Rough study-time estimate (Vietnamese label) from content length + practice."""
    text = re.sub(r"```.*?```", " ", body, flags=re.S)
    text = re.sub(r"\]\([^)]*\)", "] ", text)  # drop link targets
    text = re.sub(r"https?://\S+", " ", text)
    words = len(re.findall(r"\w+", text))
    minutes = max(5, int(words / 160 + 0.75 * n_choice + 0.5 * n_short + 4 * n_write + 0.5))
    return f"{minutes} phút"


def build_lesson(lesson: dict, chapter: dict, lesson_qs: list[dict], q_by_id: dict,
                 sources: dict, figures: dict, include_choice_figures: bool) -> tuple[dict, dict]:
    """Build one LearnPack lesson; returns (lesson dict, stats)."""
    ordered = [q_by_id[qid] for qid in lesson["qs"]]
    choice_qs = [q for q in ordered if q["kind"] == "choice"]
    short_qs = [q for q in ordered if q["kind"] == "short"]
    write_qs = [q for q in lesson_qs if q["kind"] == "write"]
    expected_ids = [q["id"] for q in ordered]
    if [q["id"] for q in lesson_qs if q["kind"] != "write"] != expected_ids:
        raise ValueError(f"lesson {lesson['id']}: lesson.qs does not match course questions")

    parts: list[str] = []

    # --- concise intro (meta text only; facts come from lesson.points) ---
    keys = ", ".join(k for k, _ in lesson["points"])
    intro = (f"Bài này gom các ý trọng tâm về **{lesson['title']}** "
             f"(chương {chapter['id']} · {chapter['title']}): {keys}.")
    extras = []
    if short_qs:
        extras.append(f"{len(short_qs)} câu hỏi nhanh")
    if write_qs:
        extras.append(f"{len(write_qs)} bài tự luận")
    if choice_qs:
        extras.append(f"{len(choice_qs)} câu trắc nghiệm")
    if extras:
        intro += f" Sau phần tổng hợp và ví dụ có lời giải là {_join_vi(extras)}."
    parts.append(intro)

    # --- knowledge points ---
    parts.append("## Tổng hợp kiến thức\n\n" + "\n".join(
        f"- **{k}** — {v}" for k, v in lesson["points"]))

    # --- worked example ---
    parts.append(
        "## Ví dụ có lời giải\n\n"
        f"**Tình huống.** {lesson['case']}\n\n"
        f"**Lời giải.**\n\n{format_solution(lesson['solution'])}"
    )

    # --- trap callout ---
    trap = lesson["trap"].replace("\n", "\n> ")
    parts.append(f"## Chỗ dễ nhầm\n\n> **Dễ nhầm** · {trap}")

    # --- illustration (only when the image was actually produced) ---
    lesson_fig = _available_figure(figures, lesson.get("figure"))
    if lesson_fig:
        block = ["## Hình minh họa", _image_md(lesson_fig)]
        if lesson_fig["kind"] in ("lab", "page"):
            block.append(f"*{lesson_fig['caption']}* — "
                         f"[Mở PDF trang {lesson_fig['page']}](/pdf/{lesson_fig['doc']}#page={lesson_fig['page']})")
        else:
            block.append(f"*{lesson_fig['caption']}*")
        parts.append("\n\n".join(block))

    # --- short questions: question + accepted answer + explanation ---
    if short_qs:
        blocks = []
        for i, q in enumerate(short_qs, 1):
            b = [f"**Câu {i}.** {prompt_markdown(q['prompt'])}"]
            fig = _available_figure(figures, q.get("fig"))
            if fig:
                b.append(_image_md(fig))
            b.append(f"**Đáp án.** {' / '.join(q['accept'])}")
            b.append(f"**Vì sao.** {q['why']}")
            blocks.append("\n\n".join(b))
        parts.append("## Hỏi nhanh\n\n" + "\n\n".join(blocks))

    # --- written questions: prompt + suggested solution + rubric ---
    if write_qs:
        blocks = []
        for i, q in enumerate(write_qs, 1):
            b = [f"### Tự luận {i} · {q['title']}", f"*Dạng bài: {q['tag']}.*",
                 f"**Đề bài.** {prompt_markdown(q['prompt'])}"]
            fig = _available_figure(figures, q.get("fig"))
            if fig:
                b.append(_image_md(fig))
            b.append(f"**Gợi ý lời giải.**\n\n{format_solution(q['why'])}")
            b.append("**Tiêu chí chấm.**\n\n" + "\n".join(f"- {r}" for r in q["rubric"]))
            blocks.append("\n\n".join(b))
        parts.append("## Tự luận\n\n" + "\n\n".join(blocks))

    # --- sources ---
    parts.append("## Nguồn tham khảo\n\n" + _source_links(lesson, lesson_qs, sources))

    body = "\n\n".join(parts) + "\n"

    # --- practice: all choice questions, verbatim, in lesson.qs order ---
    practice = []
    for q in choice_qs:
        question = prompt_markdown(q["prompt"])
        fig = _available_figure(figures, q.get("fig"))
        if fig and include_choice_figures:
            question += "\n\n" + _image_md(fig)
        practice.append({
            "type": "quiz",
            "id": q["id"],
            "question": question,
            "options": list(q["options"]),
            "answer": q["answer"],
            "explanation": q["why"],
        })

    lesson_obj = {
        "id": lesson["id"],
        "title": lesson["title"],
        "duration": estimate_duration(body, len(choice_qs), len(short_qs), len(write_qs)),
        "body": body,
        "resources": _resources(lesson, sources),
        "practice": practice,
    }
    stats = {
        "choice": len(choice_qs),
        "short": len(short_qs),
        "write": len(write_qs),
        "resources": len(lesson["refs"]),
        "figure": bool(lesson_fig),
        "quiz_figures": sum(1 for p in practice if "![" in p["question"]),
    }
    return lesson_obj, stats


def build_pack(course: dict, sources: dict, crops: dict, figures: dict, *,
               include_choice_figures: bool) -> tuple[dict, dict]:
    """Assemble the bundle, the index summary and build statistics."""
    q_by_id = {q["id"]: q for q in course["questions"]}
    questions_by_lesson: dict[str, list[dict]] = {}
    for q in course["questions"]:
        questions_by_lesson.setdefault(q["lesson"], []).append(q)

    sections = []
    for chapter in course["chapters"]:
        ch_id = chapter["id"]
        lessons = []
        for lesson in (l for l in course["lessons"] if l["ch"] == ch_id):
            built, _ = build_lesson(
                lesson, chapter, questions_by_lesson.get(lesson["id"], []), q_by_id,
                sources, figures, include_choice_figures,
            )
            lessons.append(built)
        sections.append({
            "id": f"ch-{ch_id}",
            "title": f"{ROMAN[ch_id - 1]}. {chapter['title']}",
            "summary": chapter["desc"],
            "lessons": lessons,
        })

    n_lessons = sum(len(s["lessons"]) for s in sections)
    n_choice = sum(1 for q in course["questions"] if q["kind"] == "choice")
    n_short = sum(1 for q in course["questions"] if q["kind"] == "short")
    n_write = sum(1 for q in course["questions"] if q["kind"] == "write")
    description = (
        f"Ôn thi học kỳ 261: {len(sections)} chương, {n_lessons} bài, "
        f"{n_choice} câu trắc nghiệm, {n_short} câu hỏi nhanh và {n_write} bài tự luận, "
        "bám sát đề cương CO2013."
    )
    pack = {
        "format": 1,
        "id": PACK_ID,
        "title": PACK_TITLE,
        "description": description,
        "language": "python",
        "version": VERSION,
        "theme": {"accent": ACCENT},
        "features": dict(FEATURES),
        "sections": sections,
        # Bundle fields written by LearnPack's `server.py build-web` / `bundle`:
        "_support": {},
        "_cover": None,
        "_bundle": 1,
    }
    summary = {
        "id": PACK_ID,
        "title": PACK_TITLE,
        "description": description,
        "accent": ACCENT,
        "total": n_lessons,
        "cover": None,
    }
    stats = {
        "sections": len(sections),
        "lessons": n_lessons,
        "quizzes": n_choice,
        "short": n_short,
        "write": n_write,
        "resources": sum(len(l["resources"]) for s in sections for l in s["lessons"]),
        "quiz_figures": sum(
            sum(1 for p in l["practice"] if "![" in p["question"])
            for s in sections for l in s["lessons"]
        ),
        "lesson_figures": sum(
            sum(1 for l in s["lessons"] if "## Hình minh họa" in l["body"])
            for s in sections
        ),
    }
    return pack, {"summary": summary, "stats": stats}


# ---------------------------------------------------------------------------
# Self-check + output
# ---------------------------------------------------------------------------


def check_pack(course: dict, sources: dict, pack: dict, figures: dict, *,
               include_choice_figures: bool) -> list[str]:
    """Fast invariants before anything is written; returns readable problems."""
    errors: list[str] = []
    q_by_id = {q["id"]: q for q in course["questions"]}
    lessons = [l for s in pack["sections"] for l in s["lessons"]]
    if len(pack["sections"]) != len(course["chapters"]):
        errors.append(f"sections: {len(pack['sections'])} != {len(course['chapters'])}")
    if [l["id"] for l in lessons] != [l["id"] for l in course["lessons"]]:
        errors.append("lesson ids/order do not match course.json")
    if [l["title"] for l in lessons] != [l["title"] for l in course["lessons"]]:
        errors.append("lesson titles do not match course.json")
    quiz_total = 0
    short_total = write_total = 0
    for cl, pl in zip(course["lessons"], lessons):
        qs = [q for q in course["questions"] if q["lesson"] == cl["id"]]
        choice = [q for q in qs if q["kind"] == "choice"]
        short = [q for q in qs if q["kind"] == "short"]
        write = [q for q in qs if q["kind"] == "write"]
        short_total += len(short)
        write_total += len(write)
        if [p["id"] for p in pl["practice"]] != [q["id"] for q in choice]:
            errors.append(f"{cl['id']}: practice ids/order mismatch")
        for p in pl["practice"]:
            q = q_by_id[p["id"]]
            quiz_total += 1
            if p["type"] != "quiz" or p["options"] != q["options"] or p["answer"] != q["answer"]:
                errors.append(f"{p['id']}: options/answer changed")
            if p["explanation"] != q["why"]:
                errors.append(f"{p['id']}: explanation changed")
            expected = prompt_markdown(q["prompt"])
            fig = _available_figure(figures, q.get("fig"))
            if fig and include_choice_figures:
                expected += "\n\n" + _image_md(fig)
            if p["question"] != expected:
                errors.append(f"{p['id']}: quiz question changed")
        body = pl["body"]
        for heading in ("## Tổng hợp kiến thức", "## Ví dụ có lời giải", "## Chỗ dễ nhầm", "## Nguồn tham khảo"):
            if heading not in body:
                errors.append(f"{cl['id']}: body missing {heading!r}")
        if short and "## Hỏi nhanh" not in body:
            errors.append(f"{cl['id']}: body missing Hỏi nhanh")
        if write and "## Tự luận" not in body:
            errors.append(f"{cl['id']}: body missing Tự luận")
        for q in short:
            if f"**Đáp án.** {' / '.join(q['accept'])}" not in body or q["why"] not in body:
                errors.append(f"{q['id']}: short Q&A missing from body")
        for q in write:
            if q["title"] not in body or q["why"].strip().splitlines()[0] not in body:
                errors.append(f"{q['id']}: written solution missing from body")
            for criterion in q["rubric"]:
                if f"- {criterion}" not in body:
                    errors.append(f"{q['id']}: rubric bullet missing")
        for ref in list(cl["refs"]) + [r for q in qs for r in q.get("ref", [])]:
            doc, page = _split_ref(ref, sources, cl["id"])
            if f"](/pdf/{doc}#page={page})" not in body:
                errors.append(f"{cl['id']}: source link {ref} missing from body")
        if len(pl["resources"]) != len(cl["refs"]):
            errors.append(f"{cl['id']}: resources count != lesson.refs")
    if quiz_total != sum(1 for q in course["questions"] if q["kind"] == "choice"):
        errors.append(f"quiz total {quiz_total} != choice questions")
    if short_total != sum(1 for q in course["questions"] if q["kind"] == "short"):
        errors.append(f"short total {short_total} != short questions")
    if write_total != sum(1 for q in course["questions"] if q["kind"] == "write"):
        errors.append(f"write total {write_total} != written questions")
    # Every referenced media file must exist on disk.
    for link in re.findall(r"!\[[^\]]*\]\((/learnpack/media/figures/[^)]+)\)", json.dumps(pack, ensure_ascii=False)):
        if not (WEB / link.lstrip("/")).is_file():
            errors.append(f"missing media file for {link}")
    return errors


def _write_text_atomic(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def _readme(summary: dict, figures: dict) -> str:
    files = sorted(info["file"] for info in figures.values() if info["available"])
    media_lines = "\n".join(f"  - media/figures/{name}" for name in files) or "  (không có)"
    return (
        "CO2013 · Hệ cơ sở dữ liệu — LearnPack v1 bundle\n"
        "================================================\n\n"
        f"{summary['description']}\n\n"
        "Gói được sinh tự động từ Zstudy (web/course.json + web/sources.json) bằng\n"
        "tools/learnpack_pack.py. Nội dung bài đọc, câu hỏi, đáp án và lời giải giữ nguyên\n"
        "từ Zstudy; không thêm bớt kiến thức.\n\n"
        "Trong tệp nén:\n"
        "- co2013/course.json: bundle LearnPack format 1 (id co2013), gồm toàn bộ bài đọc,\n"
        "  câu hỏi nhanh, bài tự luận, câu trắc nghiệm và tài liệu tham khảo.\n"
        "- co2013/media/figures/: ảnh minh họa (WebP cắt từ library/*.pdf, SVG cho sơ đồ tự vẽ).\n\n"
        "Ảnh và liên kết PDF trong bài dùng đường dẫn gốc trang web:\n"
        "  /learnpack/media/figures/<tệp>   và   /pdf/<mã tài liệu>#page=<trang>\n"
        "Zstudy phục vụ các đường dẫn này (web/learnpack/media/figures/ và library/*.pdf).\n"
        "Khi nhập gói vào LearnPack trên Zstudy, các ảnh đã có sẵn tại /learnpack/media/figures/.\n\n"
        "Ảnh kèm trong ZIP:\n" + media_lines + "\n"
    )


def write_outputs(pack: dict, summary: dict, figures: dict) -> dict:
    """Write pack/index/export/zip atomically; return sizes for the report."""
    pack_text = json.dumps(pack, ensure_ascii=False)
    _write_text_atomic(PACK_PATH, pack_text)
    # Rebuild the built-in catalog from registered manifests. Keep other courses on CO2013 rebuilds.
    summaries = [summary]
    for manifest in sorted(WEB.parent.glob("subjects/*/subject.json")):
        course_id = manifest.parent.name
        if course_id == PACK_ID:
            continue
        other = json.loads((PACKS_DIR / (course_id+".json")).read_text(encoding="utf8"))
        summaries.append(dict(id=course_id, title=other["title"], description=other.get("description",""),
                              accent=other.get("theme",{}).get("accent","#6746e8"),
                              total=sum(len(s["lessons"]) for s in other["sections"]), cover=other.get("_cover")))
    _write_text_atomic(INDEX_PATH, json.dumps(summaries, ensure_ascii=False, indent=2) + "\n")
    _write_text_atomic(EXPORT_PATH, pack_text)

    entries: list[tuple[str, bytes]] = [
        (f"{PACK_ID}/course.json", pack_text.encode("utf-8")),
    ]
    for fig in sorted(figures):
        info = figures[fig]
        if info["available"]:
            entries.append((f"{PACK_ID}/media/figures/{info['file']}", (MEDIA_DIR / info["file"]).read_bytes()))
    entries.append((f"{PACK_ID}/README.txt", _readme(summary, figures).encode("utf-8")))

    tmp = ZIP_PATH.with_name(ZIP_PATH.name + ".tmp")
    try:
        with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for name, data in entries:
                zi = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
                zi.compress_type = zipfile.ZIP_DEFLATED
                zi.external_attr = 0o644 << 16
                zf.writestr(zi, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        os.replace(tmp, ZIP_PATH)
    finally:
        if tmp.exists():
            tmp.unlink()
    return {
        "pack": PACK_PATH.stat().st_size,
        "index": INDEX_PATH.stat().st_size,
        "export": EXPORT_PATH.stat().st_size,
        "zip": ZIP_PATH.stat().st_size,
        "media": sum((MEDIA_DIR / info["file"]).stat().st_size for info in figures.values() if info["available"]),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Build the CO2013 LearnPack bundle from Zstudy's course.json.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--no-media", action="store_true", help="skip PDF rendering; reuse existing media files")
    parser.add_argument("--refresh-media", action="store_true", help="re-render/re-write every used figure")
    parser.add_argument("--no-question-figures", action="store_true",
                        help="do not embed figures in quiz questions (body Q&A keeps them)")
    parser.add_argument("--prune-media", action="store_true", help="delete fig-* files not used by this run")
    parser.add_argument("--quiet", action="store_true", help="only print the final summary line")
    args = parser.parse_args(argv)
    log = (lambda *a, **k: None) if args.quiet else print

    course = json.loads(COURSE_JSON.read_text(encoding="utf-8"))
    sources = json.loads(SOURCES_JSON.read_text(encoding="utf-8"))
    crops = load_crops()
    include_choice_figures = not args.no_question_figures
    figures_wanted = used_figures(course, include_choice_figures)
    figures, not_embedded = prepare_figures(
        figures_wanted, sources, crops,
        no_media=args.no_media, refresh=args.refresh_media, prune=args.prune_media, log=log,
    )

    pack, meta = build_pack(course, sources, crops, figures, include_choice_figures=include_choice_figures)
    errors = check_pack(course, sources, pack, figures, include_choice_figures=include_choice_figures)
    if errors:
        for err in errors:
            log(f"✗ {err}")
        log(f"✗ {len(errors)} problem(s): nothing written")
        return 1

    sizes = write_outputs(pack, meta["summary"], figures)
    stats = meta["stats"]
    if not_embedded:
        for fig, why in not_embedded:
            log(f"! figure {fig}: not embedded ({why})")
    log(f"✓ {PACK_PATH.relative_to(ROOT)}: {stats['sections']} sections, {stats['lessons']} lessons, "
        f"{stats['quizzes']} quizzes, {stats['short']} short Q&A, {stats['write']} written, "
        f"{stats['resources']} resources")
    log(f"✓ media: {sum(1 for i in figures.values() if i['available'])}/{len(figures)} figure(s) embedded "
        f"({sum(1 for i in figures.values() if i['available'] and i['kind'] == 'custom')} SVG, "
        f"{sum(1 for i in figures.values() if i['available'] and i['kind'] != 'custom')} WebP); "
        f"{stats['quiz_figures']} quiz question(s) with a figure; {stats['lesson_figures']} lesson figure(s)")
    log(f"✓ sizes: pack {sizes['pack']:,} B · index {sizes['index']:,} B · export {sizes['export']:,} B · "
        f"zip {sizes['zip']:,} B · media {sizes['media']:,} B")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
