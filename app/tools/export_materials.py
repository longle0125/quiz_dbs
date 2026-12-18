"""Export readable copies of past exams/quizzes to slides/ and build docs/LIBRARY.md.

- Selected exams/quizzes (the ones indexed in the app) get short, readable names under
  slides/exams/ and slides/quizzes/.
- Every other exam/quiz file in the two source ZIPs is extracted under bo-sung/ so the
  full raw collection is visible without opening the archives.
- docs/LIBRARY.md is generated from web/sources.json plus the copied files, keeping the
  provenance (ZIP + original path) for every document.

Run from app/:  py -3.12 -B -X utf8 tools/export_materials.py
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import unicodedata
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent
SLIDES = BASE / "slides"
DOCS = BASE / "docs"
LIB = ROOT / "library"
SOURCES = json.loads((ROOT / "web" / "sources.json").read_text(encoding="utf-8"))

# Selected exams/quizzes: app library key -> readable filename in slides/exams or slides/quizzes.
EXAM_COPIES = [
    ("a87", "HK191-de-cuoi-ky.pdf"),
    ("a5", "HK191-dap-an-4-ma-de.pdf"),
    ("a7", "F2.2-2024-de-va-dap-an.pdf"),
    ("a90", "HK241-on-cuoi-ky.pdf"),
    ("a49", "HK192-de-on-tap.pdf"),
    ("a78", "HK202-de-cuoi-ky.pdf"),
    ("a94", "HK211-de-cuoi-ky.pdf"),
    ("a88", "HK211-de-luyen.pdf"),
    ("a0", "VHVL-2021-de-tu-luan.pdf"),
    ("b140", "HK142-de-cuoi-ky.pdf"),
]
QUIZ_COPIES = [
    ("a4", "Quiz-01-tong-quan.pdf"),
    ("a27", "Quiz-02-mo-hinh-ER.pdf"),
    ("a34", "Quiz-03-thuc-the-yeu.pdf"),
    ("a12", "Quiz-04-EER-ke-thua.pdf"),
    ("a10", "Quiz-05-rang-buoc-EER.pdf"),
    ("a38", "Quiz-06-mo-hinh-quan-he.pdf"),
    ("a14", "Quiz-07-doc-truy-van-SQL.pdf"),
    ("a67", "Quiz-08-dai-so-va-DML.pdf"),
    ("a33", "Quiz-09-nguyen-tac-thiet-ke.pdf"),
    ("a8", "Quiz-10-phu-thuoc-ham-chuan-hoa.pdf"),
    ("a3", "Quiz-11-cac-dang-chuan.pdf"),
    ("a16", "Quiz-12-nhap-mon-chi-muc.pdf"),
    ("a28", "Quiz-13-chi-muc-don-muc.pdf"),
    ("a24", "Quiz-14-chi-muc-da-muc.pdf"),
    ("a13", "Quiz-15-chi-muc-nang-cao.pdf"),
    ("a21", "Quiz-16-bai-toan-chi-muc.pdf"),
    ("a64", "Quiz-17-bao-mat.pdf"),
    ("b16", "Tuyen-tap-356-cau-trac-nghiem-CSDL.pdf"),
]
EXAM_FILES = {key: name for key, name in EXAM_COPIES}
QUIZ_FILES = {key: name for key, name in QUIZ_COPIES}
GROUP_LABELS = {
    "official": "Slide chính thức",
    "book": "Giáo trình",
    "exam": "Đề thi các kỳ",
    "quiz": "Quiz cũ",
    "past": "Tài liệu cũ / tham khảo",
    "extra": "Lab & bài tập",
}
GROUP_ORDER = ["official", "book", "exam", "quiz", "past", "extra"]


def slug(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.replace("đ", "d").replace("Đ", "D")
    text = re.sub(r"[^A-Za-z0-9]+", "-", text).strip("-")
    return text or "tai-lieu"


def norm(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.casefold())
    return "".join(c for c in text if not unicodedata.combining(c))


def md_cell(value: str) -> str:
    return str(value).replace("|", "\\|").replace("\n", " ")


def md_table(headers: list[str], rows: list[list[str]]) -> str:
    out = ["| " + " | ".join(headers) + " |", "| " + " | ".join("---" for _ in headers) + " |"]
    out += ["| " + " | ".join(md_cell(c) for c in row) + " |" for row in rows]
    return "\n".join(out)


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text.rstrip() + "\n", encoding="utf-8")


def copy_library(key: str, dest: Path) -> None:
    src = LIB / f"{key}.pdf"
    data = src.read_bytes()
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.is_file() or hashlib.sha256(dest.read_bytes()).digest() != hashlib.sha256(data).digest():
        dest.write_bytes(data)


def archives() -> list[tuple[str, zipfile.ZipFile]]:
    zips = sorted(SLIDES.glob("*.zip"))
    zips = [z for z in zips if "co2013" in norm(z.name) or "co so du lieu" in norm(z.name)]
    return [(f"ZIP {i + 1}", zipfile.ZipFile(zip_path)) for i, zip_path in enumerate(zips)]


def extract_extras(chosen: set[str], open_zips: list[tuple[str, zipfile.ZipFile]]) -> dict[str, list[dict]]:
    """Every non-selected raw exam/quiz file is copied under the matching bo-sung/ folder."""
    extras = {"exam": [], "quiz": []}
    used: set[str] = set()
    for label, zf in open_zips:
        for item in zf.infolist():
            if item.is_dir():
                continue
            name = item.filename
            low = norm(name)
            suffix = Path(name).suffix.lower()
            if suffix not in (".pdf", ".docx"):
                continue
            is_exam = "/exam/" in low or "/de thi/" in low
            is_quiz = "/quiz/" in low
            if not (is_exam or is_quiz):
                continue
            source = f"{label} · {name}"
            if source in chosen:
                continue
            kind = "quiz" if is_quiz and not is_exam else "exam"
            parent = Path(name).parent.name
            stem = slug(Path(name).stem)
            if kind == "quiz" and parent:
                stem = f"{slug(parent)}-{stem}"
            elif kind == "exam" and parent in ("With Keys", "No Key"):
                stem = f"{slug(parent)}-{stem}"
            if kind == "exam" and suffix == ".docx":
                rel = Path("bo-sung") / "loi-giai-tham-khao" / (stem + suffix)
            else:
                rel = Path("bo-sung") / (stem + suffix)
            base = rel
            n = 2
            while str(rel) in used:
                rel = base.with_name(f"{base.stem}-{n}{base.suffix}")
                n += 1
            used.add(str(rel))
            dest = SLIDES / ("exams" if kind == "exam" else "quizzes") / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            data = zf.read(item)
            if not dest.is_file() or dest.read_bytes() != data:
                dest.write_bytes(data)
            extras[kind].append({
                "file": rel.as_posix(),
                "source": source,
                "type": "Lời giải (.docx)" if suffix == ".docx" else "PDF",
                "size": len(data),
            })
    return extras


def library_link(key: str, from_docs: bool = True) -> str:
    prefix = "../slides/" if from_docs else ""
    if key in EXAM_FILES:
        return f"[{EXAM_FILES[key]}]({prefix}exams/{EXAM_FILES[key]})"
    if key in QUIZ_FILES:
        return f"[{QUIZ_FILES[key]}]({prefix}quizzes/{QUIZ_FILES[key]})"
    prefix = "../app/" if from_docs else ""
    return f"[app/library/{key}.pdf]({prefix}library/{key}.pdf)"


def source_short(source: str) -> str:
    return source.replace("ZIP 1 · ", "").replace("ZIP 2 · ", "")


def build_exams_readme(extras: dict[str, list[dict]]) -> str:
    rows = [[f"[{name}]({name})", key, SOURCES[key]["title"], SOURCES[key]["pages"]] for key, name in EXAM_COPIES]
    extra_pdf = [e for e in extras["exam"] if e["file"].endswith(".pdf")]
    extra_doc = [e for e in extras["exam"] if e["file"].endswith(".docx")]
    text = f"""# Đề thi các kỳ (CO2013)

