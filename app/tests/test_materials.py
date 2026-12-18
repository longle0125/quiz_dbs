"""Check the readable exam/quiz copies and docs/LIBRARY.md against app/library."""
from pathlib import Path
import hashlib
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent
sys.path.insert(0, str(ROOT / "tools"))
import export_materials as em


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class Materials(unittest.TestCase):
    def test_selected_exam_copies_match_library(self):
        self.assertEqual(len(em.EXAM_COPIES), 10)
        for key, name in em.EXAM_COPIES:
            with self.subTest(key=key):
                copy = BASE / "slides" / "exams" / name
                self.assertTrue(copy.is_file(), copy)
                self.assertEqual(sha(copy), sha(ROOT / "library" / f"{key}.pdf"))

    def test_selected_quiz_copies_match_library(self):
        self.assertEqual(len(em.QUIZ_COPIES), 18)
        for key, name in em.QUIZ_COPIES:
            with self.subTest(key=key):
                copy = BASE / "slides" / "quizzes" / name
                self.assertTrue(copy.is_file(), copy)
                self.assertEqual(sha(copy), sha(ROOT / "library" / f"{key}.pdf"))

    def test_supplementary_exams_and_solutions(self):
        extra = BASE / "slides" / "exams" / "bo-sung"
        pdfs = sorted(p.name for p in extra.glob("*.pdf"))
        docx = sorted(p.name for p in (extra / "loi-giai-tham-khao").glob("*.docx"))
        self.assertEqual(len(pdfs), 2, pdfs)
        self.assertEqual(len(docx), 5, docx)
        self.assertIn("No-Key-dbs-final142.pdf", pdfs)
        self.assertIn("With-Keys-Final-Exam-100-Answer-BKeL.pdf", pdfs)
        self.assertTrue(any("211" in name for name in docx))

    def test_supplementary_quizzes(self):
        extra = BASE / "slides" / "quizzes" / "bo-sung"
        pdfs = sorted(p.name for p in extra.glob("*.pdf"))
        self.assertEqual(len(pdfs), 7, pdfs)
        self.assertTrue(any("Le-Thi-Bao-Thu" in name for name in pdfs))
        self.assertTrue(any("Tran-Thi-Que-Nguyet" in name for name in pdfs))

    def test_catalog_covers_all_76_documents(self):
        self.assertEqual(len(em.SOURCES), 76)
        catalog = (BASE / "docs" / "LIBRARY.md").read_text(encoding="utf8")
        for key, source in em.SOURCES.items():
            with self.subTest(key=key):
                self.assertIn(source["title"], catalog)
                self.assertIn(em.source_short(source["source"]), catalog)
        self.assertIn("## Đề thi các kỳ", catalog)
        self.assertIn("## Quiz cũ", catalog)
        self.assertIn("Bổ sung", catalog)

    def test_readmes_exist(self):
        for rel in ("slides/README.md", "slides/exams/README.md", "slides/quizzes/README.md"):
            with self.subTest(rel=rel):
                text = (BASE / rel).read_text(encoding="utf8")
                self.assertIn("CO2013", text)
                self.assertIn("docs/LIBRARY.md", text)


if __name__ == "__main__":
    unittest.main()
