import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/doc_contract_inventory.py"
SPEC = importlib.util.spec_from_file_location("inventory", SCRIPT)
M = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(M)


class InventoryTests(unittest.TestCase):
    def test_sql(self):
        self.assertEqual(
            M.scan(
                "x.sql",
                "-- create table fake(a int);\nCREATE TABLE IF NOT EXISTS public.x(a int);\nCREATE OR REPLACE FUNCTION\n public.f(p int) returns int",
            ),
            [
                {"kind": "table", "name": "public.x", "line": 2},
                {"kind": "rpc", "name": "public.f", "line": 3},
            ],
        )

    def test_literal(self):
        self.assertEqual(
            M.scan("x.js", "'/v1/status'\n'rpc/world500_ingest'"),
            [
                {"kind": "literal", "name": "/v1/status", "line": 1},
                {"kind": "literal", "name": "rpc/world500_ingest", "line": 2},
            ],
        )

    def test_dynamic(self):
        for s in ("'/rest/v1/' + table", "'/rest/v1/a?user_id=eq.' + id"):
            self.assertEqual(M.scan("x.js", s)[0]["kind"], "dynamic")

    def test_no_declaration(self):
        self.assertEqual(M.scan("x.sql", "-- create table x(a int)"), [])

    def test_compare(self):
        def snap(blob, rows):
            return {"files": [{"path": "a", "blob": blob, "rows": rows}]}

        def row(name, line=1):
            return dict(kind="table", name=name, line=line)

        cases = [
            ([], [row("a")], "added"),
            ([row("a")], [], "removed"),
            ([row("a")], [row("a", 2)], "line_moved"),
            ([row("a")], [row("a"), row("a", 2)], "count_changed"),
        ]
        for x, y, status in cases:
            with self.subTest(status=status):
                self.assertEqual(
                    M.compare(snap("x", x), snap("y", y))[0]["changes"][0]["status"], status
                )
        self.assertEqual(
            M.compare(snap("x", []), snap("y", []))[0]["status"], "source_changed_review"
        )
        self.assertEqual(M.compare(snap("x", []), snap("x", []))[0]["status"], "unchanged")
        self.assertEqual(M.compare(snap(None, []), snap("y", []))[0]["status"], "unknown")

    def test_markdown(self):
        s = {
            "commit": "abc",
            "files": [
                {
                    "path": "a",
                    "scope": "fixture",
                    "blob": "x",
                    "rows": [{"kind": "literal", "name": "a|b", "line": 1}],
                }
            ],
        }
        out = M.markdown(s, "https://github.com/test/repo")
        self.assertIn(r"a\|b", out)
        self.assertIn("/blob/abc/a#L1", out)
        self.assertEqual(out, M.markdown(s, "https://github.com/test/repo"))

    def test_git_cli(self):
        with tempfile.TemporaryDirectory() as root:

            def git(*args):
                return (
                    subprocess.check_output(["git", "-C", root, *args], stderr=subprocess.DEVNULL)
                    .decode()
                    .strip()
                )

            git("init", "-q")
            git("config", "user.email", "fixture@example.invalid")
            git("config", "user.name", "Fixture")
            for path in M.PATHS:
                p = Path(root, path)
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(
                    "create table x(a int);\n" if path.endswith(".sql") else "'/v1/status'\n"
                )
            git("add", ".")
            git("commit", "-qm", "base")
            base = git("rev-parse", "HEAD")
            Path(root, "cloud.js").write_text("\n'/v1/status'\n")
            git("commit", "-qam", "move")
            head = git("rev-parse", "HEAD")
            proc = subprocess.run(
                ["python", str(SCRIPT), "--root", root, "--base", base],
                capture_output=True,
                text=True,
            )
            self.assertEqual(proc.returncode, 0, proc.stderr)
            data = json.loads(proc.stdout)
            self.assertEqual(data["head"], head)
            self.assertEqual(data["files"][0]["changes"][0]["status"], "line_moved")
            # Dirty working tree must not affect immutable snapshot.
            Path(root, "cloud.js").write_text("'/v1/grade'\n")
            self.assertEqual(M.snapshot(root, head)["files"][0]["rows"][0]["name"], "/v1/status")
            git("rm", "-f", "cloud.js")
            git("commit", "-qm", "remove file")
            proc = subprocess.run(
                ["python", str(SCRIPT), "--root", root, "--base", head],
                capture_output=True,
                text=True,
            )
            self.assertEqual(proc.returncode, 2)
            self.assertEqual(json.loads(proc.stdout)["files"][0]["status"], "unknown")


if __name__ == "__main__":
    unittest.main()
