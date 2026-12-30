"""Synthetic patches exercise extraction independently of the commit subject."""

import io
import unittest
from unittest.mock import patch

from origin_history import previous_notes
from origin_summary import analyze, combine, patches


def note(body, path="diary418.js"):
    return combine(analyze(path, ("--- a/code\n+++ b/code\n@@ -1 +1 @@\n" + body).encode()))


class OriginSummaryTests(unittest.TestCase):
    def test_same_path_different_actions(self):
        label = note("-label = '前の日時';\n+label = '選択した日';")
        self.assertIn("前の日時", label)
        self.assertIn("選択した日", label)
        self.assertIn("日記", label)
        self.assertIn("14pxから18px", note("-p {font-size:14px;}\n+p {font-size:18px;}"))
        self.assertIn("有限", note("+if (!Number.isFinite(value)) return;"))
        self.assertIn("削除", note("-function renderDiary() {}"))
        self.assertIn("書式", note("-const n=1;\n+const n = 1;"))

    def test_record_identity_and_privacy(self):
        change = note(
            "-RIV.08,代表貯水率,RIV,x,y,z\n+RIV.08,日吉ダム貯水率,RIV,x,y,z", "world502_ledger.csv"
        )
        self.assertIn("代表貯水率", change)
        self.assertIn("日吉ダム貯水率", change)
        self.assertNotIn("架空の認証情報", note("+const password = '架空の認証情報';"))
        self.assertIn("画像", combine(analyze("photo.png", b"Binary files differ")))
        self.assertIn("違いはありません", combine([]))

    def test_empty_patch_and_multiple_files(self):
        stream = io.BytesIO(
            b"@a\n@b\ndiff --git a/a b/a\n@@ -1 +1 @@\n-x\n+y\ndiff --git a/b b/b\n+z\n"
        )
        self.assertEqual(
            [(sha, path) for sha, path, _ in patches(stream)],
            [("a", None), ("b", None), ("b", "a"), ("b", "b")],
        )

    @patch("origin_history.subprocess.run")
    def test_cache_rebuild(self, run):
        run.return_value.returncode = 0
        run.return_value.stdout = (
            b'{"summaryVersion":"v1","days":[["date",[["sha","title",false,"saved"]]]]}'
        )
        self.assertEqual(previous_notes("v1"), {"sha": "saved"})
        self.assertEqual(previous_notes("v2"), {})
        run.return_value.stdout = b"{}"
        self.assertEqual(previous_notes("v1"), {})

    def test_long_inline_and_catalog(self):
        padding = " " * 5000
        html = note(f"-{padding}<h2>古い題名</h2>\n+{padding}<h2>新しい題名</h2>", "index.html")
        self.assertIn("古い題名", html)
        self.assertIn("新しい題名", html)
        self.assertIn(
            "3分の1",
            note("+if (missed.has(event.date)) interval = Math.max(1, Math.round(interval / 3));"),
        )

    def test_second_sentence(self):
        summary = note("-<p>案内です。前の日です。</p>\n+<p>案内です。翌日です。</p>", "index.html")
        self.assertIn("翌日", summary)
        self.assertNotIn("案内です", summary)

    def test_focus_on_behavior(self):
        patch_body = b"--- a/view\n+++ b/view\n@@ -1 +1 @@\n-width: 7%;\n+width: 9%;"
        style = analyze("screen.css", patch_body)
        self.assertEqual(combine(style).count("9%"), 1)
        logic = analyze(
            "ui.js",
            b"--- a/ui\n+++ b/ui\n@@ -0,0 +1,2 @@\n+function renderQuiz() {}\n+renderQuiz();",
        )
        text = combine(sorted(style + logic, key=lambda t: -t[0]))
        self.assertIn("一問一答", text)
        self.assertNotIn("9%", text)

    def test_examples_are_not_product_changes(self):
        sample = b"--- a/a\n+++ b/a\n@@ -0,0 +1,2 @@\n+function wander(a) {drawAnimal(a);}\n+const visitors = [];"
        for path in ("scripts/origin_summary.py", "scripts/test_origin_summary.py", "other.py"):
            self.assertNotIn("島を訪れる", combine(analyze(path, sample)))
        self.assertIn("島を訪れる", combine(analyze("frontend/study/grove-scene.mjs", sample)))
        rules = b"--- a/a\n+++ b/a\n@@ -0,0 +1,2 @@\n+def feature_changes(added):\n+        unique.setdefault(key, fact)"
        self.assertIn("重複", combine(analyze("scripts/origin_summary.py", rules)))