Thư mục này gom **toàn bộ đề thi** tìm thấy trong hai bộ ZIP học liệu gốc.

- **{len(EXAM_COPIES)} đề chính** (đặt tên theo kỳ) là bản sao của tài liệu tương ứng trong `app/library/`; app dùng các bản này cho mục **Thi thử** / **Thư viện → Đề thi**.
- **{len(extra_pdf)} đề khác + {len(extra_doc)} file lời giải** nằm trong [`bo-sung/`](bo-sung/) — chưa đưa vào app nhưng vẫn giữ nguyên trong `slides/` để tra cứu.
- Bản gốc nằm trong hai ZIP lớn ở `slides/` (không đưa lên git). Xem [`../../docs/LIBRARY.md`](../../docs/LIBRARY.md) để có danh mục đầy đủ và nguồn gốc từng file.

## Đề chính ({len(EXAM_COPIES)})

{md_table(["Tệp", "Khóa app", "Tên", "Trang"], rows)}

Ghi chú: `a5` là file đáp án riêng cho HK191; `a7` (F2.2) có lời giải ngay trong PDF; các đề HK191, HK192, HK202, HK211 có thêm lời giải `.docx` trong `bo-sung/loi-giai-tham-khao/`; những đề còn lại không kèm đáp án gốc (lời giải trong app do Zstudy biên soạn).

