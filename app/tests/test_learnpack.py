"""Validate the generated CO2013 LearnPack pack against Zstudy's course data.

Run from the app directory with:
    py -3.12 -B -m unittest discover -s tests
(or: py -3.12 -B -m unittest tests.test_learnpack)

The tests only read the repo (plus a temp folder for the upstream validator),
and check that:
  * the bundle keeps every lesson, question and reference of web/course.json;
  * bodies carry points, worked case/solution, trap, short Q&A, written Q&A,
    figures and source links, with the knowledge text verbatim;
  * practice items are exactly the 336 choice questions (options/answer/why
    unchanged) and numeric drills stay in the lesson body;
  * resources and media resolve, all 28 figures exist and are valid files;
  * index.json, co2013.learnpack.json and the ZIP export agree with the pack;
  * the upstream LearnPack validator (`server.py validate`) accepts it.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
COURSE_JSON = WEB / "course.json"
SOURCES_JSON = WEB / "sources.json"
LIBRARY_JS = WEB / "library.js"
PACK_PATH = WEB / "learnpack" / "packs" / "co2013.json"
INDEX_PATH = WEB / "learnpack" / "packs" / "index.json"
MEDIA_DIR = WEB / "learnpack" / "media" / "figures"
EXPORT_PATH = WEB / "co2013.learnpack.json"
ZIP_PATH = WEB / "co2013-learnpack.zip"
GENERATOR = ROOT / "tools" / "learnpack_pack.py"

PACK_ID = "co2013"
PACK_TITLE = "CO2013 · Hệ cơ sở dữ liệu"
ACCENT = "#6746e8"
PDF_BASE = "http://127.0.0.1:2013"
CUSTOM_CAPTIONS = {"bt": "Cây B+", "grant": "Sơ đồ cấp quyền", "graph": "Đồ thị HOC"}
FEATURES = {
    "browser": False, "notes": True, "timer": True,
    "focusMode": True, "review": True, "studyStats": True,
}
UPSTREAM_CANDIDATES = [
    Path(os.environ["LEARNPACK_UPSTREAM"]) if os.environ.get("LEARNPACK_UPSTREAM") else None,
    Path(r"C:\Users\LENOVO\Documents\Hcmut\HK261\QTM\slides\.tools\upstream\learnpack"),
]

DATA = None


def _find_upstream():
    for candidate in UPSTREAM_CANDIDATES:
        if candidate and (candidate / "server.py").is_file() and (candidate / "engine" / "pack.py").is_file():
            return candidate
    return None


UPSTREAM = _find_upstream()


def _load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def _crops():
    """lab1..lab10 -> (page, crop) from web/library.js, like Zstudy's PDF viewer."""
    js = LIBRARY_JS.read_text(encoding="utf-8")
    match = re.search(r"const crops\s*=\s*\{(.*?)\};", js, re.S)
    assert match, "web/library.js: crops map not found"
    out = {}
    for name, body in re.findall(r"(lab\d+)\s*:\s*\[([^\]]+)\]", match.group(1)):
        vals = [v.strip() for v in body.split(",")]
        assert len(vals) == 5, name
        out[name] = (int(vals[0]), tuple(float(v) for v in vals[1:]))
    return out


def data():
    """Load the shared fixtures once."""
    global DATA
    if DATA is not None:
        return DATA
    course = _load_json(COURSE_JSON)
    sources = _load_json(SOURCES_JSON)
    pack = _load_json(PACK_PATH)
    index = _load_json(INDEX_PATH)
    crops = _crops()
    lessons = [lesson for section in pack["sections"] for lesson in section["lessons"]]
    qs_by_lesson = {}
    for q in course["questions"]:
        qs_by_lesson.setdefault(q["lesson"], []).append(q)
    fig_order = []

    def add_fig(fig):
        if fig and fig not in fig_order:
            fig_order.append(fig)

    for lesson in course["lessons"]:
        add_fig(lesson.get("figure"))
    for q in course["questions"]:
        add_fig(q.get("fig"))
    DATA = {
        "course": course,
        "sources": sources,
        "pack": pack,
        "index": index,
        "crops": crops,
        "lessons": lessons,
        "lesson_by_id": {l["id"]: l for l in lessons},
        "source_by_id": {l["id"]: l for l in course["lessons"]},
        "q_by_id": {q["id"]: q for q in course["questions"]},
        "qs_by_lesson": qs_by_lesson,
        "fig_order": fig_order,
    }
    return DATA


# ---------------------------------------------------------------------------
# Helpers mirroring the pack's documented conventions
# ---------------------------------------------------------------------------


