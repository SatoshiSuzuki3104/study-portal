"""Synthetic tests for dependency declaration inventory."""

import unittest

from scripts.dependency_audit import action_refs, npm_declarations, requirement_lines


class DependencyAuditTests(unittest.TestCase):
    def test_action_reference_policy(self):
        source = "- uses: actions/checkout@v4\n- uses: owner/action@" + "a" * 40
        source += "\n- uses: owner/action@main\n- uses: ./local"
        refs = action_refs(source)
        self.assertEqual(
            [ref["policy"] for ref in refs],
            ["version_tag", "commit_pinned", "other_ref_review"],
        )

    def test_requirements_flags_and_safe_output(self):
        source = "example==1.0 --hash=sha256:abc\n-r other.txt\nexample>=1\n# comment"
        result = requirement_lines(source)
        self.assertEqual(
            [item["kind"] for item in result],
            ["exact_pin", "include", "manual_review"],
        )
        self.assertTrue(result[0]["hash_declared"])
        self.assertNotIn("abc", str(result))

    def test_npm_lock_match(self):
        manifest = {"devDependencies": {"a": "1.2.3", "b": "^1.0.0", "c": "2.0.0"}}
        lock = {"packages": {"node_modules/a": {"version": "1.2.3"}}}
        result = npm_declarations(manifest, lock)
        self.assertTrue(result[0]["exact_pin_matches_lock"])
        self.assertFalse(result[1]["exact_pin"])
        self.assertFalse(result[2]["lock_entry_present"])


if __name__ == "__main__":
    unittest.main()
