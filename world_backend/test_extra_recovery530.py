import datetime as dt
import io
import importlib
import re
from pathlib import Path
import json
import unittest
import urllib.parse
from unittest.mock import patch

import recovery530 as recovery


class RecoveryTests(unittest.TestCase):
    def test_write_gate(self):
        env = {"WORLD_520_ENABLED": "true"}
        self.assertEqual(recovery.resolve_mode("520", "collect", {}), "probe")
        self.assertEqual(recovery.resolve_mode("520", "collect", env), "collect")
        self.assertEqual(recovery.resolve_mode("520", "probe", env), "probe")
        with self.assertRaises(ValueError):
            recovery.resolve_mode("520", "invalid", {})

    def test_recovery_routes_and_workflow_matrix_agree(self):
        workflow = (
            Path(__file__).resolve().parents[1]
            / ".github/workflows/world530-recovery.yml"
        ).read_text()
        entries = re.findall(r"\{family: '(\d+)', source: ([a-z0-9_]+)\}", workflow)
        expected = {
            (family, source)
            for family, sources in recovery.TARGETS.items()
            for source in sources
        }
        self.assertEqual(set(entries), expected)
        self.assertEqual(len(entries), len(expected))
        for family, sources in recovery.TARGETS.items():
            adapter = importlib.import_module("extra" + family)
            for source in sources:
                self.assertIn(source, adapter.ROUTES)
                self.assertTrue(adapter.ROUTES[source])
                self.assertEqual(recovery.resolve_mode(family, "collect", {}), "probe")

    def test_bottom_up_recovery_routes(self):
        required = {
            "516": {"wb_environment516"},
            "518": {"wb_digital518", "wb_labor518", "wb_agriculture518"},
            "519": {"wb_trade519", "wb_urban519", "wb_biodiversity519", "wb_labor519"},
            "521": {"cpc_ao521", "cpc_aao521", "cpc_nao521", "cpc_pna521"},
        }
        for family, sources in required.items():
            self.assertTrue(sources.issubset(recovery.TARGETS[family]))

    def test_source_specific_audit(self):
        rows = [{"metric_id": "EQ.16", "local_date": "2026-12-07"}]
        env = {
            "WORLD_SUPABASE_URL": "https://example.supabase.co",
            "WORLD_SUPABASE_SECRET": "sb_secret_test",
        }
        response = io.BytesIO(json.dumps(rows).encode())
        start = dt.date(2026, 11, 8)
        end = dt.date(2026, 12, 8)
        with patch.dict(recovery.os.environ, env, clear=True):
            with patch.object(recovery.c.OPENER, "open", return_value=response) as opened:
                result = recovery.audit("usgs_world520", ["EQ.16", "EQ.17"], start, end)
        url = opened.call_args.args[0].full_url
        query = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
        self.assertEqual(query["source_id"], ["eq.usgs_world520"])
        self.assertEqual(result, {"EQ.16": {"2026-12-07"}, "EQ.17": set()})


if __name__ == "__main__":
    unittest.main()