def expected_figure_file(fig: str) -> str:
    if fig in CUSTOM_CAPTIONS:
        return f"fig-{fig}.svg"
    if re.fullmatch(r"lab\d+", fig):
        return f"fig-{fig}.webp"
    doc, page = fig.split(":", 1)
    return f"fig-{doc}-{page}.webp"


def expected_caption(fig: str) -> str:
    d = data()
    if fig in CUSTOM_CAPTIONS:
        return CUSTOM_CAPTIONS[fig]
    if re.fullmatch(r"lab\d+", fig):
        lab_label = d["sources"]["lab"]["title"].split(" · ")[0]
        return f"{lab_label} · Hình {fig[3:]}"
    doc, page = fig.split(":", 1)
    return f"{d['sources'][doc]['title']} · tr. {page}"


def expected_image_md(fig: str) -> str:
    """Markdown image the pack should use for a figure; PDF figures link to their page."""
    d = data()
    caption = expected_caption(fig)
    alt = caption.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")
    image = f"![{alt}](/learnpack/media/figures/{expected_figure_file(fig)})"
    if fig in CUSTOM_CAPTIONS:
        return image
    if re.fullmatch(r"lab\d+", fig):
        doc, page = "lab", d["crops"][fig][0]
    else:
        doc, page = fig.split(":", 1)
        page = int(page)
    return f"[{image}](/pdf/{doc}#page={page})"


def expected_prompt_md(prompt: str) -> str:
    """Single-line prompts stay inline; multi-line prompts fence their code tail."""
    if "\n" not in prompt:
        return prompt
    first, rest = prompt.split("\n", 1)
    lang = "sql" if re.match(
        r"\s*(SELECT|CREATE|INSERT|UPDATE|DELETE|ALTER|DROP|DECLARE|EXEC|SET)\b", rest) else "plaintext"
    return f"{first.strip()}\n\n```{lang}\n{rest.strip()}\n```"


def body_sections(body: str):
    """Split a lesson body into (intro, [('Heading', content), ...])."""
    parts = re.split(r"^## (.+?)[ \t]*$", body, flags=re.M)
    return parts[0], [(parts[i].strip(), parts[i + 1]) for i in range(1, len(parts), 2)]


def flat_text(text: str) -> str:
    """Drop code-fence marker lines and collapse whitespace.

    Used for word-for-word checks of solutions: the pack may move a schema
    sentence into a fence and leave its explanation outside without changing a
    single word.
    """
    lines = [ln for ln in text.splitlines() if not re.fullmatch(r"\s*```\w*\s*", ln)]
    return re.sub(r"\s+", " ", "\n".join(lines)).strip()


def flat_line(line: str) -> str:
    return re.sub(r"\s+", " ", line).strip()


def expected_ref_links(lesson, lesson_qs, sources) -> set[tuple[str, str]]:
    refs = list(lesson["refs"]) + [r for q in lesson_qs for r in q.get("ref", [])]
    out = set()
    for ref in refs:
        doc, page = ref.split(":", 1)
        assert doc in sources and 1 <= int(page) <= sources[doc]["pages"], ref
        out.add((doc, page))
    return out


# ---------------------------------------------------------------------------
# Bundle shape
# ---------------------------------------------------------------------------