## Đề & lời giải bổ sung ({len(extra_pdf) + len(extra_doc)})

{md_table(["Tệp", "Loại", "Nguồn gốc"], [[f"[{e['file']}]({e['file']})", e["type"], f"{e['source'].split(' · ')[0]} · `{source_short(e['source'])}`"] for e in extras["exam"]])}

## Nguồn gốc

Các file được trích từ `CO2013 - Hệ cơ sở Dữ liệu-...zip` và `HỆ CƠ SỞ DỮ LIỆU [CO2013]-...zip` trong `slides/`. Chạy lại `py -3.12 -B -X utf8 tools/export_materials.py` từ `app/` để đồng bộ lại thư mục này.
"""
    return text


def build_quizzes_readme(extras: dict[str, list[dict]]) -> str:
    rows = []
    for key, name in QUIZ_COPIES:
        s = SOURCES[key]
        rows.append([f"[{name}]({name})", key, s["title"], s["pages"]])
    extra = extras["quiz"]
    text = f"""# Quiz cũ (CO2013)

- **{len(QUIZ_COPIES)} quiz chính** là bản sao các quiz trong `app/library/`, dùng cho **Thư viện → Quiz**.
- **{len(extra)} quiz bổ sung** (từ giảng viên/kỳ khác trong bộ ZIP gốc) nằm trong [`bo-sung/`](bo-sung/); chưa đưa vào app nhưng vẫn được lưu cùng bộ học liệu.
- Bản gốc nằm trong ZIP ở `slides/` (không đưa lên git). Danh mục đầy đủ: [`../../docs/LIBRARY.md`](../../docs/LIBRARY.md).

## Quiz chính ({len(QUIZ_COPIES)})

{md_table(["Tệp", "Khóa app", "Tên", "Trang"], rows)}

## Quiz bổ sung ({len(extra)})

{md_table(["Tệp", "Loại", "Nguồn gốc"], [[f"[{e['file']}]({e['file']})", e["type"], f"{e['source'].split(' · ')[0]} · `{source_short(e['source'])}`"] for e in extra])}
"""
    return text


def build_slides_readme(extras: dict[str, list[dict]]) -> str:
    return f"""# Học liệu nguồn CO2013

