"""Official municipal feed counts and recurring meteor shower calendar."""

import argparse, datetime as dt, email.utils, hashlib, json, os, sys, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from collections import defaultdict
import collect as c
import nao_meteor_calendar as nao_calendar

VERSION = "5.1.1"
NAO = "https://www.nao.ac.jp/astro/basic/major-meteor-shower.html"
SOURCES = {
    "meteor_calendar511": (NAO, NAO, "国立天文台 主な流星群（一般的な活動期間）"),
    "osaka_press511": (
        "https://www.city.osaka.lg.jp/hodoshiryo/rss.xml",
        "https://www.city.osaka.lg.jp/main/site_policy/0000000148.html",
        "大阪市 報道発表RSS（CC BY）",
    ),
    "suita_news511": (
        "https://www.city.suita.osaka.jp/news.rss",
        "https://www.city.suita.osaka.jp/about/rss.html",
        "吹田市 公式新着RSS（件数のみ）",
    ),
}
ROUTES = {
    "meteor_calendar511": (
        "AST.30",
        "",
        "CALC",
        "国立天文台の一般的な活動期間・極大日目安（年別予報ではない）",
    ),
    "osaka_press511": (
        "SOC.12",
        "件",
        "DERIVED",
        "公式報道発表RSS内の日付別掲載件数（全行政発表ではない）",
    ),
    "suita_news511": (
        "SOC.13",
        "件",
        "DERIVED",
        "公式新着RSS内の日付別掲載件数（報道発表に限定しない）",
    ),
}
# Recurring date ranges and approximate peak dates, not annual forecasts.
SHOWERS = [
    ("しぶんぎ座", (12, 28), (1, 12), (1, 4)),
    ("4月こと座", (4, 14), (4, 30), (4, 22)),
    ("みずがめ座η", (4, 19), (5, 28), (5, 6)),
    ("みずがめ座δ南", (7, 12), (8, 23), (7, 31)),
    ("ペルセウス座", (7, 17), (8, 24), (8, 13)),
    ("10月りゅう座", (10, 6), (10, 10), (10, 9)),
    ("オリオン座", (10, 2), (11, 7), (10, 21)),
    ("おうし座南", (9, 20), (11, 20), (11, 5)),
    ("おうし座北", (10, 20), (12, 10), (11, 12)),
    ("しし座", (11, 6), (11, 30), (11, 18)),
    ("ふたご座", (12, 4), (12, 20), (12, 14)),
]


# Reviewed annual forecasts from NAOJ. Approximate hours, not observed events.
# Explicit review date prevents replay as a forecast known before this review.
ANNUAL_REVIEW = dt.date(2026, 12, 8)
ANNUAL_PEAKS = {
    (2026, "しぶんぎ座"): (
        "2026-01-04 06:00",
        "https://www.nao.ac.jp/astro/sky/2026/01-topics02.html",
    ),
    (2026, "ペルセウス座"): (
        "2026-08-13 11:00",
        "https://www.nao.ac.jp/astro/sky/2026/08-topics03.html",
    ),
    (2026, "ふたご座"): (
        "2026-12-14 23:00",
        "https://www.nao.ac.jp/astro/sky/2026/12-topics02.html",
    ),
    (2027, "しぶんぎ座"): (
        "2027-01-04 12:00",
        "https://www.nao.ac.jp/astro/sky/2027/01-topics03.html",
    ),
}


def annual_reference(name, day, today):
    if today < ANNUAL_REVIEW:
        return None
    year = day.year + (name == "しぶんぎ座" and day.month == 12)
    entry = ANNUAL_PEAKS.get((year, name))
    if entry is None:
        return None
    peak, url = entry
    return {
        "name": name + "流星群",
        "peak_approx_jst": peak,
        "source_url": url,
        "reviewed_on": ANNUAL_REVIEW.isoformat(),
        "kind": "published_annual_forecast_reference",
        "observed": False,
    }


def install():
    c.register_source_metadata(SOURCES)