class PackShape(unittest.TestCase):
    def test_bundle_metadata(self):
        d = data()
        pack = d["pack"]
        self.assertEqual(pack["format"], 1)
        self.assertEqual(pack["id"], PACK_ID)
        self.assertEqual(pack["title"], PACK_TITLE)
        self.assertEqual(pack["language"], "python")
        self.assertEqual(pack["version"], "1.2.0")
        self.assertEqual(pack["theme"], {"accent": ACCENT})
        self.assertEqual(pack["features"], FEATURES)
        self.assertIs(pack["features"]["browser"], False)
        self.assertEqual(pack["_support"], {})
        self.assertIsNone(pack["_cover"])
        self.assertEqual(pack["_bundle"], 1)
        desc = pack["description"]
        for token in ("261", "8 chương", "48 bài", "336 câu trắc nghiệm", "99 câu hỏi nhanh", "45 bài tự luận"):
            self.assertIn(token, desc)

    def test_sections_match_chapters(self):
        d = data()
        pack, course = d["pack"], d["course"]
        self.assertEqual(len(pack["sections"]), 8)
        romans = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
        for i, (section, chapter) in enumerate(zip(pack["sections"], course["chapters"])):
            self.assertEqual(section["id"], f"ch-{i + 1}")
            self.assertEqual(section["title"], f"{romans[i]}. {chapter['title']}")
            self.assertEqual(section["summary"], chapter["desc"])
            self.assertNotIn("project", section)

    def test_lessons_match_course_order(self):
        d = data()
        course, lessons = d["course"], d["lessons"]
        self.assertEqual(len(lessons), 48)
        self.assertEqual([l["id"] for l in lessons], [l["id"] for l in course["lessons"]])
        self.assertEqual([l["title"] for l in lessons], [l["title"] for l in course["lessons"]])
        self.assertEqual([len(s["lessons"]) for s in d["pack"]["sections"]], [5, 7, 7, 8, 6, 6, 5, 4])
        for lesson, source in zip(lessons, course["lessons"]):
            with self.subTest(lesson=lesson["id"]):
                self.assertRegex(lesson["id"], r"^[a-z0-9][a-z0-9-]{0,63}$")
                self.assertRegex(lesson["duration"], r"^\d+ phút$")
                self.assertTrue(5 <= int(lesson["duration"].split()[0]) <= 60)
                self.assertNotIn("videos", lesson)
                self.assertEqual(set(lesson), {"id", "title", "duration", "body", "resources", "practice"})
                self.assertEqual(lesson["title"], source["title"])

    def test_all_ids_unique(self):
        d = data()
        pack = d["pack"]
        ids = [s["id"] for s in pack["sections"]]
        for section in pack["sections"]:
            ids += [l["id"] for l in section["lessons"]]
            ids += [p["id"] for l in section["lessons"] for p in l["practice"]]
        self.assertEqual(len(ids), len(set(ids)), "section/lesson/practice ids must be unique across the pack")

    def test_question_counts(self):
        d = data()
        course = d["course"]
        kinds = {}
        for q in course["questions"]:
            kinds[q["kind"]] = kinds.get(q["kind"], 0) + 1
        self.assertEqual(kinds, {"choice": 336, "short": 99, "write": 45})
        self.assertEqual(len(course["lessons"]), 48)


# ---------------------------------------------------------------------------
# Lesson bodies
# ---------------------------------------------------------------------------


class LessonBodies(unittest.TestCase):
    def test_body_structure_and_order(self):
        d = data()
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                qs = d["qs_by_lesson"][lesson["id"]]
                short = [q for q in qs if q["kind"] == "short"]
                write = [q for q in qs if q["kind"] == "write"]
                source = d["source_by_id"][lesson["id"]]
                intro, sections = body_sections(lesson["body"])
                expected = ["Tổng hợp kiến thức", "Ví dụ có lời giải", "Chỗ dễ nhầm"]
                if source.get("figure"):
                    expected.append("Hình minh họa")
                if short:
                    expected.append("Hỏi nhanh")
                if write:
                    expected.append("Tự luận")
                expected.append("Nguồn tham khảo")
                self.assertEqual([title for title, _ in sections], expected)
                self.assertTrue(intro.startswith(f"Bài này gom các ý trọng tâm về **{lesson['title']}**"))
                self.assertEqual(lesson["body"].count("```") % 2, 0, "unbalanced code fence")
                self.assertNotRegex(lesson["body"], r"<[A-Za-z/!]", "body must stay Markdown, not raw HTML")

    def test_intro_counts(self):
        d = data()
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                qs = d["qs_by_lesson"][lesson["id"]]
                intro = body_sections(lesson["body"])[0]
                for key, value in _lesson_points(d, lesson):
                    self.assertIn(key, intro)
                for kind, label in (("short", "câu hỏi nhanh"), ("write", "bài tự luận"), ("choice", "câu trắc nghiệm")):
                    n = sum(1 for q in qs if q["kind"] == kind)
                    if n:
                        self.assertIn(f"{n} {label}", intro)

    def test_points_verbatim(self):
        d = data()
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                _, sections = body_sections(lesson["body"])
                content = dict(sections)["Tổng hợp kiến thức"]
                points = _lesson_points(d, lesson)
                self.assertEqual(content.count("- **"), len(points))
                for key, value in points:
                    self.assertIn(f"- **{key}** — {value}", content)

    def test_case_solution_trap_verbatim(self):
        d = data()
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                source = d["course"]["lessons"][d["lessons"].index(lesson)]
                _, sections = body_sections(lesson["body"])
                sec = dict(sections)
                example = sec["Ví dụ có lời giải"]
                example_flat = flat_text(example)
                self.assertIn(f"**Tình huống.** {source['case']}", example)
                self.assertIn("**Lời giải.**", example)
                for line in source["solution"].splitlines():
                    if line.strip():
                        self.assertIn(flat_line(line), example_flat, "solution line was altered")
                trap = source["trap"].replace("\n", "\n> ")
                self.assertIn(f"> **Dễ nhầm** · {trap}", sec["Chỗ dễ nhầm"])

    def test_code_is_fenced(self):
        d = data()
        # Lessons whose example is SQL/T-SQL; SQL must be highlighted in a sql fence.
        for lesson_id in ("ddl", "sqljoin", "subquery", "view", "procedures", "trigger"):
            with self.subTest(lesson=lesson_id):
                body = d["lesson_by_id"][lesson_id]["body"]
                self.assertIn("```sql\n", body)
        # Schema / algebra / Cypher examples use a plaintext fence.
        for lesson_id in ("mapping", "bridge", "algebra", "join", "graph"):
            with self.subTest(lesson=lesson_id):
                body = d["lesson_by_id"][lesson_id]["body"]
                self.assertIn("```plaintext\n", body)
        # Written SQL/T-SQL solutions are fenced too.
        for qid in ("sql-rewrite", "sql-group", "sql-division", "sql-table",
                    "ts-function", "ts-proc", "ts-trigger", "ts-limit"):
            with self.subTest(question=qid):
                q = d["q_by_id"][qid]
                body = d["lesson_by_id"][q["lesson"]]["body"]
                self.assertIn("```sql\n", body)

    def test_sql_solution_block_preserved(self):
        d = data()
        for lesson_id in ("ddl", "sqljoin", "subquery", "view"):
            with self.subTest(lesson=lesson_id):
                source = d["course"]["lessons"][d["lessons"].index(d["lesson_by_id"][lesson_id])]
                body = d["lesson_by_id"][lesson_id]["body"]
                # Find the sql fence that contains the solution's first line.
                first = source["solution"].splitlines()[0].strip()
                fence_start = body.index("```sql\n" + first)
                block = body[fence_start + len("```sql\n"):]
                block = block[:block.index("\n```")]
                block_lines = {ln.strip() for ln in block.splitlines() if ln.strip()}
                for line in source["solution"].splitlines():
                    if line.strip():
                        self.assertIn(line.strip(), block_lines)


