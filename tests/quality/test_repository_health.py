"""Synthetic, offline checks of the repository health report."""

import unittest

from scripts.repository_health import compare, parse_tree, summarize


class RepositoryHealthTests(unittest.TestCase):
    def test_tree_parser_excludes_symlinks_and_submodules(self):
        raw = b"100644 blob abc 12\tfile.js\0"
        raw += b"120000 blob def 5\tlink\0"
        raw += b"160000 commit xyz -\tmodule\0"
        self.assertEqual(parse_tree(raw), {"file.js": 12})

    def test_snapshot_keeps_generated_and_unverified_separate(self):
        files = {
            "world500.js": 500,
            "frontend/world/world.template.js": 200,
            "assets/vendor/example.js": 300,
            "tests/frontend/example.test.cjs": 10,
            "world_backend/test_example.py": 12,
            ".github/workflows/world-a.yml": 20,
            ".github/workflows/quality.yml": 15,
        }
        catalog = {"groups": {"WX": "weather"}, "metrics": [{"stage": "adapter_unverified"}]}
        registry = {
            "families": {"1": {"workflow": "world-a.yml"}},
            "direct": {"absent.yml": "a.py"},
        }
        report = summarize("abc", files, catalog, registry)
        self.assertEqual(report["authored_js_bytes"], {"frontend/world/world.template.js": 200})
        self.assertEqual(report["generated_js_bytes"], {"world500.js": 500})
        self.assertEqual(report["test_files"], 2)
        self.assertEqual(report["registered_workflows_missing"], ["absent.yml"])
        self.assertEqual(report["catalog_stages"], {"adapter_unverified": 1})

    def test_comparison_tracks_growth_and_removal(self):
        catalog = {"groups": {}, "metrics": []}
        registry = {"families": {}, "direct": {}}
        before = summarize("a", {"old.js": 20, "app.js": 10}, catalog, registry)
        after = summarize("b", {"app.js": 40, "new.js": 15}, catalog, registry)
        report = compare(before, after)
        self.assertEqual([x["delta"] for x in report["authored_js_changes"]], [30, 15, -20])
        self.assertEqual(report["count_deltas"]["tracked_regular_files"], 0)


if __name__ == "__main__":
    unittest.main()