| Thư mục / tệp | Nội dung |
| --- | --- |
| `1_*.pdf` … `8_*.pdf` | 11 bộ slide chính thức HK261 (1, 2A, 2B, 3A, 3B, 4A, 4B, 5, 6, 7, 8). |
| `DCMH.CO2013_Database Systems.pdf` | Đề cương học phần. |
| [`Lab 2_New.pdf`](Lab%202_New.pdf) | Lab 2 gốc. |
| `Ramez-Elmasri-...pdf` | Giáo trình Fundamentals of Database Systems (Elmasri & Navathe). |
| [`exams/`](exams/README.md) | **{len(EXAM_COPIES)} đề thi chính** + {len([e for e in extras['exam'] if e['file'].endswith('.pdf')])} đề khác + {len([e for e in extras['exam'] if e['file'].endswith('.docx')])} file lời giải `.docx`. |
| [`quizzes/`](quizzes/README.md) | **{len(QUIZ_COPIES)} quiz chính** + {len(extras['quiz'])} quiz khác. |
| `*.zip` | Hai bộ ZIP gốc (dung lượng lớn) — **không đưa lên git**; dùng để trích đề/quiz/tài liệu và làm nguồn gốc. |

- Bản app đang dùng nằm trong `app/library/` (76 tài liệu: slide, giáo trình, đề, quiz, lab, tài liệu cũ) và mở trong **Thư viện** / **Thi thử**.
- Bản đọc nhanh của đề/quiz nằm ngay trong `exams/`, `quizzes/`; phần bổ sung chưa đưa vào app nằm trong `bo-sung/`.
- Danh mục đầy đủ 76 tài liệu, nguồn gốc từng file và trạng thái sử dụng: [`../docs/LIBRARY.md`](../docs/LIBRARY.md).