def _lesson_points(d, lesson):
    return d["source_by_id"][lesson["id"]]["points"]


# ---------------------------------------------------------------------------
# Practice (choice questions)
# ---------------------------------------------------------------------------


class Practice(unittest.TestCase):
    def test_practice_matches_choice_questions(self):
        d = data()
        total = 0
        with_fig = 0
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                lesson_qs = d["qs_by_lesson"][lesson["id"]]
                expected = [q for q in lesson_qs if q["kind"] == "choice"]
                self.assertEqual([p["id"] for p in lesson["practice"]], [q["id"] for q in expected])
                for item, q in zip(lesson["practice"], expected):
                    total += 1
                    self.assertEqual(set(item), {"type", "id", "question", "options", "answer", "explanation"})
                    self.assertEqual(item["type"], "quiz")
                    self.assertEqual(item["id"], q["id"])
                    self.assertEqual(item["options"], q["options"], "options must be verbatim/shuffled as in course.json")
                    self.assertIsInstance(item["answer"], int)
                    self.assertEqual(item["answer"], q["answer"])
                    self.assertIn(item["answer"], range(len(item["options"])))
                    self.assertEqual(item["explanation"], q["why"])
                    expected_q = expected_prompt_md(q["prompt"])
                    if q.get("fig"):
                        with_fig += 1
                        expected_q += "\n\n" + expected_image_md(q["fig"])
                    self.assertEqual(item["question"], expected_q)
        self.assertEqual(total, 336)
        self.assertEqual(with_fig, 58)

    def test_short_and_written_are_not_practice(self):
        d = data()
        practice_ids = {p["id"] for l in d["lessons"] for p in l["practice"]}
        short_ids = {q["id"] for q in d["course"]["questions"] if q["kind"] == "short"}
        write_ids = {q["id"] for q in d["course"]["questions"] if q["kind"] == "write"}
        self.assertEqual(len(practice_ids), 336)
        self.assertFalse(practice_ids & short_ids)
        self.assertFalse(practice_ids & write_ids)

    def test_numeric_lessons_only_use_choice_for_practice(self):
        d = data()
        for lesson_id in ("blocks", "multilevel"):
            with self.subTest(lesson=lesson_id):
                expected = [q["id"] for q in d["qs_by_lesson"][lesson_id] if q["kind"] == "choice"]
                actual = [p["id"] for p in d["lesson_by_id"][lesson_id]["practice"]]
                self.assertEqual(actual, expected)
                self.assertTrue(any(q["kind"] == "short" for q in d["qs_by_lesson"][lesson_id]))

    def test_quiz_order_matches_course_questions(self):
        d = data()
        for lesson in d["lessons"]:
            in_course = [q["id"] for q in d["qs_by_lesson"][lesson["id"]] if q["kind"] == "choice"]
            self.assertEqual([p["id"] for p in lesson["practice"]], in_course)


# ---------------------------------------------------------------------------
# Short answers + written questions in the body
# ---------------------------------------------------------------------------


