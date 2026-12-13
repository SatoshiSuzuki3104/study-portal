"""Exercise the independent verifier against official evidence and mutations."""

import argparse
from copy import deepcopy
import json
from pathlib import Path
import tempfile
import unittest

from nra_independent_evidence_audit import audit_report, audit_folder


def check_fixture(folder):
    """Use one actual archived or freshly collected official report as the fixture."""
    pdf = sorted(folder.glob("*/report.pdf"))[0]
    raw = pdf.read_bytes()
    rows = json.loads(pdf.with_name("records.json").read_text(encoding="utf-8"))

    class EvidenceTests(unittest.TestCase):
        def test_original(self):
            self.assertEqual(len(audit_report(raw, rows)["rows"]), 6)

        def test_numeric_mutation(self):
            wrong = deepcopy(rows)
            wrong[0]["value_numeric"] += 0.01
            with self.assertRaisesRegex(ValueError, "reading"):
                audit_report(raw, wrong)

        def test_raw_value_mutation(self):
            wrong = deepcopy(rows)
            wrong[0]["raw_value"] = "99"
            with self.assertRaisesRegex(ValueError, "reading"):
                audit_report(raw, wrong)

        def test_coordinate_mutation(self):
            wrong = deepcopy(rows)
            wrong[0]["location"]["lat"] += 0.01
            with self.assertRaisesRegex(ValueError, "coordinates"):
                audit_report(raw, wrong)

        def test_hash_mutation(self):
            wrong = deepcopy(rows)
            wrong[0]["raw_hash"] = "0" * 64
            with self.assertRaisesRegex(ValueError, "original hash"):
                audit_report(raw, wrong)

        def test_wrong_window(self):
            wrong = deepcopy(rows)
            wrong[0]["coverage"]["complete_time_window"] = True
            with self.assertRaisesRegex(ValueError, "not a daily mean"):
                audit_report(raw, wrong)

        def test_duplicate_station(self):
            wrong = deepcopy(rows)
            wrong[1] = deepcopy(wrong[0])
            with self.assertRaisesRegex(ValueError, "duplicate record"):
                audit_report(raw, wrong)

        def test_no_evidence(self):
            with tempfile.TemporaryDirectory() as tmp:
                with self.assertRaisesRegex(ValueError, "missing"):
                    audit_folder(Path(tmp))

    return unittest.TextTestRunner(verbosity=2).run(
        unittest.defaultTestLoader.loadTestsFromTestCase(EvidenceTests)
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    if not check_fixture(args.folder).wasSuccessful():
        raise SystemExit(1)
