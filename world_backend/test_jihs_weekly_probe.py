"""Synthetic tests for the JIHS structural probe."""

import hashlib
import csv
import io
import unittest
import tempfile
import json
from pathlib import Path
from unittest.mock import patch

from jihs_weekly_preview import preview, snapshot

from jihs_weekly_probe import (
    DISEASES,
    MAX_BYTES,
    PREFECTURES,
    TITLE,
    inspect,
    main,
    source_url,
)


def synthetic_table():
    """Synthetic values in a reordered subset of the actual sentinel header layout."""
    return [
        [TITLE, "", "", "", "", "", ""],
        ["2026年48週(11月23日～11月29日)", "2026年12月02日作成", "", "", "", "", ""],
        ["", DISEASES["SOC.03"], "", DISEASES["SOC.01"], "", DISEASES["SOC.02"], ""],
        ["", "報告", "定当", "報告", "定当", "報告", "定当"],
        ["総数", "94", "0.33", "47", "0.10", "141", "0.70"],
        *[[pref, "2", "0.20", "1", "0.10", "3", "0.30"] for pref in sorted(PREFECTURES)],
        [""] * 7,
    ]


def encode(rows):
    out = io.StringIO(newline="")
    csv.writer(out).writerows(rows)
    return out.getvalue().encode("cp932")


def validate(rows):
    return inspect(encode(rows), year=2026, week=48)