class BodyQA(unittest.TestCase):
    def test_short_questions_in_hoi_nhanh(self):
        d = data()
        seen = 0
        for lesson in d["lessons"]:
            short = [q for q in d["qs_by_lesson"][lesson["id"]] if q["kind"] == "short"]
            if not short:
                continue
            with self.subTest(lesson=lesson["id"]):
                _, sections = body_sections(lesson["body"])
                content = dict(sections)["Hỏi nhanh"]
                self.assertEqual(content.count("**Câu "), len(short))
                positions = []
                for i, q in enumerate(short, 1):
                    seen += 1
                    label = f"**Câu {i}.** {expected_prompt_md(q['prompt'])}"
                    self.assertIn(label, content)
                    positions.append(content.index(label))
                    self.assertIn(f"**Đáp án.** {' / '.join(q['accept'])}", content)
                    self.assertIn(f"**Vì sao.** {q['why']}", content)
                    if q.get("fig"):
                        self.assertIn(expected_image_md(q["fig"]), content)
                self.assertEqual(positions, sorted(positions))
        self.assertEqual(seen, 99)

    def test_written_questions_in_tu_luan(self):
        d = data()
        seen = 0
        for lesson in d["lessons"]:
            write = [q for q in d["qs_by_lesson"][lesson["id"]] if q["kind"] == "write"]
            if not write:
                continue
            with self.subTest(lesson=lesson["id"]):
                _, sections = body_sections(lesson["body"])
                content = dict(sections)["Tự luận"]
                content_flat = flat_text(content)
                self.assertEqual(content.count("### Tự luận "), len(write))
                self.assertEqual(content.count("**Gợi ý lời giải.**"), len(write))
                self.assertEqual(content.count("**Tiêu chí chấm.**"), len(write))
                positions = []
                for i, q in enumerate(write, 1):
                    seen += 1
                    heading = f"### Tự luận {i} · {q['title']}"
                    self.assertIn(heading, content)
                    positions.append(content.index(heading))
                    self.assertIn(f"*Dạng bài: {q['tag']}.*", content)
                    self.assertIn(f"**Đề bài.** {expected_prompt_md(q['prompt'])}", content)
                    if q.get("fig"):
                        self.assertIn(expected_image_md(q["fig"]), content)
                    for line in q["why"].splitlines():
                        if line.strip():
                            self.assertIn(flat_line(line), content_flat, "suggested solution line was altered")
                    for criterion in q["rubric"]:
                        self.assertIn(f"- {criterion}", content)
                self.assertEqual(positions, sorted(positions))
        self.assertEqual(seen, 45)

    def test_schema_sentence_is_split_from_explanation(self):
        """Schema definitions are fenced; trailing explanations stay prose."""
        d = data()

        def section(lesson_id, heading):
            return dict(body_sections(d["lesson_by_id"][lesson_id]["body"])[1])[heading]

        example = section("map-eer", "Ví dụ có lời giải")
        self.assertIn(
            "```plaintext\nPERSON(Pid, Name), STUDENT(Pid, Program), EMPLOYEE(Pid, Salary).\n```",
            example,
        )
        self.assertIn("\n\nHai Pid ở bảng con", example)

        bridge = section("bridge", "Ví dụ có lời giải")
        self.assertIn(
            "PREREQ(CourseNo, RequiredNo), PK(CourseNo, RequiredNo), cả hai FK đến COURSE.Number.\n```",
            bridge,
        )
        self.assertIn("\n\nCó thể thêm CHECK", bridge)

        weak = section("weak", "Tự luận")
        self.assertIn("FK MaDon → DON, FK MaSP NOT NULL → SP.\n```", weak)
        self.assertIn("\n\nNên kiểm tra SoLuong > 0.", weak)

        # A prose sentence that merely starts with an entity name stays prose.
        erd_club = section("cardinality", "Tự luận")
        self.assertIn(
            "SV(MaSV, HoTen) và CLB(MaCLB, Ten) có khóa lần lượt là MaSV và MaCLB.",
            erd_club,
        )
        self.assertNotIn("```plaintext\nSV(MaSV", erd_club)

    def test_written_questions_belong_to_right_lesson(self):
        d = data()
        for q in d["course"]["questions"]:
            if q["kind"] != "write":
                continue
            with self.subTest(question=q["id"]):
                body = d["lesson_by_id"][q["lesson"]]["body"]
                self.assertIn(q["title"], body)
                for other_id, other_lesson in d["lesson_by_id"].items():
                    if other_id != q["lesson"]:
                        self.assertNotIn(f"### Tự luận 1 · {q['title']}", other_lesson["body"])

    def test_short_question_prompts_appear_in_own_lesson(self):
        d = data()
        for q in d["course"]["questions"]:
            if q["kind"] != "short":
                continue
            with self.subTest(question=q["id"]):
                body = d["lesson_by_id"][q["lesson"]]["body"]
                _, sections = body_sections(body)
                content = dict(sections).get("Hỏi nhanh", "")
                self.assertIn(f"**Đáp án.** {' / '.join(q['accept'])}", content)
                self.assertIn(q["why"], content)


