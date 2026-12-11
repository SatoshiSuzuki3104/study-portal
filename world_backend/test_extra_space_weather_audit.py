import datetime as dt
import unittest
import urllib.parse

from nexus_core import UTC, sha
from space_weather_audit import (
    DST_NOTE,
    DST_URL,
    GOES_NOTE,
    GOES_SOURCES,
    IDS,
    ORIGIN_DAILY,
    ORIGIN_KP,
    ORIGIN_MAG,
    ORIGIN_ROUTES,
    ORIGIN_WIND,
    SCIENTIFIC_KIND,
    TEC_BASE,
    assess,
    audit,
    classification_evidence,
    compare_origin,
    history_audit,
    read_pages,
    manifest,
    origin_url_allowed,
)

NOW = dt.datetime(2026, 12, 8, 8, tzinfo=UTC)
ROUTES = manifest()


def row(metric="SW.20", day="2026-12-08", value=0):
    route = ROUTES[metric][0]
    identity = {
        "record_id": "a" * 64,
        "metric_id": metric,
        "source_id": route["source_id"],
        "location_id": "test",
        "data_type": route["data_kind"],
        "local_date": day,
        "fetched_at": "2026-12-08T07:00:00Z",
    }
    return {
        **identity,
        "payload": {
            **identity,
            "canonical_unit": route["unit"],
            "value_numeric": value,
            "valid_from": day + "T00:00:00Z",
            "valid_to": day + "T00:00:00Z",
            "source_url": "https://example.invalid/source",
            "raw_hash": "b" * 64,
            "quality_flag": "valid",
        },
    }


