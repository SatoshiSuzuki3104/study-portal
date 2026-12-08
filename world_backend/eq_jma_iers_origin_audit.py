"""Independent read-only origin checks for the ten JMA/IERS EQ metrics."""

import datetime as dt
import hashlib
import math
import os
import re
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as et
from collections import Counter
from html import unescape

from collect import OPENER
from eq_inventory import assess, catalog, latest_row
from nexus_core import JST

FEED = "https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml"
LONG_PERIOD = "https://www.data.jma.go.jp/eew/data/ltpgm_explain/data/past/past_list.html"
VOLCANO = "https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506"
LEVEL = "https://www.data.jma.go.jp/vois/data/report/activity_info/506.html"
TSUNAMI = "https://www.jma.go.jp/jma/press/2607/28a/202607281730.html"
IERS = "https://data.iers.org/products/eop/rapid/daily/finals2000A.daily"
IDS = {"EQ.03", "EQ.04", "EQ.06", "EQ.07", *[f"EQ.{i:02}" for i in range(10, 16)]}
QUAKES = {"EQ.03", "EQ.04", "EQ.06", "EQ.07"}
RANK = ["1", "2", "3", "4", "5-", "5+", "6-", "6+", "7"]
KINKI = {"滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"}


class OriginUnavailableError(ValueError):
    """A current origin cannot establish the stored value."""


def fetch(url):
    parsed = urllib.parse.urlparse(url)
    bulletin = (
        parsed.scheme == "https"
        and parsed.netloc == "www.data.jma.go.jp"
        and re.fullmatch(
            r"/developer/xml/data/[^/]*(?:VXSE53|VTSE41|VTSE51|VTSE52|VFVO52|VFVO56)[^/]*\.xml",
            parsed.path,
        )
        and not parsed.query
        and not parsed.fragment
    )
    if url not in {FEED, LONG_PERIOD, VOLCANO, LEVEL, TSUNAMI, IERS} and not bulletin:
        raise ValueError("origin URL not allowed")
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS-EQ-Origin-Audit/1"})
    with OPENER.open(req, timeout=30) as response:
        raw = response.read(8_000_001)
    if not raw or len(raw) > 8_000_000:
        raise OriginUnavailableError("empty or oversized response")
    print("origin", parsed.hostname, hashlib.sha256(raw).hexdigest())
    return raw


def xml_root(raw):
    root = et.fromstring(raw)
    # Strip namespaces only for local-name paths; do not reuse collector parsers.
    for node in root.iter():
        node.tag = node.tag.rsplit("}", 1)[-1]
    return root


def instant(value):
    stamp = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("missing time zone")
    return stamp


def content(node, path):
    return (node.findtext(path) or "").strip()


def quake_links(raw):
    root = xml_root(raw)
    if root.tag != "feed":
        raise ValueError("not an Atom feed")
    links = set()
    for link in root.findall("entry/link"):
        url = link.get("href", "")
        p = urllib.parse.urlparse(url)
        if (
            p.scheme == "https"
            and p.netloc == "www.data.jma.go.jp"
            and re.fullmatch(r"/developer/xml/data/[^/]*VXSE53[^/]*\.xml", p.path)
            and not p.query
            and not p.fragment
        ):
            links.add(url)
    if len(links) > 150:
        raise OriginUnavailableError("feed exceeds audit limit")
    return sorted(links)


def quake_values(raws, day, expected_ids):
    latest = {}
    for raw in raws:
        node = xml_root(raw)
        if node.tag != "Report" or content(node, "Control/Status") != "通常":
            continue
        eid = content(node, "Head/EventID")
        issue = instant(content(node, "Head/ReportDateTime") or content(node, "Control/DateTime"))
        action = content(node, "Head/InfoType")
        if not eid or action not in {"発表", "訂正", "取消"}:
            raise ValueError("invalid report identity")
        previous = latest.get(eid)
        if previous is None or issue > previous[0] or (issue == previous[0] and action == "取消"):
            latest[eid] = issue, action, node
    events = []
    for eid, (_, action, node) in latest.items():
        if action == "取消":
            continue
        origin = content(node, "Body/Earthquake/OriginTime")
        obs = node.find("Body/Intensity/Observation")
        if not origin or obs is None or instant(origin).astimezone(JST).date() != day:
            continue
        grade = content(obs, "MaxInt")
        if grade not in RANK:
            raise ValueError("invalid intensity")
        mag_text = content(node, "Body/Earthquake/Magnitude")
        mag = float(mag_text) if re.fullmatch(r"\d+(?:\.\d+)?", mag_text) else None
        if mag is not None and not 0 <= mag <= 10:
            raise ValueError("invalid magnitude")
        prefs = obs.findall("Pref")
        near = any(content(p, "Name") in KINKI and content(p, "MaxInt") in RANK for p in prefs)
        events.append((eid, grade, mag, bool(prefs), near))
    if not expected_ids or {e[0] for e in events} != set(expected_ids):
        raise OriginUnavailableError("retained feed event set changed")
    result = {
        "EQ.03": len(events),
        "EQ.07": max((e[1] for e in events), key=RANK.index),
    }
    if all(e[2] is not None for e in events):
        result["EQ.06"] = max(e[2] for e in events)
    if all(e[3] for e in events):
        result["EQ.04"] = sum(e[4] for e in events)
    return result


