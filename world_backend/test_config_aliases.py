"""Offline regression for the configuration alias contract."""

import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "config_aliases", ROOT / "scripts" / "check_config_aliases.py"
)
check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check)


class ConfigAliasTests(unittest.TestCase):
    def test_value_resolution(self):
        for old, new, expected in (
            ("true", "", "true"),
            ("", "true", "true"),
            ("true", "true", "true"),
            ("false", "", "false"),
            ("", "false", "false"),
            ("false", "false", "false"),
            ("", "", ""),
        ):
            with self.subTest(old=old, new=new):
                self.assertEqual(check.resolve_value(old, new), expected)
        for old, new in (("true", "false"), ("false", "true")):
            with self.assertRaises(ValueError):
                check.resolve_value(old, new)

    def test_all_current_workflows(self):
        result = check.inventory()
        self.assertGreaterEqual(len(result), 18)
        self.assertGreaterEqual(len({p for row in result for p in row["workflows"]}), 23)

    def test_bare_reference_and_unknown_name_rejected(self):
        aliases = check.load_aliases()
        with self.assertRaisesRegex(ValueError, "Missing compatibility"):
            check.audit_workflow("if: vars.WORLD_507_ENABLED == 'true'", aliases)
        with self.assertRaisesRegex(ValueError, "Unregistered"):
            check.audit_workflow("if: vars.WORLD_999_ENABLED == 'true'", aliases)
        with self.assertRaisesRegex(ValueError, "Unregistered"):
            check.audit_workflow("if: vars.NEXUS_COLLECT_UNKNOWN_ENABLED", aliases)

    def test_missing_guard_rejected(self):
        aliases = check.load_aliases()
        old = "WORLD_507_ENABLED"
        alias, _ = check.expressions(old, aliases[old]["canonical"])
        text = f"jobs:\n  collect:\n    if: {alias} == 'true'\n"
        with self.assertRaises(ValueError):
            check.audit_workflow(text, aliases)

    def test_existing_workflow_conflict_guard_not_optional(self):
        aliases = check.load_aliases()
        text = (check.WORKFLOWS / "world507-extra.yml").read_text(encoding="utf-8")
        self.assertEqual(check.audit_workflow(text, aliases), ["WORLD_507_ENABLED"])
        with self.assertRaisesRegex(ValueError, "Missing conflict protection"):
            check.audit_workflow(text.replace("    if: ${{ !(", "    if: ${{ ("), aliases)


if __name__ == "__main__":
    unittest.main()
