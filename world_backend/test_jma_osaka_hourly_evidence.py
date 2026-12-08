"""Exercise local evidence round trip, corruption and overwrite protection."""

import copy
import datetime as dt
import tempfile
import unittest
from pathlib import Path

import collect as c
import jma_osaka_hourly_evidence as evidence
from test_jma_osaka_hourly import PUBLISHED, fixture


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2025, 11, 2)
        self.now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        self.raw = fixture([line.split() for line in PUBLISHED.splitlines()])
        self.bundle = evidence.build(self.raw, self.day, self.now)

    def test_local_round_trip_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "evidence.json"
            evidence.save(path, self.bundle)
            self.assertEqual(evidence.verify(evidence.load(path)), self.bundle["snapshot"])
            with self.assertRaises(FileExistsError):
                evidence.save(path, self.bundle)

    def test_byte_corruption_and_parser_version(self):
        for field, value in (
            ("original_bytes", 0),
            ("original_base64", "AAAA"),
            ("parser_version", "unsupported"),
        ):
            altered = dict(self.bundle, **{field: value})
            with self.subTest(field=field), self.assertRaises(ValueError):
                evidence.verify(altered)

    def test_coherent_but_false_snapshot_rejected(self):
        altered = copy.deepcopy(self.bundle)
        fields = altered["snapshot"]["fields"]
        fields["rain"]["values"][0] = 2.0
        fields["rain"]["original"][0] = "2.0"
        altered["snapshot"]["fields_sha256"] = evidence.revisions.digest(fields)
        with self.assertRaisesRegex(ValueError, "offline replay"):
            evidence.verify(altered)


if __name__ == "__main__":
    unittest.main()
