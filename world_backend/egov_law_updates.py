"""SOC.15: e-Gov published update lists; dates are not interchangeable."""

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from nexus_core import JST, UTC, iso, sha
from nexus_records import build_record

SOURCE = "egov_law_updates"
DOC = "https://laws.e-gov.go.jp/docs/law-data-basic/8529371-law-api-v1/"
BASE = "https://laws.e-gov.go.jp/api/1/updatelawlists/"
MAX_BYTES = 8_000_000
FIELDS = (
    "LawTypeName",
    "LawNo",
    "LawName",
    "PromulgationDate",
    "AmendName",
    "AmendNo",
    "AmendPromulgationDate",
    "EnforcementDate",
    "EnforcementComment",
    "LawId",
    "LawUrl",
    "EnforcementFlg",
    "AuthFlg",
)


class NoDoctypeTreeBuilder(ET.TreeBuilder):
    def doctype(self, name, pubid, system):
        raise ValueError("DTD is not allowed")


def parse(raw, day, now, *, not_found=False):
    if not dt.date(2020, 11, 24) <= day <= now.astimezone(JST).date():
        raise ValueError("unsupported update date")
    if not raw or len(raw) > MAX_BYTES or re.search(rb"<!DOCTYPE|<!ENTITY", raw, re.I):
        raise ValueError("unsafe or invalid response")
    root = ET.fromstring(raw, parser=ET.XMLParser(target=NoDoctypeTreeBuilder()))
    if not_found:
        if (
            root.tag == "DataRoot"
            and root.findtext("Result/Code") == "1"
            and root.findtext("Result/Message")
            == "取得結果が０件でした。取得条件に誤りがないかご確認ください。"
            and root.findtext("ApplData/Date") == day.strftime("%Y%m%d")
            and root.find(".//LawNameListInfo") is None
        ):
            return []
        raise ValueError("unconfirmed e-Gov no-data response")
    if root.tag != "DataRoot" or root.findtext("Result/Code") != "0":
        raise ValueError("provider did not confirm a successful response")
    data = root.find("ApplData")
    if data is None or data.findtext("Date") != day.strftime("%Y%m%d"):
        raise ValueError("update date mismatch")
    entries = []
    seen = set()
    for node in data.findall("LawNameListInfo"):
        item = {name: (node.findtext(name) or "").strip() for name in FIELDS}
        if not item["LawId"] or not item["LawName"] or not item["LawNo"]:
            raise ValueError("missing law identity")
        for field in ("PromulgationDate", "AmendPromulgationDate", "EnforcementDate"):
            value = item[field]
            if value:
                if not re.fullmatch(r"\d{8}", value):
                    raise ValueError("unsupported provider date format")
                item[field] = dt.datetime.strptime(value, "%Y%m%d").date().isoformat()
        for field in ("EnforcementFlg", "AuthFlg"):
            if item[field] not in ("0", "1"):
                raise ValueError("unknown official status")
        key = tuple(item.values())
        if key in seen:
            raise ValueError("duplicate update entry")
        seen.add(key)
        entries.append(item)
    if not entries:
        return []
    entries.sort(key=lambda item: tuple(item.values()))
    url = BASE + day.strftime("%Y%m%d")
    names = "、".join(dict.fromkeys(item["LawName"] for item in entries[:3]))
    summary = f"更新掲載 {len(entries)}件：{names}"
    return [
        build_record(
            SOURCE,
            "SOC.15",
            day,
            "OBS",
            summary,
            "",
            now,
            hashlib.sha256(raw).hexdigest(),
            url,
            {"id": "jp-egov", "name": "日本・e-Gov法令検索", "kind": "national"},
            "公式更新一覧の掲載情報（公布・施行件数とは異なる）",
            docs_url=DOC,
            attribution="デジタル庁 e-Gov法令検索（加工）",
            adapter_version="egov-law-updates-1",
            extra={
                "date_basis": "e-Gov update list date",
                "published_entry_count": len(entries),
                "entries": entries,
                "license_url": "https://laws.e-gov.go.jp/terms",
            },
        )
    ]


def fetch(day):
    url = BASE + day.strftime("%Y%m%d")
    request = urllib.request.Request(
        url, headers={"User-Agent": "NEXUS public law update probe", "Accept": "application/xml"}
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("unexpected provider response")
        return response.read(MAX_BYTES + 1)


def read_day(day, now):
    try:
        raw = fetch(day)
    except urllib.error.HTTPError as error:
        with error:
            if error.code != 404 or error.geturl() != BASE + day.strftime("%Y%m%d"):
                raise
            return parse(error.read(MAX_BYTES + 1), day, now, not_found=True)
    return parse(raw, day, now)


def collect_days(days, now, mode):
    days = tuple(days)
    today = now.astimezone(JST).date()
    if any(not dt.date(2020, 11, 24) <= day <= today for day in days):
        raise ValueError("unsupported update date")
    if mode == "collect":
        if today in days:
            raise ValueError("only completed update dates are accepted for collection")
        if os.getenv("WORLD_EGOV_ENABLED") != "true":
            raise ValueError("WORLD_EGOV_ENABLED=true required")
        import collect
        from nexus_readback import ingest_verified

    rows = []
    for day in days:
        if mode == "collect":
            try:
                parsed = read_day(day, now)
                verified = ingest_verified(parsed)[1] if parsed else 0
            except Exception:
                collect.db_request(
                    "rpc/world500_log",
                    {
                        "p_run": {
                            "run_id": sha([SOURCE, day.isoformat(), iso(now)]),
                            "source_id": SOURCE,
                            "start_at": iso(now),
                            "end_at": iso(dt.datetime.now(UTC)),
                            "status": "failed",
                            "accepted": 0,
                            "error": "provider/ingest/readback failed",
                            "adapter_version": "egov-law-updates-1",
                        }
                    },
                )
                raise
            collect.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": sha([SOURCE, day.isoformat(), iso(now)]),
                        "source_id": SOURCE,
                        "start_at": iso(now),
                        "end_at": iso(dt.datetime.now(UTC)),
                        "status": "success" if verified else "no_data",
                        "accepted": verified,
                        "error": None,
                        "adapter_version": "egov-law-updates-1",
                    }
                },
            )
        else:
            parsed = read_day(day, now)
        rows.extend(parsed)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--days", type=int, default=1)
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    parser.add_argument("--evidence", type=Path, default=Path("egov_evidence.json"))
    args = parser.parse_args()
    now = dt.datetime.now(UTC)
    if not 1 <= args.days <= 14:
        parser.error("days must be 1–14")
    end = args.date or now.astimezone(JST).date() - dt.timedelta(days=1)
    dates = [end - dt.timedelta(days=offset) for offset in range(args.days)]
    rows = collect_days(dates, now, args.mode)
    if args.mode == "probe":
        args.evidence.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    print("e-Gov verified update date:", end, "records:", len(rows))


if __name__ == "__main__":
    main()