def rec(s, d, v, now, digest, extra, quality):
    m, u, k, f = ROUTES[s]
    r = c.record(
        s,
        m,
        d,
        k,
        v,
        u,
        now,
        digest,
        SOURCES[s][0],
        {"id": s, "name": SOURCES[s][2], "kind": "calendar" if k == "CALC" else "municipality"},
        quality,
        extra={"formula": f, **extra},
    )
    r["adapter_version"] = VERSION
    return r


def meteor(now, days, *, live=False, dates=None):
    today = now.astimezone(c.JST).date()
    if live and dates is not None:
        raise ValueError("explicit dates require offline calendar mode")
    if dates is None:
        dates = [today + dt.timedelta(days=i) for i in range(1 - days, 8)]
    references, statuses = nao_calendar.load_references(today, days, SHOWERS) if live else ({}, {})
    out = []
    for d in dates:
        md = (d.month, d.day)
        active = []
        annual = []
        checked = {}
        for n, a, b, p in SHOWERS:
            if a <= md <= b if a <= b else md >= a or md <= b:
                active.append(
                    {
                        "name": n + "流星群",
                        "start": f"{a[0]}/{a[1]}",
                        "end": f"{b[0]}/{b[1]}",
                        "peak_approx": f"{p[0]}/{p[1]}",
                    }
                )
                year = d.year + int(a > b and md >= a and p[0] < a[0])
                key = f"{year}-{p[0]:02}"
                if live:
                    checked[key] = statuses.get(key, "calendar_unavailable")
                reference = references.get((year, n)) or annual_reference(n, d, today)
                if reference is not None:
                    annual.append(reference)
        val = (
            "／".join(x["name"] + "（極大目安 " + x["peak_approx"] + "）" for x in active)
            or "主要11群の一般活動期間外"
        )
        if annual:
            val += " ｜ 年別公表予報（参考）: " + "／".join(
                x["name"] + " " + x["peak_approx_jst"] + "頃 JST" for x in annual
            )
        out.append(
            rec(
                "meteor_calendar511",
                d,
                val,
                now,
                c.sha([VERSION, SHOWERS, annual, checked]),
                {
                    "active": active,
                    "annual_forecast": False,
                    "annual_references": annual,
                    "annual_calendar_status": checked,
                },
                "一般活動暦。年別公表予報は別欄の参考情報であり観測数ではない",
            )
        )
    return out


def local(tag):
    return tag.rsplit("}", 1)[-1]


def timestamp(v):
    v = v.strip()
    if len(v) == 10:
        return dt.date.fromisoformat(v), None
    try:
        t = dt.datetime.fromisoformat(v.replace("Z", "+00:00"))
    except ValueError:
        t = email.utils.parsedate_to_datetime(v)
    if t.tzinfo is None:
        raise ValueError("RSS timestamp lacks timezone")
    return t.astimezone(c.JST).date(), t