class SpaceWeatherAuditTest(unittest.TestCase):
    def test_all_metrics_are_covered_without_writes(self):
        report = audit(NOW, lambda metric, now: [row(metric)])
        self.assertEqual(report["counts"]["stored"], 41)
        self.assertEqual(len(report["metrics"]), len(IDS))

    def test_zero_is_not_missing(self):
        self.assertEqual(assess("SW.20", [row()], ROUTES["SW.20"], NOW)["status"], "stored")

    def test_stale_and_missing(self):
        self.assertEqual(assess("SW.20", [], ROUTES["SW.20"], NOW)["status"], "missing")
        old = row(day="2026-12-05")
        self.assertEqual(assess("SW.20", [old], ROUTES["SW.20"], NOW)["status"], "stale")

    def test_invalid_identity_unit_kind_and_hash(self):
        for key, value in [
            ("metric_id", "SW.99"),
            ("canonical_unit", "wrong"),
            ("data_type", "OBS"),
            ("raw_hash", ""),
        ]:
            record = row()
            record["payload"][key] = value
            result = assess("SW.20", [record], ROUTES["SW.20"], NOW)
            self.assertEqual(result["status"], "invalid")

    def test_actual_goes_and_dst_caveats_are_not_missing(self):
        for metric in GOES_SOURCES:
            record = row(metric)
            record["payload"].update(
                quality_flag=GOES_NOTE, coverage={"samples": 12, "complete_time_window": False}
            )
            result = assess(metric, [record], ROUTES[metric], NOW)
            self.assertEqual(result["status"], "stored")
            self.assertEqual(result["quality_status"], "partial")
        record = row("SW.14")
        record["payload"].update(
            quality_flag=DST_NOTE,
            coverage={"samples": 24, "expected_samples": 24, "complete_time_window": True},
        )
        result = assess("SW.14", [record], ROUTES["SW.14"], NOW)
        self.assertEqual(result["status"], "stored")
        self.assertEqual(result["quality_status"], "provisional")
        record["payload"]["coverage"]["samples"] = 18
        result = assess("SW.14", [record], ROUTES["SW.14"], NOW)
        self.assertEqual(result["quality_status"], "partial")

    def test_missing_flags_and_unproven_caveats_still_fail(self):
        for note in ("欠測", "INVALID", "MISSING", "REJECTED", GOES_NOTE + " INVALID"):
            record = row("SW.03")
            record["payload"].update(quality_flag=note, coverage={"samples": 12})
            self.assertEqual(assess("SW.03", [record], ROUTES["SW.03"], NOW)["status"], "invalid")
        record = row("SW.03")
        record["payload"].update(quality_flag=GOES_NOTE, coverage={"samples": 0})
        self.assertEqual(assess("SW.03", [record], ROUTES["SW.03"], NOW)["status"], "invalid")
        record["payload"]["coverage"] = None
        self.assertEqual(assess("SW.03", [record], ROUTES["SW.03"], NOW)["status"], "invalid")
        record = row("SW.20")
        record["payload"].update(quality_flag=GOES_NOTE, coverage={"samples": 12})
        self.assertEqual(assess("SW.20", [record], ROUTES["SW.20"], NOW)["status"], "invalid")

    def test_report_preserves_partial_counts(self):
        def fetch(metric, now):
            record = row(metric)
            if metric in GOES_SOURCES:
                record["payload"].update(
                    quality_flag=GOES_NOTE, coverage={"samples": 12, "complete_time_window": False}
                )
            return [record]

        report = audit(NOW, fetch)
        self.assertEqual(report["counts"]["stored"], 41)
        self.assertEqual(report["quality_counts"]["partial"], 6)

    def test_unknown_query_is_not_missing(self):
        def fail(metric, now):
            raise TimeoutError("private server details")

        report = audit(NOW, fail)
        self.assertEqual(report["counts"]["query_error"], 41)
        self.assertEqual(report["counts"]["missing"], 0)
        self.assertNotIn("private server details", str(report))

    def test_classification_proposes_new_identity_without_writes(self):
        for metric, (source, proposed) in SCIENTIFIC_KIND.items():
            record = row(metric)
            p = record["payload"]
            identity = [source, metric, record["location_id"], record["local_date"]]
            self.assertEqual(record["source_id"], source)
            record["record_id"] = p["record_id"] = sha([*identity, "OBS", ""])
            result = assess(metric, [record], ROUTES[metric], NOW)
            self.assertEqual(result["status"], "stored")
            self.assertEqual(result["scientific_kind"], proposed)
            self.assertEqual(result["classification_status"], "migration_required")
            self.assertEqual(result["candidate_record_id"], sha([*identity, proposed, ""]))
            self.assertEqual(record["data_type"], "OBS")
            self.assertEqual(p["data_type"], "OBS")
            self.assertNotEqual(result["candidate_record_id"], record["record_id"])

    def test_classification_does_not_hide_wrong_identity_or_source(self):
        record = row("SW.11")
        self.assertEqual(
            classification_evidence("SW.11", record)["classification_status"],
            "identity_review_required",
        )
        record["source_id"] = "unexpected"
        self.assertEqual(
            classification_evidence("SW.11", record)["classification_status"],
            "source_review_required",
        )
        self.assertEqual(
            classification_evidence("SW.20", row())["classification_status"],
            "not_reviewed",
        )

    def test_kind_review_does_not_rewrite_stored_data(self):
        result = assess("SW.11", [row("SW.11")], ROUTES["SW.11"], NOW)
        self.assertEqual(result["status"], "stored")
        self.assertIn("DERIVED", result["kind_review"])
        self.assertEqual(result["data_type"], "OBS")

    def test_history_pages_do_not_stop_at_short_response(self):
        def read(table, params):
            return [params["offset"]] if params["offset"] < 3 else []

        self.assertEqual(read_pages(read, "test", {}, "id.asc"), [0, 1, 2])
        with self.assertRaises(ValueError):
            read_pages(read, "test", {}, "id.asc", limit=2)

    def test_history_checks_revisions_and_target_collisions(self):
        rows = {}
        for metric, (source, proposed) in SCIENTIFIC_KIND.items():
            record = row(metric)
            p = record["payload"]
            identity = [source, metric, record["location_id"], record["local_date"]]
            record["record_id"] = p["record_id"] = sha([*identity, "OBS", ""])
            record["revision"] = 1
            rows[metric] = record
        record = rows["SW.11"]
        record["revision"] = 2
        revisions = [{"revision": 1, "payload": dict(record["payload"])}]
        candidate = classification_evidence("SW.11", record)["candidate_record_id"]
        collision = False

        def read(table, params):
            if params.get("offset", 0):
                return []
            if "metric_id" in params:
                return [rows[params["metric_id"][3:]]]
            rid = params["record_id"][3:]
            if table == "world500_revisions" and rid == record["record_id"]:
                return revisions
            if collision and rid == candidate:
                return [{"record_id": candidate}]
            return []

        report = history_audit(NOW, read)
        self.assertEqual(report["status"], "preflight_clear")
        self.assertFalse(report["snapshot_consistent"])
        self.assertEqual(report["candidate_count"], 6)
        collision = True
        revisions.clear()
        report = history_audit(NOW, read)
        self.assertEqual(report["status"], "review_required")
        reasons = [issue["reason"] for issue in report["issues"]]
        self.assertIn("revision sequence mismatch", reasons)
        self.assertIn("target occupied: world500_records", reasons)
        self.assertIn("target occupied: world500_revisions", reasons)

    def test_history_query_error_cannot_pass(self):
        def read(table, params):
            raise TimeoutError("private detail")

        report = history_audit(NOW, read)
        self.assertEqual(report["status"], "review_required")
        self.assertNotIn("private detail", str(report))

    def test_independent_kp_values_and_revisions(self):
        samples = {"2026-12-08T00:00:00Z": 5.0, "2026-12-08T03:00:00Z": 4.0}
        data = [
            ["time_tag", "Kp"],
            ["2026-12-08T00:00:00Z", "5.0"],
            ["2026-12-08T03:00:00Z", "4.0"],
        ]
        for metric, expected in (("SW.12", 4), ("SW.13", 5), ("SW.15", 1)):
            record = row(metric, value=expected)
            record["payload"].update(
                source_url=ORIGIN_KP,
                coverage={"intervals": 2, "expected": 8},
                extra={
                    "samples": samples,
                    "interval_start_values": samples,
                    "latest_interval": max(samples),
                },
            )
            result = compare_origin(metric, record, data, "c" * 64)
            self.assertEqual(result["status"], "matched")
            self.assertFalse(result["original_hash_matches"])
            record["payload"]["value_numeric"] = 99
            self.assertEqual(
                compare_origin(metric, record, data, "c" * 64)["status"],
                "value_mismatch",
            )
        record["payload"]["value_numeric"] = 1
        self.assertEqual(
            compare_origin("SW.15", record, data[:2], "c" * 64)["status"],
            "origin_unavailable",
        )
        data[-1][1] = "6"
        self.assertEqual(
            compare_origin("SW.15", record, data, "c" * 64)["status"],
            "origin_changed_or_mismatch",
        )

    def test_independent_pressure_uses_same_minute_and_spacecraft(self):
        record = row("SW.11", value=1.338097538952)
        record["payload"].update(
            source_url=ORIGIN_WIND,
            extra={"sample_time": "2026-12-08T06:00:00Z", "spacecraft": "DSCOVR"},
        )
        sample = {
            "time_tag": "2026-12-08T06:00:00Z",
            "source": "DSCOVR",
            "active": True,
            "proton_density": 5,
            "proton_speed": 400,
        }
        result = compare_origin("SW.11", record, [sample], "b" * 64)
        self.assertEqual(result["status"], "matched")
        self.assertTrue(result["original_hash_matches"])
        sample["source"] = "ACE"
        self.assertEqual(
            compare_origin("SW.11", record, [sample], "b" * 64)["status"],
            "origin_unavailable",
        )

    def test_solar_daily_all_columns_and_zero(self):
        text = "Daily Solar Data Sunspot 10.7cm Optical\n2026 12 07 110 22 0 2 0 0 3 4 5 6 7 8 9"
        expected = {
            "SW.01": 22,
            "SW.02": 110,
            "SW.05": 9,
            "SW.33": 0,
            "SW.34": 2,
            "SW.35": 3,
            "SW.36": 4,
            "SW.37": 5,
            "SW.38": 6,
            "SW.39": 7,
            "SW.40": 8,
            "SW.41": 9,
        }
        for metric, value in expected.items():
            record = row(metric, day="2026-12-07", value=value)
            record["payload"].update(
                source_url=ORIGIN_DAILY,
                valid_to="2026-12-08T00:00:00Z",
            )
            self.assertEqual(compare_origin(metric, record, text, "b" * 64)["status"], "matched")
            self.assertEqual(
                compare_origin(metric, record, text.replace("12 07", "12 06"), "b" * 64)["status"],
                "origin_unavailable_or_changed",
            )

    def test_instant_fields_and_rounding(self):
        for metric, field, value, url in (
            ("SW.06", "proton_speed", 400.1234567, ORIGIN_WIND),
            ("SW.07", "proton_density", 5.0, ORIGIN_WIND),
            ("SW.08", "proton_temperature", 10000.0, ORIGIN_WIND),
            ("SW.09", "bt", 4.0, ORIGIN_MAG),
            ("SW.10", "bz_gsm", -2.0, ORIGIN_MAG),
        ):
            record = row(metric, value=round(value, 6))
            record["payload"].update(
                source_url=url,
                extra={"sample_time": "2026-12-08T06:00:00Z", "spacecraft": "ACE"},
            )
            data = [
                {
                    "time_tag": "2026-12-08T06:00:00Z",
                    "source": "ACE",
                    "active": True,
                    field: value,
                }
            ]
            self.assertEqual(compare_origin(metric, record, data, "b" * 64)["status"], "matched")

    def test_early_all_fields_and_missing_minutes(self):
        start = dt.datetime(2026, 12, 7, 15, tzinfo=UTC)
        data = [
            {
                "time_tag": (start + dt.timedelta(minutes=i)).isoformat(),
                "active": True,
                "source": "ACE",
                "proton_speed": 400,
                "proton_density": 5,
                "proton_temperature": 10000,
                "bt": 4,
                "bz_gsm": -2 if i % 2 else 2,
                "by_gsm": 1,
            }
            for i in range(360)
        ]
        values = (400, 400, 5, 5, 10000, 1.338097538952, 4, 4, 0, -2, 1, 50)
        for number, value in enumerate(values, 21):
            metric = f"SW.{number}"
            record = row(metric, value=round(value, 10))
            record["payload"].update(
                source_url=ORIGIN_ROUTES[metric][1],
                valid_from=start.isoformat(),
                valid_to=(start + dt.timedelta(hours=6)).isoformat(),
                coverage={
                    "expected_samples": 360,
                    "valid_samples": 360,
                    "complete_time_window": True,
                },
                extra={"spacecraft": ["ACE"]},
            )
            self.assertEqual(compare_origin(metric, record, data, "b" * 64)["status"], "matched")
            self.assertEqual(
                compare_origin(metric, record, data[:-1], "b" * 64)["status"],
                "origin_unavailable_or_changed",
            )
        self.assertEqual(set(ORIGIN_ROUTES), set(IDS))

    def test_goes_peak_and_scale_evidence(self):
        stamp = "2026-12-08T06:00:00Z"
        for metric, energy, flux, expected in (
            ("SW.03", "0.1-0.8nm", 1e-5, 1e-5),
            ("SW.17", "0.1-0.8nm", 1e-5, "R1"),
            ("SW.16", ">=10mev", 100, "S2"),
            ("SW.18", ">=10mev", 100, 100),
            ("SW.19", ">=2mev", 250, 250),
            ("SW.04", None, None, "M1.0"),
        ):
            record = row(metric, value=expected if not isinstance(expected, str) else None)
            p = record["payload"]
            if isinstance(expected, str):
                p["value_text"] = expected
            p.update(
                source_url=ORIGIN_ROUTES[metric][1],
                coverage={"from": stamp, "through": stamp, "samples": 1},
                extra={"peak_time": stamp, "satellite_at_peak": 19, "channel": energy},
            )
            data = [
                {
                    "time_tag": stamp,
                    "max_time": stamp,
                    "satellite": 19,
                    "energy": energy,
                    "flux": flux,
                    "max_class": "M1.0",
                }
            ]
            self.assertEqual(compare_origin(metric, record, data, "b" * 64)["status"], "matched")
            data[0]["satellite"] = 18
            self.assertEqual(
                compare_origin(metric, record, data, "b" * 64)["status"],
                "origin_unavailable_or_changed",
            )

    def test_dst_query_and_minimum(self):
        params = {
            "id": "hour_dst",
            "parameters": "dstValue",
            "time.min": "2026-12-08T00:00:00Z",
            "time.max": "2026-12-08T07:00:00Z",
            "format": "csv",
        }
        url = DST_URL + "?" + urllib.parse.urlencode(params)
        self.assertTrue(origin_url_allowed(url))
        self.assertFalse(origin_url_allowed(url + "&id=other"))
        self.assertFalse(origin_url_allowed(url.replace("kyoto-u.ac.jp", "example.invalid")))
        record = row("SW.14", value=-20)
        record["payload"].update(
            source_url=url,
            coverage={"samples": 2, "expected_samples": 24, "complete_time_window": False},
        )
        data = "2026-12-08T00:29:30Z,-10\n2026-12-08T01:29:30Z,-20\n"
        self.assertEqual(compare_origin("SW.14", record, data, "b" * 64)["status"], "matched")
        self.assertEqual(
            compare_origin("SW.14", record, data.replace("-20", "-21"), "b" * 64)["status"],
            "value_mismatch",
        )

    def test_tec_exact_file_grid_and_quality(self):
        stamp = "2026-12-08T06:00:00Z"
        url = TEC_BASE + "glotec_icao_20261208T060000Z.geojson"
        record = row("SW.20", value=8.25)
        record["location_id"] = record["payload"]["location_id"] = "glotec:33.75,137.5"
        record["payload"].update(
            source_url=url,
            valid_from=stamp,
            valid_to=stamp,
            extra={"analysis_time_utc": stamp, "quality_flag": 2},
        )
        feature = {
            "geometry": {"type": "Point", "coordinates": [137.5, 33.75]},
            "properties": {"tec": 8.25, "quality_flag": 2},
        }
        data = {
            "time_tag": stamp,
            "type": "FeatureCollection",
            "features": [feature] + [{} for _ in range(5183)],
        }
        self.assertEqual(compare_origin("SW.20", record, data, "b" * 64)["status"], "matched")
        feature["properties"]["quality_flag"] = 3
        self.assertEqual(
            compare_origin("SW.20", record, data, "b" * 64)["status"],
            "origin_unavailable_or_changed",
        )

    def test_goes_saved_window_is_not_extended_by_late_publication(self):
        stamp = "2026-12-08T05:00:00Z"
        record = row("SW.03", value=1e-5)
        record["payload"].update(
            source_url=ORIGIN_ROUTES["SW.03"][1],
            coverage={"from": stamp, "through": stamp, "samples": 1},
            extra={"peak_time": stamp, "satellite_at_peak": 19, "channel": "0.1-0.8nm"},
        )
        original = {"time_tag": stamp, "satellite": 19, "energy": "0.1-0.8nm", "flux": 1e-5}
        late = {**original, "time_tag": "2026-12-08T06:00:00Z", "flux": 2e-5}
        result = compare_origin("SW.03", record, [original, late], "c" * 64)
        self.assertEqual(result["status"], "matched")
        self.assertEqual(result["outside_saved_window"], 1)
        self.assertFalse(result["original_hash_matches"])
        result = compare_origin("SW.03", record, [late], "c" * 64)
        self.assertEqual(result["status"], "origin_unavailable_or_changed")
        self.assertEqual(result["comparison_reason"], "saved window coverage mismatch")
        changed = {**original, "satellite": 18}
        result = compare_origin("SW.03", record, [changed], "c" * 64)
        self.assertEqual(result["status"], "origin_unavailable_or_changed")
        self.assertEqual(result["comparison_reason"], "saved peak time or satellite mismatch")

    def test_dst_rejects_wrong_hour_timestamp(self):
        params = {
            "id": "hour_dst",
            "parameters": "dstValue",
            "time.min": "2026-12-08T00:00:00Z",
            "time.max": "2026-12-08T07:00:00Z",
            "format": "csv",
        }
        record = row("SW.14", value=-20)
        record["payload"].update(
            source_url=DST_URL + "?" + urllib.parse.urlencode(params),
            coverage={"samples": 1, "expected_samples": 24, "complete_time_window": False},
        )
        with self.assertRaisesRegex(ValueError, "DST sample timestamp"):
            compare_origin("SW.14", record, "2026-12-08T00:00:00Z,-20", "b" * 64)


if __name__ == "__main__":
    unittest.main()
