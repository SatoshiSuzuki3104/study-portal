import json, os, unittest
from pathlib import Path
from unittest.mock import patch, Mock
import recovery522 as r


class Recovery(unittest.TestCase):
    def test_manifest(self):
        t = json.loads((r.ROOT / "recovery522_targets.json").read_text())
        self.assertEqual(len(t), 179)
        self.assertEqual(len({x["metric_id"] for x in t}), 179)
        self.assertEqual(sum(bool(x["adapter"]) for x in t), 105)

    def test_disabled(self):
        with (
            patch.dict(
                os.environ,
                {
                    "SOURCE": "om_surface520",
                    "ADAPTER": "extra520.py",
                    "MODE": "collect",
                    "DAYS": "30",
                    "WORLD_520_ENABLED": "false",
                },
                clear=True,
            ),
            patch.object(r.subprocess, "run") as run,
        ):
            self.assertEqual(r.main(), 1)
            run.assert_not_called()

    def test_crypto(self):
        with (
            patch.dict(
                os.environ,
                {"SOURCE": "gmo_btc510", "ADAPTER": "extra510.py", "MODE": "collect", "DAYS": "30"},
                clear=True,
            ),
            patch.object(r.subprocess, "run", return_value=Mock(returncode=0)) as run,
            patch.object(r, "audit"),
        ):
            self.assertEqual(r.main(), 0)
            self.assertIn("probe", run.call_args.args[0])
            self.assertNotIn("collect", run.call_args.args[0])

    def test_probe(self):
        with (
            patch.dict(
                os.environ,
                {
                    "SOURCE": "om_surface520",
                    "ADAPTER": "extra520.py",
                    "MODE": "probe",
                    "DAYS": "30",
                },
                clear=True,
            ),
            patch.object(r.subprocess, "run", return_value=Mock(returncode=0)) as run,
            patch.object(r, "audit") as audit,
        ):
            self.assertEqual(r.main(), 0)
            self.assertIn("probe", run.call_args.args[0])
            self.assertEqual(len(audit.call_args.args[0]), 10)


if __name__ == "__main__":
    unittest.main()