class TestWeeklyProbe(unittest.TestCase):
    def test_offline_cli_validates_and_writes_only_processed_evidence(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "evidence.json"
            args = ["probe", "--year", "2026", "--week", "48", "--output", str(target)]
            raw = encode(synthetic_table())
            with patch("sys.argv", args), patch("urllib.request.urlopen") as request:
                response = request.return_value.__enter__.return_value
                response.status = 200
                response.geturl.return_value = source_url(2026, 48)
                response.read.return_value = raw
                main()
                request.assert_called_once()
                self.assertEqual(request.call_args.args[0].full_url, source_url(2026, 48))
                response.read.assert_called_once_with(MAX_BYTES + 1)
            report = json.loads(target.read_text(encoding="utf-8"))
            self.assertNotIn("first_rows", report)
            self.assertEqual(report["sha256"], hashlib.sha256(raw).hexdigest())
            self.assertEqual(report["semantic_validation"], "validated")
            self.assertTrue(report["source_attribution"] and report["processing_note"])
            self.assertEqual(len(preview([report])["points"]), 12)

    def test_unused_columns_reject_notes(self):
        rows = synthetic_table()
        for i, row in enumerate(rows):
            row.extend(
                {2: ["対象外", ""], 3: ["報告", "定当"]}.get(
                    i, ["1", "0.10"] if 4 <= i < len(rows) - 1 else ["", ""]
                )
            )
        validate(rows)
        for i, j, note in [(2, -2, "対象外（注）"), (4, -1, "※"), (-2, -2, "転載不可")]:
            old = rows[i][j]
            rows[i][j] = note
            with self.assertRaisesRegex(ValueError, "注記候補"):
                validate(rows)
            rows[i][j] = old
        rows[4][-1] = "※"
        rows.insert(4, [])
        with self.assertRaisesRegex(ValueError, "先頭R6C9"):
            validate(rows)

    def test_previous_evidence_never_emits_points(self):
        report = dict(
            validate(synthetic_table()),
            requested_year=2026,
            requested_week=48,
            source_url=source_url(2026, 48),
            fetched_at="2026-12-03T00:00:00Z",
        )
        old = snapshot(report, preview([report])["points"])
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "synthetic.json"

            def check(expected):
                raw = json.dumps(old).encode()
                path.write_bytes(raw)
                pin = hashlib.sha256(raw).hexdigest()
                result = preview([report], previous_evidence=(path, pin))
                self.assertEqual(result["points"], [])
                self.assertIn(expected, result["decision"])
                self.assertEqual(path.read_bytes(), raw)

            check("同一・重複なし")
            old["sha"] = "a" * 64
            check("原本のみ変更")
            old["key"][0] = "https://example.invalid/old"
            check("同週URL変更")
            path.unlink()
            self.assertEqual(
                preview([report], previous_evidence=(path, "a" * 64))["decision"],
                "履歴紛失",
            )

    def test_utf8_bom(self):
        raw = "地域,報告数\n大阪,0\n".encode("utf-8-sig")
        result = inspect(raw)
        self.assertEqual(result["sha256"], hashlib.sha256(raw).hexdigest())
        self.assertEqual(result["first_rows"][1], ["大阪", "0"])
        self.assertEqual(result["semantic_validation"], "not_performed")

    def test_cp932(self):
        raw = "地域,報告数\n大阪,\n".encode("cp932")
        result = inspect(raw)
        self.assertEqual(result["encoding"], "cp932")
        self.assertEqual(result["first_rows"][1], ["大阪", ""])

    def test_reject_invalid_documents(self):
        for raw in (b"", b"<html>error</html>", b"a\x00,b\n1,2", b"a\nb\n"):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                inspect(raw)

    def test_reject_oversized(self):
        with self.assertRaises(ValueError):
            inspect(b"x" * (MAX_BYTES + 1))

    def test_week(self):
        self.assertTrue(source_url(2026, 48).endswith("/2026/48/2026-48-teiten.csv"))
        with self.assertRaises(ValueError):
            source_url(2026, 54)

    def test_semantic_disease_labels_not_positions_and_exact_period(self):
        result = validate(synthetic_table())
        self.assertEqual(result["semantic_validation"], "validated")
        self.assertEqual(result["period_start"], "2026-11-23")
        self.assertEqual(result["period_end"], "2026-11-29")
        self.assertEqual(result["document_created_date"], "2026-12-02")
        self.assertEqual(result["data_status"], "provisional")
        self.assertEqual(result["report_count_unit"], "件")
        self.assertEqual(result["reports_per_sentinel_unit"], "件/定点")
        for metric, count, rate in (
            ("SOC.01", 47, "0.10"),
            ("SOC.02", 141, "0.70"),
            ("SOC.03", 94, "0.33"),
        ):
            self.assertEqual(result["metrics"][metric]["national"]["report_count"], count)
            self.assertEqual(result["metrics"][metric]["national"]["reports_per_sentinel"], rate)
            self.assertEqual(result["metrics"][metric]["complete_prefecture_pairs"], 47)
            self.assertEqual(result["metrics"][metric]["national_report_count_check"], "matches")

    def test_blank_dash_and_real_zero_are_not_equivalent(self):
        rows = synthetic_table()
        osaka = next(row for row in rows if row[0] == "大阪府")
        osaka[1:3] = ["-", ""]
        osaka[3:5] = ["0", "0.00"]
        rows[4][3] = "46"
        result = validate(rows)
        self.assertEqual(result["semantic_validation"], "validated_with_missing_values")
        missing = result["metrics"]["SOC.03"]
        self.assertIsNone(missing["osaka"]["report_count"])
        self.assertIsNone(missing["osaka"]["reports_per_sentinel"])
        self.assertEqual(
            missing["osaka"]["missing_tokens"], {"report_count": "-", "reports_per_sentinel": ""}
        )
        self.assertEqual(missing["complete_prefecture_pairs"], 46)
        self.assertEqual(missing["national_report_count_check"], "not_verifiable")
        zero = result["metrics"]["SOC.01"]
        self.assertEqual(zero["osaka"]["report_count"], 0)
        self.assertEqual(zero["osaka"]["reports_per_sentinel"], "0.00")
        self.assertEqual(zero["national_report_count_check"], "matches")

    def test_wrong_table_period_disease_or_quantity_rejected(self):
        for row, index, value in (
            (0, 0, "累積報告数"),
            (1, 0, "2026年47週(11月16日～11月22日)"),
            (1, 1, "2026年11月28日作成"),
            (2, 1, "感染性胃腸炎（ロタウイルス）"),
            (2, 5, DISEASES["SOC.01"]),
            (3, 4, "報告"),
            (3, 5, "定当"),
            (4, 1, "95"),
            (5, 1, "-2"),
            (5, 2, "NaN"),
            (5, 1, "0"),
        ):
            with self.subTest(row=row, index=index, value=value):
                rows = synthetic_table()
                rows[row][index] = value
                with self.assertRaises(ValueError):
                    validate(rows)

    def test_duplicate_missing_unknown_or_ragged_region_rejected(self):
        for mutation in ("duplicate", "missing", "unknown", "ragged"):
            with self.subTest(mutation=mutation):
                rows = synthetic_table()
                if mutation == "duplicate":
                    rows[6][0] = rows[5][0]
                elif mutation == "missing":
                    rows.pop(5)
                elif mutation == "unknown":
                    rows[5][0] = "未知の地域"
                else:
                    rows[5].pop()
                with self.assertRaises(ValueError):
                    validate(rows)

    def test_partial_period_arguments_never_succeed_as_validated(self):
        with self.assertRaises(ValueError):
            inspect(encode(synthetic_table()), year=2026)

    def test_padded_period_dates_from_second_official_week(self):
        rows = synthetic_table()
        rows[1][:2] = ["2026年50週(12月07日～12月13日)", "2026年12月16日作成"]
        result = inspect(encode(rows), year=2026, week=50)
        self.assertEqual(result["period_start"], "2026-12-07")
        self.assertEqual(result["period_end"], "2026-12-13")
        rows[1][0] = "2026年50週(12月08日～12月13日)"
        with self.assertRaises(ValueError):
            inspect(encode(rows), year=2026, week=50)


if __name__ == "__main__":
    unittest.main()
