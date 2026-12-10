"""Synthetic fixtures for the public law update adapter."""

import datetime as dt
import unittest

from egov_law_updates import parse
from nexus_core import JST

DAY = dt.date(2026, 12, 7)
NOW = dt.datetime(2026, 12, 8, 9, tzinfo=JST)
ENTRY = (
    "<LawNameListInfo><LawId>test-law</LawId><LawName>架空の試験法</LawName>"
    "<LawNo>試験法第一号</LawNo><PromulgationDate>20200101</PromulgationDate>"
    "<AmendPromulgationDate>20261130</AmendPromulgationDate>"
    "<EnforcementDate>20270401</EnforcementDate><EnforcementFlg>1</EnforcementFlg>"
    "<AuthFlg>0</AuthFlg></LawNameListInfo>"
)


def fixture(entries=ENTRY, day="20261207", code="0"):
    return (
        f"<DataRoot><Result><Code>{code}</Code></Result>"
        f"<ApplData><Date>{day}</Date>{entries}</ApplData></DataRoot>"
    ).encode()


class EgovLawUpdateTests(unittest.TestCase):
    def test_distinct_dates_and_pending_enforcement(self):
        row = parse(fixture(), DAY, NOW)[0]
        self.assertEqual(row["metric_id"], "SOC.15")
        self.assertEqual(row["local_date"], DAY.isoformat())
        self.assertIsNone(row["value_numeric"])
        entry = row["extra"]["entries"][0]
        self.assertEqual(entry["AmendPromulgationDate"], "2026-11-30")
        self.assertEqual(entry["EnforcementDate"], "2027-04-01")
        self.assertEqual(entry["EnforcementFlg"], "1")
        self.assertEqual(row["extra"]["published_entry_count"], 1)

    def test_missing_not_zero(self):
        self.assertEqual(parse(fixture(entries=""), DAY, NOW), [])

    def test_reject_duplicate_wrong_date_and_provider_error(self):
        for raw in (fixture(ENTRY * 2), fixture(day="20261206"), fixture(code="1")):
            with self.assertRaises(ValueError):
                parse(raw, DAY, NOW)

    def test_reject_invalid_date_and_dtd(self):
        for raw in (
            fixture(ENTRY.replace("20270401", "20270230")),
            b"<!DOCTYPE DataRoot><DataRoot/>",
        ):
            with self.assertRaises(ValueError):
                parse(raw, DAY, NOW)


    def test_reject_dtd_in_utf16(self):
        xml = fixture().decode("utf-8")
        malicious = (
            '<!DOCTYPE DataRoot [<!ENTITY sample "harmless">]>'
            + xml.replace("架空の試験法", "&sample;")
        )
        for encoding, bom in (("utf-16-le", b"\xff\xfe"), ("utf-16-be", b"\xfe\xff")):
            with self.subTest(encoding=encoding):
                valid = bom + xml.encode(encoding)
                self.assertEqual(parse(valid, DAY, NOW)[0]["metric_id"], "SOC.15")
                for document in (malicious, "<!DOCTYPE DataRoot>" + xml):
                    with self.assertRaises(ValueError):
                        parse(bom + document.encode(encoding), DAY, NOW)

if __name__ == "__main__":
    unittest.main()
