"""Synthetic fixtures for the read-only Python structure audit."""

import unittest

from scripts.python_structure_audit import analyze, selected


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
