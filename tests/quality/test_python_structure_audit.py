"""Synthetic fixtures for the read-only Python structure audit."""

import unittest

from scripts.python_structure_audit import analyze, entrypoint_evidence, selected, snapshot


class StructureAuditTests(unittest.TestCase):
    def test_local_and_relative_import_cycles(self):
        report = analyze(
            {
                "world_backend/a.py": "import b\n",
                "world_backend/b.py": "from . import a\n",
                "world_backend/c.py": "import json\n",
                "world_backend/pkg/__init__.py": "from . import helper\n",
                "world_backend/pkg/helper.py": "import os\n",
            }
        )
        self.assertEqual(report["possible_cycles"], [["world_backend/a.py", "world_backend/b.py"]])
        self.assertEqual(
            report["import_candidates"]["world_backend/pkg/__init__.py"],
            ["world_backend/pkg/helper.py"],
        )
        self.assertIn("world_backend/c.py", report["no_inbound_static_import"])

    def test_duplicate_bodies_and_small_functions(self):
        body = (
            "    total = 0\n"
            "    for value in values:\n"
            "        if value > 0:\n"
            "            total += value * value\n"
            "        else:\n"
            "            total -= value\n"
            "    return total\n"
        )
        report = analyze(
            {
                "scripts/a.py": "def one(values):\n" + body + "def tiny():\n    return 1\n",
                "scripts/b.py": "def two(values):\n" + body + "def tiny():\n    return 1\n",
            }
        )
        self.assertEqual(len(report["duplicate_body_candidates"]), 1)
        self.assertEqual(
            [item["function"] for item in report["duplicate_body_candidates"][0]],
            ["one", "two"],
        )

    def test_entrypoint_evidence_is_not_execution(self):
        sources = {
            "world_backend/a.py": 'if __name__ == "__main__":\n    pass\n',
            "scripts/b.py": "pass\n",
            "scripts/pkg/b.py": "pass\n",
        }
        references = {
            ".github/workflows/example.yml": "# python world_backend/a.py\n# b.py\n",
            "world_backend/collector_registry.json": '{"adapter": "a.py"}',
            "scripts/run.sh": "python scripts/b.py\npython a.py.bak\n",
            "docs/notes.md": "a.py",
        }
        evidence = entrypoint_evidence(sources, references, sources)
        by_path = {item["path"]: item for item in evidence}
        first = by_path["world_backend/a.py"]
        self.assertTrue(first["main_guard"])
        self.assertEqual(
            [(hit["kind"], hit["match"]) for hit in first["literal_references"]],
            [("workflow", "path"), ("collector_registry", "unique_basename")],
        )
        self.assertEqual(len(by_path["scripts/b.py"]["literal_references"]), 1)
        self.assertEqual(by_path["scripts/pkg/b.py"]["literal_references"], [])

    def test_repository_has_no_static_cycle_candidates(self):
        report = snapshot("HEAD")
        self.assertGreater(report["module_count"], 0)
        self.assertEqual(report["possible_cycles"], [], "Review new static import cycles")

    def test_scope(self):
        self.assertTrue(selected("world_backend/nexus_core.py"))
        self.assertFalse(selected("world_backend/test_nexus_core.py"))
        self.assertFalse(selected("tests/quality/test_python_structure_audit.py"))
        self.assertFalse(selected("assets/vendor/file.py"))

    def test_invalid_source_fails_instead_of_hiding_it(self):
        with self.assertRaises(SyntaxError):
            analyze({"scripts/bad.py": "def broken(:"})


if __name__ == "__main__":
    unittest.main()
