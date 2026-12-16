"""Run from slides with python -B -m unittest discover -s qtm/tests -v."""
import http.client
import json
import re
import sys
import threading
import unittest
import zipfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from server import Handler, Server, WEB, PDFS, ADDONS
from exercises import EXERCISES


def read(name):
    return json.loads((WEB / name).read_text(encoding="utf-8"))


def practice(course):
    return [p for section in course["sections"] for lesson in section["lessons"]
            for p in lesson["practice"]]


class Course(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.course = read("course.json")
        cls.s = read("sources.json")
        cls.meta = read("study.json")
        cls.lessons = [l for s in cls.course["sections"] for l in s["lessons"]]
        cls.questions = [p for p in practice(cls.course) if p["type"] == "quiz"]

    def test_chapters_and_lessons(self):
        self.assertEqual(len(self.course["sections"]), 9)
        self.assertEqual(len(self.lessons), 65)
        self.assertEqual({l["id"] for l in self.lessons}, set(self.meta))
        self.assertEqual(sum(len(d["terms"]) for d in self.meta.values()), 314)
        self.assertEqual(sum(len(d["applied"]) for d in self.meta.values()), 93)
        coverage = defaultdict(set)
        for chapter in self.course["sections"]:
            key = chapter["title"].split(".")[0]
            for l in chapter["lessons"]:
                detail = self.meta[l["id"]]
                self.assertEqual(detail["refs"][0][0].split(".")[0], key)
                self.assertTrue(all(detail[k] for k in ("case", "answer", "warn", "lead", "terms")))
                self.assertTrue(all(detail["terms"][detail["essential"]]))
                quizzes = {p["id"] for p in l["practice"] if p["type"] == "quiz"}
                self.assertGreaterEqual(len(quizzes), 3)
                self.assertLessEqual(set(detail["applied"]), quizzes)
                for src, a, b in detail["refs"]:
                    self.assertTrue(1 <= a <= b <= self.s[src]["pages"])
                    coverage[src].update(range(a, b + 1))
        for src, doc in self.s.items():
            if src in ("sy", "0"):
                continue
            if "toc" in doc:
                self.assertTrue(coverage[src])
            else:
                self.assertEqual(coverage[src], set(range(1, doc["pages"] + 1)))
        self.assertEqual(sum(len(v) for k, v in coverage.items() if "toc" not in self.s[k]), 550)

    def test_slides_and_syllabus(self):
        slides = {f"{k}-{n}" for k, d in self.s.items() if "toc" not in d
                  for n in range(1, d["pages"] + 1)}
        self.assertEqual(len(slides), 566)
        index = read("slide-index.json")
        self.assertEqual(set(index), slides)
        for key in slides:
            self.assertTrue(index[key])
            with (WEB / "slides" / (key + ".webp")).open("rb") as stream:
                header = stream.read(12)
                self.assertEqual(header[:4] + header[8:], b"RIFFWEBP", key)

    def test_books(self):
        index = read("book-index.json")
        self.assertEqual(set(index), {"cc1", "cc2", "tan", "man", "py"})
        self.assertEqual(sum(self.s[k]["pages"] for k in index), 3656)
        self.assertEqual(sum(self.s[k]["indexed"] for k in index), 3652)
        for key, words in index.items():
            doc = self.s[key]
            self.assertTrue(doc["toc"])
            self.assertTrue(all(1 <= p <= doc["pages"] and title and lv > 0 for lv, title, p in doc["toc"]))
            pages = {p for lst in words.values() for p in lst}
            self.assertLessEqual(pages, set(range(1, doc["pages"] + 1)))
            self.assertEqual(len(pages), doc["indexed"], key)
        self.assertIn("getbulk", index["man"])

    def test_questions_and_exports(self):
        rows = self.questions
        self.assertEqual(len(rows), 360)
        self.assertEqual(len({q["question"].strip().casefold() for q in rows}), 360)
        self.assertEqual(len({q["id"] for q in rows}), 360)
        bank = read("one-file.json")["questions"]
        other = read("quiz-app.json")["questions"]
        self.assertEqual(len(bank), len(rows))
        self.assertEqual(len(other), len(rows))
        for q, a, b in zip(rows, bank, other):
            self.assertTrue(q["explanation"] and 0 <= q["answer"] < 4)
            self.assertEqual(len(set(q["options"])), 4)
            self.assertTrue(all(x.strip() for x in q["options"]))
            self.assertEqual((a["text"], a["answers"], a["correct"]),
                             (q["question"], q["options"], [q["answer"]+1]))
            self.assertEqual((b["question"], b["options"], b["correctAnswer"], b["explanation"]),
                             (q["question"], q["options"], q["answer"], q["explanation"]))
        self.assertEqual(len(read("quizdown.json")), 9)
        self.assertEqual(sum(d.count("1. [x] ") for d in read("quizdown.json")), 360)
        self.assertEqual((WEB / "co3151-one-file.html").read_bytes(),
                         (ROOT / "addons/one-file/index.html").read_bytes())
        with zipfile.ZipFile(WEB / "co3151-learnpack.zip") as z:
            self.assertEqual(json.loads(z.read("co3151/course.json")), self.course)
        for f in (WEB / "co3151.learnpack.json", ROOT / "addons/learnpack/packs/co3151.json"):
            self.assertEqual(practice(json.loads(f.read_text(encoding="utf-8"))), practice(self.course))

    def test_offline_apps(self):
        self.assertEqual(len(ADDONS), 5)
        for key in ADDONS:
            folder = ROOT / "quizdown" if key == "quizdown" else ROOT / "addons" / key
            self.assertTrue((folder / "LICENSE.txt").is_file(), key)
            html = (folder / "index.html").read_text(encoding="utf-8")
            assets = re.findall(r'<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"', html)
            for asset in assets:
                if asset.startswith("data:"):
                    continue
                self.assertNotIn("://", asset)
                self.assertTrue((folder / asset.lstrip("/").split("?")[0]).is_file(), asset)
        self.assertTrue((ROOT / "quizdown/quizdown.js").is_file())
        self.assertGreater((ROOT / "addons/learnpack/python/pyodide.asm.wasm").stat().st_size, 1_000_000)
        self.assertEqual((ROOT / "addons/learnpack/bridge.js").read_bytes(),
                         (ROOT / "integration_files/bridge.js").read_bytes())


class LocalServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(("127.0.0.1", 0), Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.port = cls.server.server_port
        cls.origin = f"http://127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=3)

    def call(self, uri, method="GET", body=None, **headers):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=6)
        try:
            conn.request(method, uri, body=body, headers=headers)
            r = conn.getresponse()
            return r.status, r.headers, r.read()
        finally:
            conn.close()

    def test_originals_and_ranges(self):
        status, _, body = self.call("/api/status")
        self.assertEqual(status, 200)
        self.assertEqual(set(json.loads(body)["pdfs"]), set(PDFS))
        self.assertEqual(len(PDFS), 21)
        for key, f in PDFS.items():
            with self.subTest(key=key):
                url = "/pdf/" + key
                size = f.stat().st_size
                status, h, buf = self.call(url, Range="bytes=0-3")
                self.assertEqual((status, buf), (206, b"%PDF"))
                self.assertEqual(h["Content-Range"], f"bytes 0-3/{size}")
                self.assertEqual(h["Content-Type"], "application/pdf")
                status, h, buf = self.call(url, method="HEAD")
                self.assertEqual((status, h["Content-Length"], buf), (200, str(size), b""))
                status, _, buf = self.call(url, Range="bytes=-17")
                with f.open("rb") as stream:
                    stream.seek(-17, 2)
                    self.assertEqual((status, buf), (206, stream.read()))
                self.assertEqual(self.call(url, Range=f"bytes={size}-")[0], 416)

    def test_public_files(self):
        status, h, buf = self.call("/")
        self.assertEqual(status, 200)
        self.assertIn(b"CO3151", buf)
        self.assertIn("script-src 'self'", h["Content-Security-Policy"])
        self.assertEqual(self.call("/", **{"If-None-Match": h["ETag"]})[0], 304)
        self.assertEqual(self.call("/book-index.json", method="HEAD")[0], 200)
        self.assertEqual(self.call("/server.py")[0], 404)
        self.assertEqual(self.call("/", Host="other.invalid")[0], 403)
        self.assertIn("attachment", self.call("/co3151-one-file.html", method="HEAD")[1]["Content-Disposition"])

    def check(self, payload, origin=None):
        status, _, buf = self.call("/api/check", method="POST", body=json.dumps(payload).encode(),
                                   Origin=origin or self.origin, **{"Content-Type":"application/json"})
        return status, json.loads(buf) if status in (200, 400) else None

    def test_fallback_python(self):
        self.assertEqual(len(EXERCISES), 18)
        count = 0
        for name, lab in EXERCISES.items():
            obj = dict(name=name, code=lab["item"]["solution"], full=True)
            status, result = self.check(obj)
            self.assertEqual(status, 200, result)
            self.assertTrue(result["passed"], name)
            count += len(result["results"])
            status, preview = self.check({**obj, "full": False})
            self.assertEqual(len(preview["results"]), 1)
            self.assertFalse(preview["passed"])
        self.assertEqual(count, 70)

    def test_invalid_code(self):
        self.assertEqual(self.check({}, origin="http://other.invalid")[0], 403)
        self.assertEqual(self.check({"name":"charge", "code":"def charge("})[0], 400)
        self.assertEqual(self.check({"name":"charge", "code":" " * 4100})[0], 400)
        self.assertEqual(self.check({"name":"unknown", "code":""})[0], 400)


if __name__ == "__main__":
    unittest.main()
