"""Smoke-test a disposable Supabase stack, never a hosted project."""

import argparse
import json
import os
import shlex
import subprocess
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def local_origin(value):
    parsed = urlsplit(value)
    if (
        parsed.scheme != "http"
        or parsed.hostname not in ("localhost", "127.0.0.1")
        or parsed.username is not None
        or parsed.password is not None
        or parsed.path not in ("", "/")
        or parsed.query
        or parsed.fragment
        or not parsed.port
    ):
        raise ValueError("Only an explicit IPv4 loopback HTTP origin is allowed")
    return f"http://127.0.0.1:{parsed.port}"


def read_status(output):
    result = {}
    for line in output.splitlines():
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        if key not in ("API_URL", "ANON_KEY", "SERVICE_ROLE_KEY"):
            continue
        if key in result:
            raise ValueError("Duplicate status key")
        tokens = shlex.split(value, posix=True)
        if len(tokens) != 1 or not tokens[0]:
            raise ValueError("Invalid local status value")
        result[key] = tokens[0]
    if set(result) != {"API_URL", "ANON_KEY", "SERVICE_ROLE_KEY"}:
        raise ValueError("Local CLI status is missing required keys")
    result["API_URL"] = local_origin(result["API_URL"])
    return result


class LocalApi:
    def __init__(self, origin):
        self.origin = local_origin(origin)
        self.opener = build_opener(ProxyHandler({}), NoRedirect())
        self.requests = 0
        self.bytes_received = 0

    def request(self, path, api_key, *, token=None, body=None, expected=(200,)):
        if not path.startswith(("/rest/v1/", "/auth/v1/")):
            raise ValueError("Unexpected local API path")
        if "\\" in path or any(ord(char) < 32 for char in path):
            raise ValueError("Unsafe path")
        data = None if body is None else json.dumps(body).encode()
        headers = {"apikey": api_key, "Authorization": f"Bearer {token or api_key}"}
        if data is not None:
            headers["Content-Type"] = "application/json"
        request = Request(self.origin + path, data=data, headers=headers)
        self.requests += 1
        try:
            with self.opener.open(request, timeout=15) as response:
                status = response.status
                raw = response.read()
        except HTTPError as error:
            status = error.code
            raw = error.read()
            error.close()
        self.bytes_received += len(raw)
        if status not in expected:
            raise RuntimeError(f"Unexpected HTTP {status} for {path.split('?')[0]}")
        if status >= 400:
            return None
        return json.loads(raw) if raw else None


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def observation_table_row(record):
    columns = (
        "record_id",
        "metric_id",
        "local_date",
        "source_id",
        "data_type",
        "location_id",
        "fetched_at",
    )
    return {**{column: record[column] for column in columns}, "payload": record}


def smoke(config):
    api = LocalApi(config["API_URL"])
    anon, service = config["ANON_KEY"], config["SERVICE_ROLE_KEY"]
    record_id = "nexus-isolated-fixture-001"
    record = {
        "record_id": record_id,
        "metric_id": "FIXTURE.01",
        "local_date": "2000-01-01",
        "source_id": "synthetic-fixture-only",
        "data_type": "OBS",
        "location_id": "fixture-only",
        "fetched_at": "2000-01-01T00:00:00Z",
        "synthetic": True,
        "value": 1,
    }
    endpoint = (
        "/rest/v1/world500_records?select=record_id,revision,payload&record_id=eq." + record_id
    )
    rpc = "/rest/v1/rpc/world500_ingest"
    require(api.request(endpoint, anon) == [], "Expected an empty disposable fixture")
    require(api.request(rpc, service, body={"p_rows": [record]}) == 1, "Initial ingest failed")
    require(
        api.request(rpc, service, body={"p_rows": [record]}) == 0, "Duplicate ingest changed DB"
    )
    rows = api.request(endpoint, anon)
    require(len(rows) == 1 and rows[0]["revision"] == 1, "Initial readback failed")
    require(rows[0]["payload"] == record, "Synthetic payload changed")
    api.request(rpc, anon, body={"p_rows": [record]}, expected=(401, 403, 404))
    # The ingest RPC takes a raw payload, but a direct table insert must use
    # actual column names. Otherwise PostgREST rejects the shape before RLS.
    forbidden = {**record, "record_id": record_id + "-forbidden"}
    direct_row = observation_table_row(forbidden)
    api.request("/rest/v1/world500_records", anon, body=direct_row, expected=(401, 403))
    forbidden_endpoint = (
        "/rest/v1/world500_records?select=record_id&record_id=eq." + forbidden["record_id"]
    )
    require(api.request(forbidden_endpoint, anon) == [], "Unauthorized record was stored")
    newer = {**record, "fetched_at": "2000-01-02T00:00:00Z", "value": 2}
    require(api.request(rpc, service, body={"p_rows": [newer]}) == 1, "Revision ingest failed")
    require(api.request(rpc, service, body={"p_rows": [record]}) == 0, "Stale ingest changed DB")
    rows = api.request(endpoint, anon)
    require(len(rows) == 1 and rows[0]["revision"] == 2, "Revision readback failed")
    require(rows[0]["payload"] == newer, "Latest payload changed")
    revisions = api.request(
        "/rest/v1/world500_revisions?select=revision,payload&record_id=eq." + record_id, anon
    )
    require(len(revisions) == 1 and revisions[0]["revision"] == 1, "Revision history missing")
    require(revisions[0]["payload"] == record, "Revision history changed")
    jobs = api.request("/rest/v1/world502_backfill_jobs?select=*&limit=1", anon)
    require(jobs == [], "Backfill table missing or nonempty")
    print(
        json.dumps(
            {
                "mode": "disposable local synthetic DB",
                "requests": api.requests,
                "response_bytes": api.bytes_received,
                "result": "PASS",
            }
        )
    )