def feed_rows(raw, s, now, days, digest):
    if b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
        raise ValueError("XML declaration not allowed")
    root = ET.fromstring(raw)
    if local(root.tag) not in ("rss", "RDF", "feed"):
        raise ValueError("not RSS/Atom")
    host = urllib.parse.urlsplit(SOURCES[s][0]).hostname
    items = {}
    today = now.astimezone(c.JST).date()
    entries = [x for x in root.iter() if local(x.tag) in ("item", "entry")]
    if not entries:
        raise ValueError("empty feed; no zero inserted")
    for x in entries:
        fields = defaultdict(list)
        for ch in x:
            fields[local(ch.tag)].append(ch)
        link = next(
            (
                e.get("href") or (e.text or "").strip()
                for e in fields["link"]
                if e.get("rel", "alternate") == "alternate"
            ),
            None,
        )
        if not link:
            raise ValueError("feed link missing")
        link = urllib.parse.urljoin(SOURCES[s][0], link)
        p = urllib.parse.urlsplit(link)
        if p.scheme not in ("https", "http") or p.hostname != host or p.username or p.password:
            raise ValueError("unexpected feed item host")
        link = urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, p.query, ""))
        chosen = next(
            (
                (key, fields[key][0].text)
                for key in ("pubDate", "published", "date", "updated")
                if fields[key] and fields[key][0].text
            ),
            None,
        )
        if not chosen:
            raise ValueError("feed item date missing")
        basis, v = chosen
        d, t = timestamp(v)
        if d > today or t is not None and t > now:
            continue
        # Prefer one official article per URL. Conflicting dates are ambiguous, not silently reassigned.
        if link in items and items[link] != (d, basis):
            raise ValueError("conflicting dates for same feed link")
        title = fields["title"][0].text.strip() if fields["title"] and fields["title"][0].text else None
        published_at = t.isoformat() if t is not None else None
        item = {"date": d, "date_basis": basis, "title": title, "published_at": published_at}
        if link in items and items[link] != item:
            raise ValueError("conflicting dates or titles for same feed link")
        items[link] = item
    if not items:
        raise ValueError("no valid feed items")
    oldest = min(item["date"] for item in items.values())
    start = today - dt.timedelta(days=days - 1)
    groups = defaultdict(list)
    for url, item in items.items():
        d = item["date"]
        if start <= d <= today:
            groups[d].append((url, item))
    out = []
    for d, values in sorted(groups.items()):
        # Feed retention may truncate the oldest date; do not save it as a day total.
        # A count is explicitly a feed snapshot, never proof of complete coverage.
        if d == oldest:
            continue
        item_details = [
            {
                "title": item["title"] or "タイトル未提供",
                "published_date": str(item["date"]),
                "date_basis": item["date_basis"],
                "published_at": item["published_at"],
                "url": url,
            }
            for url, item in sorted(values, key=lambda value: value[0])
        ]
        out.append(
            rec(
                s,
                d,
                len(values),
                now,
                digest,
                {
                    "date_basis": sorted(set(item["date_basis"] for _, item in values)),
                    "item_links": sorted(url for url, _ in values),
                    "item_details": item_details,
                    "oldest_feed_date": str(oldest),
                    "snapshot_count": True,
                    "not_complete_daily_total": True,
                },
                "掲載RSS内の件数・更新日を含む場合あり・当日途中・全件保証なし",
            )
        )
    return out


def run(s, now, days):
    if s == "meteor_calendar511":
        return meteor(now, days, live=True)
    url = SOURCES[s][0]
    with c.OPENER.open(
        urllib.request.Request(
            url,
            headers={
                "User-Agent": "StudyPortal-WorldLog/5.1.1",
                "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml",
            },
        ),
        timeout=35,
    ) as r:
        raw = r.read(2_000_001)
        if r.status != 200 or len(raw) > 2_000_000 or not raw:
            raise ValueError("invalid feed response")
    return feed_rows(raw, s, now, days, hashlib.sha256(raw).hexdigest())


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=SOURCES, required=True)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_511_ENABLED") != "true":
        p.error("WORLD_511_ENABLED must be true for writes")
    now = dt.datetime.now(c.UTC)
    s = o.source
    accepted = 0
    err = None
    try:
        rows = run(s, now, o.days)
        print(s, "validated records", len(rows))
        if not rows:
            print("No sufficiently covered dated feed entries; no zeros or placeholders saved")
        for r in rows:
            print(
                r["metric_id"],
                r["local_date"],
                r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
                r["canonical_unit"],
            )
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += len(rows[i : i + 100])
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:500]
        print(err, file=sys.stderr)
    if o.mode == "collect":
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": c.sha([s, c.iso(now), o.mode]),
                    "source_id": s,
                    "start_at": c.iso(now),
                    "end_at": c.iso(dt.datetime.now(c.UTC)),
                    "status": "failed" if err else "success",
                    "accepted": accepted,
                    "error": err,
                    "adapter_version": VERSION,
                }
            },
        )
    if err:
        sys.exit(1)


if __name__ == "__main__":
    main()
