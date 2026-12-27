"""Read-only workflow marker inventory; not a network or billing measurement."""

import argparse
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]
EVENT = re.compile(r"^  (push|pull_request|schedule|workflow_dispatch|workflow_run):", re.M)
CRON = re.compile(r"""^    - cron:[ \t]*['"]?([0-9*/, \-]+)['"]?[ \t]*(?:#.*)?$""", re.M)
MARKERS = {
    "supabase_config": re.compile(r"\b(?:vars|secrets)\.[A-Z0-9_]*SUPABASE[A-Z0-9_]*\b"),
    "cloud_host": re.compile(r"\.supabase\.co\b", re.I),
    "live_option": re.compile(r"(?:^|\s)--live(?:\s|$)"),
}


def inspect_workflow(name, source):
    events = sorted(set(EVENT.findall(source)))
    markers = {key: [] for key in MARKERS}
    for number, line in enumerate(source.splitlines(), 1):
        if line.lstrip().startswith("#"):
            continue
        for key, pattern in MARKERS.items():
            if pattern.search(line):
                markers[key].append(number)
    explicit = bool(markers["supabase_config"] or markers["cloud_host"])
    review = explicit or bool(markers["live_option"])
    return {
        "workflow": name,
        "declared_events": events,
        "marker_lines": markers,
        "explicit_supabase_marker": explicit,
        "review_required": review,
        "push_review": review and "push" in events,
        "pr_review": review and "pull_request" in events,
        "schedule_review": review and "schedule" in events,
        "workflow_run_review": review and "workflow_run" in events,
        "manual_review": review and "workflow_dispatch" in events,
    }


def inventory(directory):
    paths = sorted((*directory.glob("*.yml"), *directory.glob("*.yaml")))
    if not paths:
        raise ValueError(f"No workflow YAML files found: {directory}")
    rows = []
    schedules = {}
    for path in paths:
        source = path.read_text(encoding="utf-8")
        row = inspect_workflow(path.name, source)
        rows.append(row)
        if "schedule" in row["declared_events"]:
            for expression in CRON.findall(source):
                cron = " ".join(expression.split())
                schedules.setdefault(cron, []).append(path.name)
    keys = (
        "explicit_supabase_marker",
        "review_required",
        "push_review",
        "pr_review",
        "schedule_review",
        "workflow_run_review",
        "manual_review",
    )
    return {
        "scope": "Static markers only; job conditions and indirect calls require review.",
        "workflow_count": len(rows),
        "counts": {key: sum(row[key] for row in rows) for key in keys},
        "repeated_cron_expressions": {
            cron: names for cron, names in sorted(schedules.items()) if len(names) > 1
        },
        "workflows": rows,
    }


class InventoryTests(unittest.TestCase):
    def test_explicit_markers_and_events(self):
        source = "on:\n  push:\n  pull_request:\n  schedule:\n    - cron: '0 0 * * *'\n"
        source += "    URL: ${{ vars.WORLD_SUPABASE_URL }}\n"
        source += "    KEY: ${{ secrets.WORLD_SUPABASE_SECRET }}\n"
        row = inspect_workflow("fixture.yml", source)
        self.assertTrue(row["push_review"] and row["pr_review"] and row["schedule_review"])
        self.assertEqual(row["marker_lines"]["supabase_config"], [6, 7])
        self.assertNotIn("WORLD_SUPABASE_SECRET", json.dumps(row))

    def test_fixture_does_not_imply_safety(self):
        row = inspect_workflow("fixture.yml", "on:\n  pull_request:\n    # .supabase.co\n")
        self.assertFalse(row["review_required"])
        self.assertEqual(row["declared_events"], ["pull_request"])

    def test_live_option_without_explicit_host(self):
        row = inspect_workflow(
            "fixture.yml", "on:\n  workflow_dispatch:\n    run: python check.py --live\n"
        )
        self.assertTrue(row["review_required"])
        self.assertFalse(row["explicit_supabase_marker"])
        self.assertTrue(row["manual_review"])
        self.assertFalse(row["push_review"] or row["pr_review"] or row["schedule_review"])

    def test_manual_review_count(self):
        with TemporaryDirectory() as directory:
            path = Path(directory)
            (path / "live.yml").write_text(
                "on:\n  workflow_dispatch:\n  schedule:\n"
                "env:\n  DB_URL: ${{ secrets.WORLD_SUPABASE_URL }}\n",
                encoding="utf-8",
            )
            (path / "fixture.yml").write_text(
                "on:\n  workflow_dispatch:\nenv:\n  DB_URL: http://127.0.0.1:54321\n",
                encoding="utf-8",
            )
            report = inventory(path)
        self.assertEqual(report["counts"]["manual_review"], 1)
        self.assertEqual(report["counts"]["schedule_review"], 1)
        self.assertNotIn("WORLD_SUPABASE_URL", json.dumps(report))

    def test_chained_run_and_matching_schedules(self):
        with TemporaryDirectory() as directory:
            path = Path(directory)
            (path / "audit.yml").write_text(
                "on:\n  workflow_run:\n  schedule:\n    - cron: '15  9 * * *' # UTC\n"
                "env:\n  URL: ${{ vars.SUPABASE_URL }}\n",
                encoding="utf-8",
            )
            (path / "other.yaml").write_text(
                'on:\n  schedule:\n    - cron: "15 9 * * *"\n    - cron: "16 9 * * *"\n',
                encoding="utf-8",
            )
            report = inventory(path)
        self.assertEqual(report["counts"]["workflow_run_review"], 1)
        self.assertEqual(
            report["repeated_cron_expressions"], {"15 9 * * *": ["audit.yml", "other.yaml"]}
        )

    def test_cloud_host_not_localhost(self):
        self.assertTrue(
            inspect_workflow("x.yml", "url: https://example.supabase.co")["review_required"]
        )
        self.assertFalse(
            inspect_workflow("x.yml", "url: http://127.0.0.1:54321")["review_required"]
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=ROOT / ".github" / "workflows")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(InventoryTests)
        return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1
    print(json.dumps(inventory(args.directory), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