class GuardTests(unittest.TestCase):
    def test_direct_insert_uses_real_columns(self):
        record = dict.fromkeys(
            (
                "record_id", "metric_id", "local_date", "source_id", "data_type", "location_id",
                "fetched_at",
            ),
            "fixture",
        )
        record.update(synthetic=True, value=1)
        direct = observation_table_row(record)
        self.assertEqual(set(direct), set(record) - {"synthetic", "value"} | {"payload"})
        self.assertEqual(direct["payload"], record)

    def test_loopback(self):
        self.assertEqual(local_origin("http://localhost:54321/"), "http://127.0.0.1:54321")

    def test_reject_nonlocal(self):
        bad = [
            "https://project.supabase.co", "http://192.168.1.1:54321",
            "http://localhost.evil.test:54321", "http://127.0.0.1:54321@evil.test",
            "http://user@localhost:54321", "http://127.0.0.1:54321/path",
            "http://localhost:54321?x=1", "http://localhost:54321#x", "http://localhost",
            "https://localhost:54321", "http://[::1]:54321", "http://localhost:65536",
        ]
        for value in bad:
            with self.subTest(value=value), self.assertRaises(ValueError):
                local_origin(value)

    def test_status(self):
        config = read_status('API_URL="http://localhost:54321"\nANON_KEY="a"\nSERVICE_ROLE_KEY="b"')
        self.assertEqual(config["API_URL"], "http://127.0.0.1:54321")
        self.assertEqual(config["ANON_KEY"], "a")
        with self.assertRaises(ValueError):
            read_status('API_URL="https://host.supabase.co"\nANON_KEY=a\nSERVICE_ROLE_KEY=b')
        with self.assertRaises(ValueError):
            read_status("ANON_KEY=a\nANON_KEY=b")

    def test_real_loopback_http_and_redirect_denial(self):
        seen = []

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):  # noqa: N802 - stdlib override
                seen.append(self.path)
                if self.path.endswith("redirect"):
                    self.send_response(302)
                    self.send_header("Location", "https://example.invalid/never-request")
                    self.end_headers()
                else:
                    self.send_response(200)
                    self.end_headers()
                    self.wfile.write(b"[]")

            def log_message(self, *_args):
                pass

        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                api = LocalApi(f"http://127.0.0.1:{server.server_port}")
                self.assertEqual(api.request("/rest/v1/records", "fixture"), [])
                with self.assertRaisesRegex(RuntimeError, "HTTP 302"):
                    api.request("/rest/v1/redirect", "fixture")
                with self.assertRaises(ValueError):
                    api.request("https://example.invalid/", "fixture")
                self.assertEqual(seen, ["/rest/v1/records", "/rest/v1/redirect"])
                self.assertEqual(api.requests, 2)
            finally:
                server.shutdown()
                thread.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--workdir", type=Path)
    args = parser.parse_args()
    if args.self_test:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(GuardTests)
        return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1
    if args.workdir is None or os.environ.get("NEXUS_DISPOSABLE_LOCAL_DB") != "1":
        parser.error("Explicit disposable local DB opt-in and workdir are required")
    workdir = args.workdir.resolve()
    if not (workdir / "supabase" / "config.toml").is_file() or not (
        workdir / ".nexus-disposable-fixture"
    ).is_file():
        parser.error("Expected a freshly initialized local Supabase workdir with fixture marker")
    result = subprocess.run(
        ["supabase", "status", "-o", "env"],
        cwd=workdir,
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    if result.returncode:
        raise RuntimeError("Local CLI status failed")
    smoke(read_status(result.stdout))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
