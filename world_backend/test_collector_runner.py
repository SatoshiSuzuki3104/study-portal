"""Offline command and inventory regression tests."""

import importlib.util
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

import collector_runner as runner

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "collector_inventory", ROOT / "scripts" / "collector_inventory.py"
)
inventory = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inventory)


class RunnerTests(unittest.TestCase):
    def test_all_migrated_families_preserve_commands(self):
        for family, config in runner.load_registry().items():
            with self.subTest(family=family):
                env = {"MODE": "probe", config["window"].upper(): "7", "SOURCE": "example_source"}
                self.assertEqual(
                    runner.command(family, "collect", env),
                    [
                        sys.executable,
                        "world_backend/" + config["adapter"],
                        "--mode",
                        "probe",
                        "--" + config["window"],
                        "7",
                        "--source",
                        "example_source",
                    ],
                )
                self.assertEqual(
                    runner.command(family, "test", {}),
                    [
                        sys.executable,
                        "-m",
                        "unittest",
                        "discover",
                        "-s",
                        "world_backend",
                        "-p",
                        config["test"],
                        "-v",
                    ],
                )

    def test_unknown_family_and_invalid_input(self):
        with self.assertRaises(ValueError):
            runner.command("unknown", "test", {})
        for mode, days, source in (
            ("bad", "7", "ok"),
            ("probe", "0", "ok"),
            ("probe", "7", "--unsafe"),
        ):
            with self.subTest(mode=mode, days=days, source=source):
                with self.assertRaises(ValueError):
                    runner.command("507", "collect", {"MODE": mode, "DAYS": days, "SOURCE": source})

    def test_exit_status_is_propagated(self):
        with patch.object(sys, "argv", ["collector_runner", "507", "collect"]):
            with patch.dict("os.environ", {"MODE": "probe", "DAYS": "7", "SOURCE": "fred_us10y"}):
                with patch.object(runner.subprocess, "run") as call:
                    call.return_value.returncode = 4
                    self.assertEqual(runner.main(), 4)
                    self.assertEqual(call.call_args.kwargs, {"cwd": ROOT, "check": False})

    def test_direct_entrypoint_retains_argv(self):
        args = ["--mode", "probe", "--days", "2"]
        self.assertEqual(
            runner.direct_command("jma_temperature_live.py", args),
            [sys.executable, "world_backend/jma_temperature_live.py", *args],
        )
        with self.assertRaises(ValueError):
            runner.direct_command("../apply.py", [])

    def test_inventory_reports_shared_group_and_manual_recovery(self):
        entries = inventory.inventory()
        self.assertGreaterEqual(len(entries), 25)
        # Explicitly inventory standalone recovery and marine source workflows.
        standalone = [
            (e["workflow"], e["adapters"])
            for e in entries
            if not (e["runner_families"] or e["direct_adapters"])
        ]
        self.assertEqual(
            standalone,
            [
                (
                    "world-operations-audit.yml",
                    ["world_operations_audit.py", "world_saved_coverage.py"],
                ),
                (
                    "world-sea-coverage-probe.yml",
                    [
                        "extra513.py",
                        "sea_coverage_probe.py",
                        "sea_final_probe.py",
                        "tide_obs522.py",
                    ],
                ),
                ("world-sea-sst.yml", ["sea_sst.py"]),
                ("world-sea-water.yml", ["sea_water.py"]),
                ("world-sea-wave.yml", ["sea_wave.py", "tide_obs522.py"]),
                ("world530-recovery.yml", ["recovery530.py"]),
            ],
        )
        by_name = {e["workflow"]: e for e in entries}
        self.assertEqual(by_name["world529-live.yml"]["cron_utc"], ["55 * * * *"])
        daily = by_name["world-jma-osaka-daily.yml"]
        self.assertEqual(daily["cron_utc"], ["35 21 * * *"])
        self.assertEqual(daily["direct_adapters"], ["jma_osaka_daily.py"])
        self.assertIn("WORLD_ENABLED_SOURCES", daily["variable_names"])
        self.assertTrue(daily["manual_dispatch"])
        self.assertIn("WORLD_ENABLED_SOURCES", by_name["world529-live.yml"]["variable_names"])
        self.assertFalse(by_name["world522-recovery.yml"]["cron_utc"])
        self.assertFalse(by_name["world530-recovery.yml"]["cron_utc"])
        self.assertEqual(by_name["world-operations-audit.yml"]["cron_utc"], ["40 22 * * *"])
        self.assertFalse(by_name["world-sea-coverage-probe.yml"]["cron_utc"])
        self.assertEqual(by_name["world-sea-sst.yml"]["cron_utc"], ["45 3 * * *"])
        self.assertIn("astro_visibility_weather.py", by_name["world504-astro.yml"]["adapters"])
        self.assertIn("astro_national_collect.py", by_name["world504-astro.yml"]["adapters"])
        self.assertIn("WORLD_SEA_ENABLED", by_name["world-sea-sst.yml"]["variable_names"])
        self.assertTrue(by_name["world530-recovery.yml"]["manual_dispatch"])
        self.assertIn(
            "world529-live.yml",
            inventory.risks(entries)["shared_concurrency_groups"]["world500-collector"],
        )
        self.assertEqual(
            sum(bool(e["runner_families"]) for e in entries), len(runner.load_registry())
        )


if __name__ == "__main__":
    unittest.main()
