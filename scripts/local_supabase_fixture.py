"""Smoke-test a disposable Supabase stack, never a hosted project."""

import argparse
import json
import os
import secrets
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


def create_local_account(api, anon, service, name):
    email = f"{name}@example.test"
    password = secrets.token_urlsafe(32)
    user = api.request(
        "/auth/v1/admin/users",
        service,
        body={"email": email, "password": password, "email_confirm": True},
        expected=(200, 201),
    )
    session = api.request(
        "/auth/v1/token?grant_type=password",
        anon,
        body={"email": email, "password": password},
    )
    require(session["user"]["id"] == user["id"], "Login identity mismatch")
    require(bool(session["access_token"]), "Missing local access token")
    return user["id"], session["access_token"]


def smoke_account(config):
    api = LocalApi(config["API_URL"])
    anon, service = config["ANON_KEY"], config["SERVICE_ROLE_KEY"]
    first_id, first_token = create_local_account(api, anon, service, "nexus-fixture-a")
    second_id, second_token = create_local_account(api, anon, service, "nexus-fixture-b")
    require(first_id != second_id, "Fixture account identities overlap")
    state = "/rest/v1/study_portal_state"
    query = state + "?select=user_id,revision,payload"
    history = "/rest/v1/study_portal_history?select=user_id,revision,payload&order=revision.asc"
    rpc = "/rest/v1/rpc/study_portal_commit"

    def payload(value):
        return {"synthetic": True, "study_count": value}

    def commit(token, expected, value):
        return api.request(
            rpc, anon, token=token, body={"p_expected": expected, "p_payload": value}
        )

    require(api.request(query, anon, token=first_token) == [], "First account not empty")
    require(api.request(query, anon, token=second_token) == [], "Second account not empty")
    api.request(query, anon, expected=(401, 403))
    api.request(
        rpc, anon, body={"p_expected": 0, "p_payload": payload(1)}, expected=(401, 403, 404)
    )
    first = commit(first_token, 0, payload(1))
    require(first.get("ok") is True and first.get("revision") == 1, "Initial CAS failed")
    conflict = commit(first_token, 0, payload(9))
    require(conflict.get("conflict") is True and conflict.get("ok") is False, "CAS conflict lost")
    same = commit(first_token, 1, payload(1))
    require(same.get("ok") is True and same.get("revision") == 1, "No-op changed revision")
    require(api.request(query, anon, token=second_token) == [], "Cross-account state leaked")
    require(
        api.request(query + "&user_id=eq." + first_id, anon, token=second_token) == [],
        "Explicit cross-account query leaked",
    )
    api.request(
        state,
        anon,
        token=first_token,
        body={"user_id": second_id, "revision": 1, "payload": payload(99)},
        expected=(401, 403),
    )
    require(api.request(query, anon, token=second_token) == [], "Cross-account insert persisted")
    second = commit(second_token, 0, payload(100))
    require(second.get("ok") is True and second.get("revision") == 1, "Second CAS failed")
    for revision in range(1, 13):
        result = commit(first_token, revision, payload(revision + 1))
        require(
            result.get("ok") is True and result.get("revision") == revision + 1,
            "Sequential CAS revision failed",
        )
    stale = commit(first_token, 1, payload(999))
    require(stale.get("conflict") is True and stale.get("ok") is False, "Stale CAS succeeded")
    rows = api.request(query, anon, token=first_token)
    require(
        rows == [{"user_id": first_id, "revision": 13, "payload": payload(13)}],
        "First account readback failed",
    )
    rows = api.request(query, anon, token=second_token)
    require(
        rows == [{"user_id": second_id, "revision": 1, "payload": payload(100)}],
        "Second account readback failed",
    )
    rows = api.request(history, anon, token=first_token)
    require(
        rows
        == [
            {"user_id": first_id, "revision": revision, "payload": payload(revision)}
            for revision in range(3, 13)
        ],
        "Ten-revision retention failed",
    )
    require(api.request(history, anon, token=second_token) == [], "Cross-account history leaked")
    append_rpc = "/rest/v1/rpc/study_portal_append"
    second_version = api.request(state + "?select=revision,updated_at", anon, token=second_token)[0]
    leaves = {"diaryStudy": {"items": {"2000-01-01": {"summary": "fixture"}}}}
    patch = {
        "p_expected": second_version["revision"],
        "p_updated_at": second_version["updated_at"],
        "p_additions": leaves,
    }
    api.request(append_rpc, anon, body=patch, expected=(401, 403, 404))
    first_version = api.request(state + "?select=revision,updated_at", anon, token=first_token)[0]
    wrong_owner = api.request(
        append_rpc,
        anon,
        token=second_token,
        body=patch
        | {"p_expected": first_version["revision"], "p_updated_at": first_version["updated_at"]},
    )
    require(wrong_owner.get("conflict") is True, "Cross-account revision was accepted")
    added = api.request(append_rpc, anon, token=second_token, body=patch)
    require(added.get("ok") is True and added.get("revision") == 2, "Append failed")
    require(
        api.request(append_rpc, anon, token=second_token, body=patch).get("conflict") is True,
        "Stale append succeeded",
    )
    current = {
        "p_expected": 2,
        "p_updated_at": added["updated_at"],
        "p_additions": {
            "answers": {"synthetic-new": ["fixture"]},
            "diaryStudy": {"items": {"2000-01-01": {"summary": "overwrite"}}},
        },
    }
    api.request(append_rpc, anon, token=second_token, body=current, expected=(400,))
    require(
        api.request(query, anon, token=second_token)
        == [{"user_id": second_id, "revision": 2, "payload": payload(100) | leaves}],
        "Rejected append changed data or did not preserve old entries",
    )
    require(
        api.request(history, anon, token=second_token)
        == [{"user_id": second_id, "revision": 1, "payload": payload(100)}],
        "Append did not preserve the previous revision",
    )
    print(
        json.dumps(
            {
                "mode": "disposable local account fixture",
                "accounts": 2,
                "history_revisions": len(rows),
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
                "record_id",
                "metric_id",
                "local_date",
                "source_id",
                "data_type",
                "location_id",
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
            "https://project.supabase.co",
            "http://192.168.1.1:54321",
            "http://localhost.evil.test:54321",
            "http://127.0.0.1:54321@evil.test",
            "http://user@localhost:54321",
            "http://127.0.0.1:54321/path",
            "http://localhost:54321?x=1",
            "http://localhost:54321#x",
            "http://localhost",
            "https://localhost:54321",
            "http://[::1]:54321",
            "http://localhost:65536",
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
    if (
        not (workdir / "supabase" / "config.toml").is_file()
        or not (workdir / ".nexus-disposable-fixture").is_file()
    ):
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
    config = read_status(result.stdout)
    smoke(config)
    smoke_account(config)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
