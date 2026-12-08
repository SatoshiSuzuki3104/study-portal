import datetime as dt
import io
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