def decode_html(raw):
    for encoding in ("utf-8-sig", "cp932"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ValueError("unknown HTML encoding")


def compact(html):
    pattern = r"<(?:script|style)\b[^>]*>.*?</(?:script|style)\s*>"
    html = re.sub(pattern, " ", html, flags=re.I | re.S)
    text = unescape(re.sub(r"<[^>]+>", " ", html))
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", text))


def table_rows(html):
    # Fail closed on unsupported table layout rather than guess column alignment.
    for table in re.findall(r"<table\b[^>]*>(.*?)</table\s*>", html, re.I | re.S):
        rows = []
        for row in re.findall(r"<tr\b[^>]*>(.*?)</tr\s*>", table, re.I | re.S):
            cells = []
            for attrs, value in re.findall(r"<t[dh]\b([^>]*)>(.*?)</t[dh]\s*>", row, re.I | re.S):
                if re.search(r"\b(?:rowspan|colspan)\s*=", attrs, re.I):
                    spans = re.findall(r"\b(?:rowspan|colspan)\s*=\s*[\"']?(\d+)", attrs, re.I)
                    if not spans or any(int(span) != 1 for span in spans):
                        cells.append(None)
                        continue
                cells.append(compact(value))
            rows.append(cells)
        yield rows


def longperiod_value(raw, day):
    grades = []
    for table in table_rows(decode_html(raw)):
        columns = None
        for row in table:
            if "発生日時" in row and "長周期地震動階級" in row:
                columns = row.index("発生日時"), row.index("長周期地震動階級")
                continue
            if columns is None or not any(row):
                continue
            if None in row or max(columns) >= len(row):
                raise OriginUnavailableError("unsupported long-period table layout")
            stamp = re.fullmatch(r"(\d{4})年(\d+)月(\d+)日\d+時\d+分", row[columns[0]])
            grade = re.fullmatch(r"階級([1-4])", row[columns[1]])
            if not stamp or not grade:
                raise OriginUnavailableError("unrecognized long-period row")
            if dt.date(*map(int, stamp.groups())) == day:
                grades.append(int(grade[1]))
    if not grades:
        raise OriginUnavailableError("no retained matching positive-class report")
    return max(grades)


def volcano_value(raw, day):
    html = decode_html(raw)
    visible = compact(html)
    if "桜島の日別地震回数表" not in visible:
        raise ValueError("wrong volcano table")
    dates = re.findall(r"(\d{4})年(\d+)月(\d+)日\d+時作成", visible)
    if len(set(dates)) != 1:
        raise OriginUnavailableError("ambiguous publication date")
    publication = dt.date(*map(int, dates[0]))
    if not 0 < (publication - day).days <= 65:
        raise OriginUnavailableError("outside completed publication dates")
    matches = []
    for table in table_rows(html):
        headers = None
        for row in table:
            if "月/日" in row:
                headers = row
            elif "地震回数" in row and headers is not None:
                if None in headers or None in row or len(row) != len(headers):
                    raise OriginUnavailableError("unsupported volcano table layout")
                for col, header in enumerate(headers):
                    date_match = re.fullmatch(r"(\d{1,2})/(\d{1,2})", header)
                    if date_match and tuple(map(int, date_match.groups())) == (day.month, day.day):
                        if not re.fullmatch(r"\d+", row[col]):
                            raise OriginUnavailableError("missing daily observation")
                        matches.append(int(row[col]))
    if len(matches) != 1:
        raise OriginUnavailableError("daily observation not uniquely available")
    return matches[0]


def level_value(raw):
    visible = compact(decode_html(raw))
    if "火山活動の状況(桜島)" not in visible:
        raise ValueError("wrong volcano")
    before, sep, _ = visible.partition("最近1週間以内に発表した情報")
    if not sep or "桜島の活動状況" not in before:
        raise OriginUnavailableError("current status section missing")
    levels = re.findall(r"噴火警戒レベル([1-5])(?!\d)", before.rsplit("桜島の活動状況", 1)[1])
    if len(levels) != 1:
        raise OriginUnavailableError("ambiguous current level")
    return int(levels[0])


def report_value(raw, url, metric_id, day):
    if url == TSUNAMI:
        visible = compact(decode_html(raw))
        if metric_id != "EQ.11" or day != dt.date(2026, 7, 28):
            raise ValueError("archive date mismatch")
        _, sep, rest = visible.partition("津波警報等の発表状況(7月28日16時29分発表)")
        section, boundary, _ = rest.partition("防災上の留意事項")
        if (
            not sep
            or not boundary
            or "令和8年7月28日16時27分頃の熊本県熊本地方の地震について" not in visible
            or "(津波注意報)有明・八代海" not in section
        ):
            raise OriginUnavailableError("official archived advisory not established")
        return "津波注意報発表：有明・八代海（過去の報道発表資料）"
    node = xml_root(raw)
    if node.tag != "Report" or content(node, "Control/Status") != "通常":
        raise ValueError("not a normal official report")
    code = re.search(r"(VTSE41|VTSE51|VTSE52|VFVO52|VFVO56)", url)
    if not code or (metric_id == "EQ.11") != code[1].startswith("VT"):
        raise ValueError("report type mismatch")
    issued = instant(content(node, "Head/ReportDateTime"))
    action = content(node, "Head/InfoType")
    title = content(node, "Control/Title")
    if issued.astimezone(JST).date() != day or action not in {"発表", "訂正", "取消"} or not title:
        raise OriginUnavailableError("report identity changed")
    headline = (
        content(node, "Head/Headline/Text")
        or content(node, "Body/Comment/Text")
        or content(node, "Head/Title")
    )
    return title + "（" + action + "）" + ("：" + headline[:240] if headline else "")


def lod_value(raw, day):
    mjd = (day - dt.date(1858, 11, 17)).days
    values = []
    for line in raw.decode("ascii").splitlines():
        if len(line) < 93 or not line[:2].strip().isdigit():
            continue
        if float(line[7:15]) != mjd:
            continue
        date_fields = tuple(int(line[i : i + 2]) for i in (0, 2, 4))
        if date_fields != (day.year % 100, day.month, day.day):
            raise ValueError("IERS MJD/calendar mismatch")
        if line[57] != "I" or not line[79:86].strip():
            continue
        value = float(line[79:86])
        if not math.isfinite(value) or not -30 <= value <= 30:
            raise ValueError("invalid LOD")
        values.append(value)
    if len(values) != 1:
        raise OriginUnavailableError("unique Bulletin A observed LOD not available")
    return values[0]


def check_report_identity(raw, url, payload):
    """Confirm the original published bulletin, not merely an identical summary."""
    if url == TSUNAMI:
        # A living HTML page is not an immutable bulletin; verify dated content separately.
        issued = instant(payload["issued_at"])
        expected = dt.datetime(2026, 7, 28, 16, 29, tzinfo=JST)
        if issued != expected:
            raise OriginUnavailableError("historical publication time mismatch")
        return
    reports = payload.get("extra", {}).get("reports", [])
    if not isinstance(reports, list) or not reports:
        raise OriginUnavailableError("saved bulletin evidence missing")
    latest = max(reports, key=lambda item: (instant(item["issued_at"]), item["source_url"]))
    if latest["source_url"] != url or instant(latest["issued_at"]) != instant(payload["issued_at"]):
        raise OriginUnavailableError("stored latest bulletin identity mismatch")
    node = xml_root(raw)
    issued = instant(content(node, "Head/ReportDateTime"))
    if (
        issued != instant(latest["issued_at"])
        or content(node, "Head/EventID") != latest["event_id"]
        or content(node, "Head/InfoType") != latest["action"]
        or content(node, "Control/Title") != latest["title"]
    ):
        raise OriginUnavailableError("official bulletin metadata changed")
    if hashlib.sha256(raw).hexdigest() != latest["raw_hash"]:
        raise OriginUnavailableError("official bulletin bytes changed")


def reference(metric_id, payload, now, getter, quakes):
    day = dt.date.fromisoformat(payload["local_date"])
    if metric_id in QUAKES:
        expected_ids = payload.get("extra", {}).get("event_ids")
        if not isinstance(expected_ids, list) or len(set(expected_ids)) != len(expected_ids):
            raise ValueError("invalid saved event IDs")
        return quake_values(quakes, day, expected_ids)[metric_id]
    if metric_id == "EQ.10":
        return longperiod_value(getter(LONG_PERIOD), day)
    if metric_id in {"EQ.11", "EQ.12"}:
        url = payload["source_url"]
        raw = getter(url)
        check_report_identity(raw, url, payload)
        return report_value(raw, url, metric_id, day)
    if metric_id == "EQ.13":
        return volcano_value(getter(VOLCANO), day)
    if metric_id == "EQ.14":
        if day != now.astimezone(JST).date():
            raise OriginUnavailableError("current status cannot verify past snapshot")
        return level_value(getter(LEVEL))
    if metric_id == "EQ.15":
        return lod_value(getter(IERS), day)
    raise ValueError("unexpected metric")


def matches(value, payload):
    if isinstance(value, str):
        return payload.get("value_text") == value
    stored = payload.get("value_numeric")
    return type(stored) in (float, int) and math.isclose(stored, value, rel_tol=0, abs_tol=1e-6)


def probe_origins(now, getter):
    """Exercise actual parsers on current public sources, without a stored-value claim."""
    today = now.astimezone(JST).date()
    failures = []

    def check(label, compute):
        try:
            print("PROBE", label, repr(compute()))
        except Exception as exc:
            print("PROBE_UNRESOLVED", label, type(exc).__name__)
            failures.append(label)

    def recent_lod():
        raw = getter(IERS)
        for offset in range(1, 11):
            try:
                return lod_value(raw, now.date() - dt.timedelta(days=offset))
            except OriginUnavailableError:
                continue
        raise OriginUnavailableError("no recent observed LOD")

    def latest_longperiod():
        raw = getter(LONG_PERIOD)
        dates = []
        for table in table_rows(decode_html(raw)):
            for row in table:
                for cell in row:
                    if not cell:
                        continue
                    match = re.fullmatch(r"(\d{4})年(\d+)月(\d+)日\d+時\d+分", cell)
                    if match:
                        day = dt.date(*map(int, match.groups()))
                        if day <= today:
                            dates.append(day)
        if not dates:
            raise OriginUnavailableError("no dated archive rows")
        day = max(dates)
        return str(day), longperiod_value(raw, day)

    def recent_volcano():
        raw = getter(VOLCANO)
        for offset in range(1, 8):
            day = today - dt.timedelta(days=offset)
            try:
                return str(day), volcano_value(raw, day)
            except OriginUnavailableError:
                continue
        raise OriginUnavailableError("no recent daily count")

    check("VXSE53 feed links", lambda: len(quake_links(getter(FEED))))
    check("EQ.10", latest_longperiod)
    check(
        "EQ.11 archive",
        lambda: report_value(getter(TSUNAMI), TSUNAMI, "EQ.11", dt.date(2026, 7, 28)),
    )
    check("EQ.13", recent_volcano)
    check("EQ.14", lambda: level_value(getter(LEVEL)))
    check("EQ.15", recent_lod)
    print("Origin probe unresolved", failures)
    print("Source probe only; no database comparison")
    if failures:
        raise SystemExit("origin probe has unresolved sources")



def main():
    now = dt.datetime.now(dt.timezone.utc)
    today = now.astimezone(JST).date()
    cache = {}

    def getter(url):
        if url not in cache:
            cache[url] = fetch(url)
        return cache[url]

    if os.environ.get("EQ_AUDIT_MODE") == "probe":
        probe_origins(now, getter)
        return
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    try:
        quakes = [getter(url) for url in quake_links(getter(FEED))]
    except Exception as exc:
        print("JMA feed unavailable", type(exc).__name__)
        quakes = []
    counts = Counter()
    for metric in catalog():
        metric_id = metric["id"]
        if metric_id not in IDS:
            continue
        try:
            row = latest_row(metric, today, root, headers)
            status = assess(metric, row, today)
            if status in {"INVALID", "NO_SAVED_RECORD"}:
                state = status
            else:
                value = reference(metric_id, row["payload"], now, getter, quakes)
                state = "MATCH" if matches(value, row["payload"]) else "REVIEW_DIFFERENCE"
        except Exception as exc:
            state = "ORIGIN_UNRESOLVED"
            print(metric_id, type(exc).__name__)
        counts[state] += 1
        print(metric_id, state)
    print("JMA/IERS independent origin audit", dict(counts))
    if counts["MATCH"] != len(IDS):
        raise SystemExit("EQ origin audit has unresolved checks; no values modified")


if __name__ == "__main__":
    main()