# ---------------------------------------------------------------------------
# Resources and references
# ---------------------------------------------------------------------------


class References(unittest.TestCase):
    def test_resources_are_lesson_refs(self):
        d = data()
        total = 0
        for lesson in d["lessons"]:
            source = d["course"]["lessons"][d["lessons"].index(lesson)]
            expected = []
            for ref in source["refs"]:
                doc, page = ref.split(":", 1)
                expected.append({
                    "title": f"{d['sources'][doc]['title']} · tr. {page}",
                    "url": f"{PDF_BASE}/pdf/{doc}#page={page}",
                })
            with self.subTest(lesson=lesson["id"]):
                self.assertEqual(lesson["resources"], expected)
                self.assertEqual(len(lesson["resources"]), len(source["refs"]))
                total += len(lesson["resources"])
        self.assertEqual(total, 146)

    def test_resource_urls_valid(self):
        d = data()
        sources = d["sources"]
        for lesson in d["lessons"]:
            for res in lesson["resources"]:
                with self.subTest(lesson=lesson["id"], url=res["url"]):
                    self.assertRegex(
                        res["url"],
                        r"^http://127\.0\.0\.1:2013/pdf/([A-Za-z0-9_-]+)#page=(\d+)$",
                    )
                    match = re.fullmatch(r"http://127\.0\.0\.1:2013/pdf/([A-Za-z0-9_-]+)#page=(\d+)", res["url"])
                    doc, page = match.group(1), int(match.group(2))
                    self.assertIn(doc, sources)
                    self.assertTrue(1 <= page <= sources[doc]["pages"], "page outside source")
                    self.assertEqual(res["title"], f"{sources[doc]['title']} · tr. {page}")

    def test_body_source_links_cover_every_ref(self):
        d = data()
        for lesson in d["lessons"]:
            lesson_qs = d["qs_by_lesson"][lesson["id"]]
            with self.subTest(lesson=lesson["id"]):
                _, sections = body_sections(lesson["body"])
                content = dict(sections)["Nguồn tham khảo"]
                source = d["source_by_id"][lesson["id"]]
                expected = expected_ref_links(source, lesson_qs, d["sources"])
                found = set()
                for line in content.strip().splitlines():
                    m = re.match(r"^- \*\*(.+?)\*\*: (.+)$", line)
                    self.assertIsNotNone(m, f"unexpected source line: {line!r}")
                    title, rest = m.groups()
                    pages = []
                    for page_s, doc, page in re.findall(
                            r"\[tr\. (\d+)\]\(/pdf/([A-Za-z0-9_-]+)#page=(\d+)\)", rest):
                        self.assertEqual(page_s, page)
                        self.assertEqual(title, d["sources"][doc]["title"])
                        self.assertTrue(1 <= int(page) <= d["sources"][doc]["pages"])
                        found.add((doc, page_s))
                        pages.append(int(page))
                    self.assertEqual(pages, sorted(pages), "page links should be sorted")
                self.assertEqual(found, expected)

    def test_all_body_pdf_links_valid(self):
        d = data()
        count = 0
        for lesson in d["lessons"]:
            for doc, page in re.findall(r"\]\(/pdf/([A-Za-z0-9_-]+)#page=(\d+)\)", lesson["body"]):
                count += 1
                self.assertIn(doc, d["sources"], f"{lesson['id']}: unknown source {doc}")
                self.assertTrue(1 <= int(page) <= d["sources"][doc]["pages"],
                                f"{lesson['id']}: page {page} outside {doc}")
        self.assertGreater(count, 300)


# ---------------------------------------------------------------------------
# Figures / media
# ---------------------------------------------------------------------------


