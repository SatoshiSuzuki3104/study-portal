"""Synthetic fixtures for the public law update adapter."""

import datetime as dt
import io
import unittest
from urllib.error import HTTPError
from unittest.mock import patch

from egov_law_updates import BASE, collect_days, parse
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

    @patch.dict("os.environ", {"WORLD_EGOV_ENABLED": "true"})
    @patch("collect.db_request")
    @patch("nexus_readback.ingest_verified")
    @patch("egov_law_updates.fetch")
    def test_confirmed_empty_day_continues_without_writing_zero(self, fetch, ingest, log):
        empty = fixture(entries="", code="1").replace(
            b"</Result>",
            "<Message>取得結果が０件でした。取得条件に誤りがないかご確認ください。</Message></Result>".encode(),
        )
        url = BASE + "20261207"
        ingest.return_value = (1, 1)
        fetch.side_effect = [
            HTTPError(url, 404, "", {}, io.BytesIO(empty)),
            fixture(day="20261206"),
        ]
        rows = collect_days([DAY, DAY - dt.timedelta(days=1)], NOW, "collect")
        self.assertEqual([r["local_date"] for r in rows], ["2026-12-06"])
        ingest.assert_called_once_with(rows)
        self.assertEqual(
            [c.args[1]["p_run"]["status"] for c in log.call_args_list], ["no_data", "success"]
        )
        for raw in (empty.replace(b"20261207", b"20261206"), fixture(code="1"), b"<html/>"):
            fetch.side_effect = HTTPError(url, 404, "", {}, io.BytesIO(raw))
            with self.assertRaises(ValueError):
                collect_days([DAY], NOW, "probe")
        fetch.side_effect = HTTPError(url, 503, "", {}, io.BytesIO(empty))
        with self.assertRaises(HTTPError):
            collect_days([DAY], NOW, "probe")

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

    @patch("egov_law_updates.fetch")
    def test_probe_never_writes_and_preserves_observation_dates(self, fetch):
        fetch.return_value = fixture()
        rows = collect_days([DAY], NOW, "probe")
        self.assertEqual(rows[0]["local_date"], "2026-12-07")
        fetch.assert_called_once_with(DAY)

    @patch.dict("os.environ", {"WORLD_EGOV_ENABLED": "true"})
    @patch("egov_law_updates.fetch")
    def test_today_remains_available_to_probe_only(self, fetch):
        today = NOW.astimezone(JST).date()
        fetch.return_value = fixture(day=today.strftime("%Y%m%d"))
        rows = collect_days([today], NOW, "probe")
        self.assertEqual(rows[0]["local_date"], today.isoformat())
        fetch.assert_called_once_with(today)
        fetch.reset_mock()
        with self.assertRaisesRegex(ValueError, "completed update dates"):
            collect_days([DAY, today], NOW, "collect")
        fetch.assert_not_called()

    @patch.dict("os.environ", {"WORLD_EGOV_ENABLED": "false"})
    @patch("egov_law_updates.fetch")
    def test_collect_requires_explicit_enable(self, fetch):
        with self.assertRaises(ValueError):
            collect_days([DAY], NOW, "collect")
        fetch.assert_not_called()

    @patch.dict("os.environ", {"WORLD_EGOV_ENABLED": "true"})
    @patch("collect.db_request")
    @patch("nexus_readback.ingest_verified")
    @patch("egov_law_updates.fetch")
    def test_collect_verifies_readback_and_logs(self, fetch, ingest, log):
        fetch.return_value = fixture()
        ingest.return_value = (1, 1)
        rows = collect_days([DAY], NOW, "collect")
        ingest.assert_called_once_with(rows)
        self.assertEqual(log.call_args.args[1]["p_run"]["accepted"], 1)
        self.assertEqual(log.call_args.args[1]["p_run"]["status"], "success")

    @patch.dict("os.environ", {"WORLD_EGOV_ENABLED": "true"})
    @patch("collect.db_request")
    @patch("nexus_readback.ingest_verified")
    @patch("egov_law_updates.fetch")
    def test_readback_failure_is_not_success(self, fetch, ingest, log):
        fetch.return_value = fixture()
        ingest.side_effect = ValueError("mismatch")
        with self.assertRaises(ValueError):
            collect_days([DAY], NOW, "collect")
        self.assertEqual(log.call_args.args[1]["p_run"]["status"], "failed")

    def test_reject_dtd_in_utf16(self):
        xml = fixture().decode("utf-8")
        malicious = '<!DOCTYPE DataRoot [<!ENTITY sample "harmless">]>' + xml.replace(
            "架空の試験法", "&sample;"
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