Vì sao không để tất cả trong một thư mục? Slide bài giảng, đề thi, quiz và lab có vòng đời khác nhau; tách nhóm giúp mở nhanh và giữ nguyên nguồn gốc. Hai ZIP gốc vẫn được giữ ở đây để đối chiếu và trích lại khi cần.
"""


def build_library_doc(extras: dict[str, list[dict]]) -> str:
    groups: dict[str, list[tuple[str, dict]]] = {g: [] for g in GROUP_ORDER}
    for key, s in SOURCES.items():
        groups.setdefault(s["group"], []).append((key, s))

    parts = [
        "# Thư viện học liệu CO2013 — danh mục đầy đủ",
        "",
        f"Tổng cộng **{len(SOURCES)} tài liệu** trong `app/library/` (nguồn cho **Thư viện** và **Thi thử** của Zstudy): "
        + ", ".join(f"{len(groups[g])} {GROUP_LABELS.get(g, g).lower()}" for g in GROUP_ORDER if groups.get(g))
        + ".",
        "",
        "## Cách đọc danh mục",
        "",
        "- **Tệp** là bản đọc nhanh trong `slides/` (nếu có); nếu không có, mở bản trong `app/library/`.",
        "- **Nguồn gốc** là đường dẫn gốc trong một trong hai ZIP học liệu (ZIP 1: `CO2013 - Hệ cơ sở Dữ liệu`, ZIP 2: `HỆ CƠ SỞ DỮ LIỆU [CO2013]`).",
        "- Đề/quiz chính trong `slides/exams/`, `slides/quizzes/` là bản sao của tài liệu tương ứng trong `app/library/`. Các file không có trong app được ghi ở mục **Bổ sung**.",
        "- Hai ZIP gốc nằm trong `slides/` nhưng **không đưa lên git** vì dung lượng lớn; chạy `py -3.12 -B -X utf8 tools/export_materials.py` trong `app/` để trích lại toàn bộ bản đọc nhanh.",
        "",
    ]

    for group in GROUP_ORDER:
        items = groups.get(group) or []
        if not items:
            continue
        parts += [f"## {GROUP_LABELS.get(group, group)} ({len(items)})", ""]
        rows = []
        for key, s in items:
            rows.append([
                key,
                s["title"],
                s["pages"],
                library_link(key),
                f"`{source_short(s['source'])}`",
            ])
        parts += [md_table(["Khóa", "Tên", "Trang", "Tệp", "Nguồn gốc"], rows), ""]
        if group == "exam":
            extra_pdf = [e for e in extras["exam"] if e["file"].endswith(".pdf")]
            extra_doc = [e for e in extras["exam"] if e["file"].endswith(".docx")]
            parts += [f"### Đề & lời giải bổ sung ({len(extra_pdf) + len(extra_doc)})", ""]
            parts += [md_table(["Tệp trong slides/exams", "Loại", "Nguồn gốc"], [
                [f"[{e['file']}](../slides/exams/{e['file']})", e["type"], f"`{source_short(e['source'])}`"]
                for e in extras["exam"]
            ]), ""]
        if group == "quiz":
            extra = extras["quiz"]
            parts += [f"### Quiz bổ sung ({len(extra)})", ""]
            parts += [md_table(["Tệp trong slides/quizzes", "Loại", "Nguồn gốc"], [
                [f"[{e['file']}](../slides/quizzes/{e['file']})", e["type"], f"`{source_short(e['source'])}`"]
                for e in extra
            ]), ""]

    parts += [
        "## Vì sao có mục “Bổ sung”?",
        "",
        "App chỉ nạp những đề/quiz có cấu trúc rõ, không trùng lặp hoặc đã có đáp án/ghi chú phù hợp để luyện và chấm điểm. "
        "Các file còn lại trong ZIP gốc vẫn có giá trị tham khảo (đề khác, quiz của giảng viên khác, lời giải `.docx`) nên được trích vào `bo-sung/` thay vì bỏ đi. "
        "File `Database_CK_Notes.pdf` và `Final Review.pdf` nằm trong nhóm **Tài liệu cũ / tham khảo** (không phải đề thi mới).",
        "",
        "## Nguồn gốc & đồng bộ",
        "",
        "- Danh mục app: `app/web/sources.json` (sinh bởi `app/tools/library.py` từ allowlist trong ZIP).",
        "- Bản đọc nhanh + danh mục này: `app/tools/export_materials.py`.",
        "- Khi thêm/đổi đề trong app, chạy lại `tools/library.py` rồi `tools/export_materials.py`; cập nhật allowlist/mapping nếu cần.",
        "",
    ]
    return "\n".join(parts)


def main() -> int:
    for folder in (SLIDES / "exams" / "bo-sung", SLIDES / "quizzes" / "bo-sung"):
        if folder.exists():
            shutil.rmtree(folder)
    (SLIDES / "exams").mkdir(parents=True, exist_ok=True)
    (SLIDES / "quizzes").mkdir(parents=True, exist_ok=True)

    for key, name in EXAM_COPIES:
        if key not in SOURCES:
            raise SystemExit(f"Missing exam key {key}")
        if not (LIB / f"{key}.pdf").is_file():
            raise SystemExit(f"Missing library file {key}.pdf")
        copy_library(key, SLIDES / "exams" / name)
    for key, name in QUIZ_COPIES:
        if key not in SOURCES:
            raise SystemExit(f"Missing quiz key {key}")
        if not (LIB / f"{key}.pdf").is_file():
            raise SystemExit(f"Missing library file {key}.pdf")
        copy_library(key, SLIDES / "quizzes" / name)

    chosen = {s["source"] for s in SOURCES.values()}
    with_archives = archives()
    if not with_archives:
        raise SystemExit("No source ZIP archives found in slides/; cannot export bo-sung files.")
    try:
        extras = extract_extras(chosen, with_archives)
    finally:
        for _, zf in with_archives:
            zf.close()

    write(SLIDES / "exams" / "README.md", build_exams_readme(extras))
    write(SLIDES / "quizzes" / "README.md", build_quizzes_readme(extras))
    write(SLIDES / "README.md", build_slides_readme(extras))
    write(DOCS / "LIBRARY.md", build_library_doc(extras))

    print(f"exams: {len(EXAM_COPIES)} chính + {len(extras['exam'])} bổ sung")
    print(f"quizzes: {len(QUIZ_COPIES)} chính + {len(extras['quiz'])} bổ sung")
    print("catalog:", DOCS / "LIBRARY.md", f"({len(SOURCES)} tài liệu)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