class Media(unittest.TestCase):
    def test_expected_media_set(self):
        d = data()
        figs = d["fig_order"]
        self.assertEqual(len(figs), 28)
        custom = [f for f in figs if f in CUSTOM_CAPTIONS]
        labs = [f for f in figs if re.fullmatch(r"lab\d+", f)]
        pages = [f for f in figs if ":" in f]
        self.assertEqual(sorted(custom), ["bt", "grant", "graph"])
        self.assertEqual(sorted(labs), sorted(f"lab{i}" for i in range(1, 11)))
        self.assertEqual(len(pages), 15)
        expected_files = {expected_figure_file(f) for f in figs}
        actual_files = {p.name for p in MEDIA_DIR.iterdir() if p.is_file()}
        self.assertEqual(actual_files, expected_files, "media folder should contain exactly the figures in use")
        media_root = WEB / "learnpack" / "media"
        self.assertEqual([p.name for p in media_root.iterdir()], ["figures"],
                         "web/learnpack/media should only hold figures/")

    def test_media_files_are_valid(self):
        d = data()
        total = 0
        for fig in d["fig_order"]:
            path = MEDIA_DIR / expected_figure_file(fig)
            with self.subTest(figure=fig):
                self.assertTrue(path.is_file(), f"missing {path}")
                raw = path.read_bytes()
                total += len(raw)
                self.assertGreater(len(raw), 500)
                if path.suffix == ".webp":
                    self.assertEqual(raw[:4], b"RIFF")
                    self.assertEqual(raw[8:12], b"WEBP")
                    self.assertLess(len(raw), 400_000)
                else:
                    root = ET.fromstring(raw.decode("utf-8"))
                    self.assertTrue(root.tag.endswith("svg"))
                    self.assertEqual(root.attrib.get("viewBox"), "0 0 620 216")
                    self.assertIn("aria-label", root.attrib)
                    if fig == "bt":
                        self.assertIn("L1", raw.decode("utf-8"))
                    elif fig == "grant":
                        self.assertIn("WITH GRANT OPTION", raw.decode("utf-8"))
                    elif fig == "graph":
                        self.assertIn("HOC", raw.decode("utf-8"))
        self.assertGreater(total, 500_000)
        self.assertLess(total, 4_000_000)

    def test_every_figure_is_embedded_and_referenced(self):
        d = data()
        body_text = "\n".join(l["body"] for l in d["lessons"])
        quiz_text = "\n".join(p["question"] for l in d["lessons"] for p in l["practice"])
        all_text = body_text + "\n" + quiz_text
        linked = set(re.findall(r"!\[[^\]]*\]\((/learnpack/media/figures/[^)]+)\)", all_text))
        expected = {f"/learnpack/media/figures/{expected_figure_file(f)}" for f in d["fig_order"]}
        self.assertEqual(linked, expected)
        for url in linked:
            self.assertTrue((WEB / url.lstrip("/")).is_file(), f"broken image link {url}")
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                source = d["course"]["lessons"][d["lessons"].index(lesson)]
                if source.get("figure"):
                    text = lesson["body"]
                    _, sections = body_sections(text)
                    content = dict(sections)["Hình minh họa"]
                    self.assertIn(expected_image_md(source["figure"]), content)
                    cap = expected_caption(source["figure"])
                    if source["figure"] in CUSTOM_CAPTIONS:
                        self.assertIn(f"*{cap}*", content)
                    else:
                        if source["figure"].startswith("lab"):
                            doc, page = "lab", d["crops"][source["figure"]][0]
                        else:
                            doc, page = source["figure"].split(":", 1)
                            page = int(page)
                        self.assertIn(f"*{cap}* — [Mở PDF trang {page}](/pdf/{doc}#page={page})", content)
                else:
                    self.assertNotIn("## Hình minh họa", lesson["body"])

    def test_lesson_and_question_figure_counts(self):
        d = data()
        course = d["course"]
        self.assertEqual(sum(1 for l in course["lessons"] if l.get("figure")), 19)
        self.assertEqual(sum(1 for q in course["questions"] if q["kind"] == "choice" and q.get("fig")), 58)
        self.assertEqual(sum(1 for q in course["questions"] if q["kind"] == "short" and q.get("fig")), 13)
        self.assertEqual(sum(1 for q in course["questions"] if q["kind"] == "write" and q.get("fig")), 8)
        lesson_fig_count = sum(1 for l in d["lessons"] if "## Hình minh họa" in l["body"])
        quiz_fig_count = sum(1 for l in d["lessons"] for p in l["practice"] if "![" in p["question"])
        self.assertEqual(lesson_fig_count, 19)
        self.assertEqual(quiz_fig_count, 58)
        # Short + written Q&A figures live in the body, next to their question.
        for q in course["questions"]:
            if q["kind"] in ("short", "write") and q.get("fig"):
                with self.subTest(question=q["id"]):
                    body = d["lesson_by_id"][q["lesson"]]["body"]
                    self.assertIn(expected_image_md(q["fig"]), body)

    def test_no_remote_or_missing_image_links(self):
        d = data()
        all_text = "\n".join(l["body"] for l in d["lessons"])
        all_text += "\n" + "\n".join(p["question"] for l in d["lessons"] for p in l["practice"])
        for url in re.findall(r"!\[[^\]]*\]\(([^)]+)\)", all_text):
            self.assertTrue(url.startswith("/learnpack/media/figures/"), f"unexpected image URL {url}")
            self.assertTrue((WEB / url.lstrip("/")).is_file(), f"missing image {url}")
        self.assertNotRegex(all_text, r"!\[[^\]]*\]\(https?://")


# ---------------------------------------------------------------------------
# Index, exports, generator
# ---------------------------------------------------------------------------


class Exports(unittest.TestCase):
    def test_index(self):
        d = data()
        self.assertIsInstance(d["index"], list)
        ids = [entry["id"] for entry in d["index"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(set(ids), {p.parent.name for p in WEB.parent.glob("subjects/*/subject.json")})
        summary = next(item for item in d["index"] if item["id"] == PACK_ID)
        self.assertEqual(set(summary), {"id", "title", "description", "accent", "total", "cover"})
        self.assertEqual(summary["id"], PACK_ID)
        self.assertEqual(summary["title"], PACK_TITLE)
        self.assertEqual(summary["description"], d["pack"]["description"])
        self.assertEqual(summary["accent"], ACCENT)
        self.assertEqual(summary["total"], 48)
        self.assertIsNone(summary["cover"])

    def test_single_file_export(self):
        d = data()
        self.assertTrue(EXPORT_PATH.is_file())
        exported = _load_json(EXPORT_PATH)
        self.assertEqual(exported, d["pack"])
        self.assertEqual(exported["_bundle"], 1)
        self.assertEqual(EXPORT_PATH.read_bytes(), PACK_PATH.read_bytes())

    def test_zip_export(self):
        d = data()
        self.assertTrue(ZIP_PATH.is_file())
        with zipfile.ZipFile(ZIP_PATH) as zf:
            names = zf.namelist()
            self.assertIn("co2013/course.json", names)
            self.assertIn("co2013/README.txt", names)
            self.assertTrue(all(n.startswith("co2013/") for n in names))
            self.assertNotIn("..", "\n".join(names))
            packed = json.loads(zf.read("co2013/course.json").decode("utf-8"))
            self.assertEqual(packed, d["pack"])
            media = sorted(n for n in names if n.startswith("co2013/media/figures/"))
            expected = sorted(
                f"co2013/media/figures/{expected_figure_file(f)}" for f in d["fig_order"])
            self.assertEqual(media, expected)
            for name in media:
                on_disk = MEDIA_DIR / name.rsplit("/", 1)[1]
                self.assertEqual(zf.read(name), on_disk.read_bytes())
            readme = zf.read("co2013/README.txt").decode("utf-8")
            self.assertIn("CO2013", readme)
            self.assertIn("learnpack_pack.py", readme)

    def test_pack_size_is_reasonable(self):
        d = data()
        size = PACK_PATH.stat().st_size
        self.assertGreater(size, 150_000)
        self.assertLess(size, 1_500_000)
        self.assertLess(INDEX_PATH.stat().st_size, 2_000)
        self.assertGreater(ZIP_PATH.stat().st_size, 500_000)
        self.assertLess(ZIP_PATH.stat().st_size, 4_000_000)
        self.assertLess(sum(p.stat().st_size for p in MEDIA_DIR.iterdir() if p.is_file()), 4_000_000)

    def test_generator_is_reproducible_source(self):
        self.assertTrue(GENERATOR.is_file())
        compile(GENERATOR.read_text(encoding="utf-8"), str(GENERATOR), "exec")
        src = GENERATOR.read_text(encoding="utf-8")
        self.assertIn("tools/learnpack_pack.py", src)
        self.assertIn("web/learnpack/packs/co2013.json", src)


# ---------------------------------------------------------------------------
# Upstream LearnPack validator
# ---------------------------------------------------------------------------


@unittest.skipUnless(UPSTREAM is not None, "upstream LearnPack validator not available")
class UpstreamValidator(unittest.TestCase):
    def test_upstream_validate(self):
        with tempfile.TemporaryDirectory(prefix="co2013-validate-") as tmp:
            pack_dir = Path(tmp)
            (pack_dir / "course.json").write_bytes(PACK_PATH.read_bytes())
            env = os.environ.copy()
            env["PYTHONUTF8"] = "1"
            proc = subprocess.run(
                [sys.executable, "-B", "server.py", "validate", str(pack_dir)],
                cwd=str(UPSTREAM), capture_output=True, text=True,
                encoding="utf-8", errors="replace", env=env, timeout=120,
            )
            self.assertEqual(proc.returncode, 0, f"validator failed:\n{proc.stdout}\n{proc.stderr}")
            self.assertIn("48 lessons, 0 failing practice item(s)", proc.stdout)
            self.assertNotIn("✗", proc.stdout + proc.stderr)


if __name__ == "__main__":
    unittest.main()
