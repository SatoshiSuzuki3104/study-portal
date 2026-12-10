"""JMA reported earthquake/phenology and astronomical calculations. No private data."""

import argparse, datetime as dt, hashlib, os, re, sys, urllib.request, urllib.parse, xml.etree.ElementTree as ET, unicodedata
import math
from collections import defaultdict
from html import unescape
from html.parser import HTMLParser
import collect as c

VERSION = "5.0.9"
FEED = "https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml"
SEASON = "https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html"
CAL = "https://eco.mtk.nao.ac.jp/koyomi/"
VOLCANO = "https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506"
TSUNAMI_ARCHIVE = "https://www.jma.go.jp/jma/press/2607/28a/202607281730.html"
LONG_PERIOD = "https://www.data.jma.go.jp/eew/data/ltpgm_explain/data/past/past_list.html"
VOLCANO_LEVEL = "https://www.data.jma.go.jp/vois/data/report/activity_info/506.html"
SOURCES = {
    "jma_quake509": (FEED, "https://xml.kishou.go.jp/xmlpull.html", "気象庁 防災情報XML VXSE53"),
    "jma_season509": (SEASON, SEASON, "大阪管区気象台 生物季節観測"),
    "jma_volcano509": (VOLCANO, VOLCANO, "気象庁 桜島日別地震回数表"),
    "jma_longperiod509": (LONG_PERIOD, LONG_PERIOD, "気象庁 長周期地震動精査履歴"),
    "jma_disaster509": (FEED, "https://xml.kishou.go.jp/xmlpull.html", "気象庁 防災情報XML"),
    "jma_volcano_level509": (VOLCANO_LEVEL, VOLCANO_LEVEL, "気象庁 桜島火山活動の状況"),
    "astro_calendar509": (CAL, CAL, "Astronomy Engine 2.1.19（計算）"),
}
ROUTES = {
    "jma_longperiod509": {"EQ.10": ("階級", "精査済み長周期地震動階級１以上の掲載地震の日別最大")},
    "jma_disaster509": {
        "EQ.11": ("", "津波関連公表電文の発表日別最新情報"),
        "EQ.12": ("", "噴火関連公表電文の発表日別最新情報"),
    },
    "jma_volcano_level509": {"EQ.14": ("レベル", "桜島の公式現況ページの警戒レベル")},
    "jma_quake509": {
        "EQ.03": ("件", "公開VXSE53の国内震度1以上の地震ID数（掲載範囲）"),
        "EQ.04": ("件", "同電文の近畿2府4県の震度1以上の地震ID数（掲載範囲）"),
        "EQ.06": ("M", "国内有感地震の公表M最大（掲載範囲）"),
        "EQ.07": ("震度", "国内有感地震の最大震度（掲載範囲）"),
    },
    "jma_volcano509": {"EQ.13": ("件", "桜島の日別火山性地震回数（気象庁公表速報値、JST完了日）")},
    "jma_season509": {
        "BIO.01": ("", "大阪の桜開花観測日"),
        "BIO.02": ("", "大阪の桜満開観測日"),
        "BIO.03": ("", "大阪のイチョウ黄葉観測日"),
        "BIO.04": ("", "大阪のカエデ紅葉観測日"),
        "BIO.05": ("", "大阪のイチョウ・カエデ落葉観測日"),
    },
    "astro_calendar509": {
        "AST.28": ("", "略本暦名・太陽黄経5度区分、正午JST"),
        "AST.29": ("", "市民薄明時の高度10度以上の候補と光度・離角。気象未評価"),
    },
}
LOC = {
    "jma_longperiod509": {"id": "jma-japan-reported", "name": "日本・精査履歴", "kind": "region"},
    "jma_disaster509": {"id": "jma-japan-reported", "name": "日本・公表電文", "kind": "region"},
    "jma_volcano_level509": {"id": "jma-volcano-506", "name": "桜島", "kind": "volcano"},
    "jma_quake509": {
        "id": "jma-japan-reported",
        "name": "日本国内震度観測（近畿は2府4県）",
        "kind": "region",
    },
    "jma_volcano509": {"id": "jma-volcano-506", "name": "桜島", "kind": "volcano"},
    "jma_season509": {
        "id": "jma-osaka-phenology",
        "name": "大阪管区気象台・標本木",
        "kind": "station",
    },
    "astro_calendar509": {
        "id": "tsukamoto-astro:34.7100,135.4700",
        "name": "塚本周辺・標準地平線（標高0m）",
        "kind": "calculation_point",
        "latitude": c.LAT,
        "longitude": c.LON,
    },
}


def install():
    c.register_source_metadata(SOURCES)


def rec(s, m, d, v, now, digest, url, kind="OBS", extra=None, coverage=None, loc=None):
    unit, formula = ROUTES[s][m]
    r = c.record(
        s,
        m,
        d,
        kind,
        v,
        unit,
        now,
        digest,
        url,
        loc or LOC[s],
        "公開資料の取得範囲・訂正あり。未掲載を観測なしとみなさない。"
        if s != "astro_calendar509"
        else "幾何学的推算。実際の可視性や季節現象を保証しない。",
        extra={"formula": formula, **(extra or {})},
        coverage=coverage,
    )
    r["adapter_version"] = VERSION
    return r


def fetch(url):
    u = urllib.parse.urlparse(url)
    is_regular_source = u.scheme == "https" and u.hostname == "www.data.jma.go.jp"
    if url != TSUNAMI_ARCHIVE and not is_regular_source:
        raise ValueError("source allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.0.9 noncommercial", "Accept": "*/*"}
        ),
        timeout=30,
    ) as r:
        raw = r.read(8_000_001)
        if r.status != 200 or not raw or len(raw) > 8_000_000:
            raise ValueError("invalid response")
    return raw, hashlib.sha256(raw).hexdigest()


def xml(raw):
    if b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
        raise ValueError("XML DTD not allowed")
    root = ET.fromstring(raw)
    for x in root.iter():
        x.tag = x.tag.rsplit("}", 1)[-1]
    return root


def text(root, path):
    return (root.findtext(path) or "").strip()


def stamp(s):
    v = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    if v.tzinfo is None:
        raise ValueError("timezone missing")
    return v


def quake_links(raw):
    root = xml(raw)
    if root.tag != "feed":
        raise ValueError("Atom feed missing")
    links = []
    for e in root.findall("entry"):
        for l in e.findall("link"):
            u = l.get("href", "")
            p = urllib.parse.urlparse(u)
            if (
                p.scheme == "https"
                and p.hostname == "www.data.jma.go.jp"
                and p.path.startswith("/developer/xml/data/")
                and re.search(r"VXSE53[^/]*\.xml$", p.path)
            ):
                links.append(u)
    if len(set(links)) > 150:
        raise ValueError("feed too large for bounded polling")
    return list(dict.fromkeys(links))


RANK = {v: i for i, v in enumerate(["1", "2", "3", "4", "5-", "5+", "6-", "6+", "7"], 1)}
KINKI = {"滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"}


def parse_event(raw):
    r = xml(raw)
    if r.tag != "Report" or text(r, "Control/Status") != "通常":
        return None
    eid = text(r, "Head/EventID")
    issue = stamp(text(r, "Head/ReportDateTime") or text(r, "Control/DateTime"))
    mode = text(r, "Head/InfoType")
    if not eid or mode not in ("発表", "訂正", "取消"):
        raise ValueError("unrecognized report header")
    if mode == "取消":
        return (eid, issue, None)
    origin = text(r, "Body/Earthquake/OriginTime")
    obs = r.find("Body/Intensity/Observation")
    if not origin or obs is None:
        return (eid, issue, None)
    maxi = text(obs, "MaxInt")
    if maxi not in RANK:
        raise ValueError("unrecognized maximum intensity: " + maxi)
    mag = text(r, "Body/Earthquake/Magnitude")
    mag = float(mag) if re.fullmatch(r"\d+(?:\.\d+)?", mag) else None
    if mag is not None and not 0 <= mag <= 10:
        raise ValueError("invalid magnitude")
    prefs = obs.findall("Pref")
    known = bool(prefs)
    near = any(text(p, "Name") in KINKI and text(p, "MaxInt") in RANK for p in prefs)
    origin_dt = stamp(origin)
    prefectures = [
        {"name": text(p, "Name"), "maximum_intensity": text(p, "MaxInt")}
        for p in prefs
        if text(p, "Name") and text(p, "MaxInt") in RANK
    ]
    return (
        eid,
        issue,
        {
            "day": origin_dt.astimezone(c.JST).date(),
            "origin_time": c.iso(origin_dt),
            "maxi": maxi,
            "mag": mag,
            "near": near,
            "known": known,
            "prefectures": prefectures,
        },
    )


def earthquake(raws, now, days, digest, earliest_issue=None):
    newest = {}
    end = now.astimezone(c.JST).date()
    start = end - dt.timedelta(days=days - 1)
    # Avoid replacing older daily aggregates as the rolling feed drops early reports.
    if earliest_issue is not None:
        start = max(start, earliest_issue.astimezone(c.JST).date() + dt.timedelta(days=1))
    for raw in raws:
        item = parse_event(raw)
        if item:
            eid, t, data = item
            if eid not in newest or t > newest[eid][0] or (t == newest[eid][0] and data is None):
                newest[eid] = (t, data)
    by = defaultdict(list)
    for eid, (_, v) in newest.items():
        if v and start <= v["day"] <= end:
            by[v["day"]].append((eid, v))
    out = []
    for day, events in sorted(by.items()):
        cov = {"published_events": len(events), "complete_time_window": False}
        x = {
            "event_ids": [eid for eid, _ in events],
            "event_details": [
                {
                    "event_id": eid,
                    "origin_time": v["origin_time"],
                    "magnitude": v["mag"],
                    "maximum_intensity": v["maxi"],
                    "near_kinki": v["near"],
                    "prefectures": v["prefectures"],
                }
                for eid, v in sorted(events, key=lambda item: item[0])
            ],
            "feed_scope": "VXSE53 public retained feed only; not exhaustive",
        }

        def add(m, v):
            out.append(rec("jma_quake509", m, day, v, now, digest, FEED, "DERIVED", x, cov))

        add("EQ.03", len(events))
        add("EQ.07", max((v["maxi"] for _, v in events), key=RANK.get))
        if all(v["known"] for _, v in events):
            add("EQ.04", sum(v["near"] for _, v in events))
        if all(v["mag"] is not None for _, v in events):
            add("EQ.06", max(v["mag"] for _, v in events))
    return out


class Tables(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables = []
        self.table = None
        self.row = None
        self.cell = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table" and self.table is None:
            self.table = []
        elif tag == "tr" and self.table is not None:
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = [[], int(a.get("rowspan", "1")), int(a.get("colspan", "1"))]

    def handle_data(self, data):
        if self.cell is not None:
            self.cell[0].append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(("".join(self.cell[0]).strip(), self.cell[1], self.cell[2]))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.table.append(self.row)
            self.row = None
        elif tag == "table" and self.table is not None:
            self.tables.append(self.table)
            self.table = None


def grid(rows):
    carry = {}
    out = []
    for cells in rows:
        line = {k: v for k, (v, n) in carry.items()}
        carry = {k: (v, n - 1) for k, (v, n) in carry.items() if n > 1}
        i = 0
        for v, rs, cs in cells:
            while i in line:
                i += 1
            for j in range(i, i + cs):
                line[j] = v
                if rs > 1:
                    carry[j] = (v, rs - 1)
            i += cs
        out.append([line.get(k, "") for k in range(max(line, default=-1) + 1)])
    return out


BIO = {
    ("さくら", "開花"): "BIO.01",
    ("さくら", "満開"): "BIO.02",
    ("いちょう", "黄葉"): "BIO.03",
    ("かえで", "紅葉"): "BIO.04",
    ("いちょう", "落葉"): "BIO.05",
    ("かえで", "落葉"): "BIO.05",
}


def season(raw, now, digest):
    p = Tables()
    for enc in ("utf-8-sig", "cp932"):
        try:
            p.feed(raw.decode(enc))
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError("unknown encoding")
    out = []
    seen = set()
    end = now.astimezone(c.JST).date()
    for table in p.tables:
        rows = grid(table)
        years = {}
        species = ""
        for row in rows:
            row = [re.sub(r"\s+", "", unicodedata.normalize("NFKC", v)) for v in row]
            y = {i: int(v[:4]) for i, v in enumerate(row) if re.fullmatch(r"20\d{2}年", v)}
            if y and "平年値" in row:
                years = y
                continue
            if not years or not row:
                continue
            if row[0] in ("満開", "落葉") and species:
                row = [species] + row
            if row[0] in {a for a, b in BIO}:
                species = row[0]
            elif row[0] not in ("", "満開", "落葉"):
                species = ""
            # rowspan-expanded grid normally has species in col0, event col1.
            event = row[1] if len(row) > 1 else ""
            key = (species, event)
            if key not in BIO:
                continue
            seen.add(key)
            mid = BIO[key]
            for i, y in years.items():
                if i >= len(row) or not row[i]:
                    continue
                v = row[i]
                m = re.fullmatch(r"([<>]?)(\d{1,2})月(\d{1,2})日", v)
                if not m:
                    continue
                d = dt.date(y + {"<": -1, ">": 1, "": 0}[m[1]], int(m[2]), int(m[3]))
                if d > end:
                    continue
                loc = {
                    **LOC["jma_season509"],
                    "id": LOC["jma_season509"]["id"] + ":" + species,
                    "name": LOC["jma_season509"]["name"] + "・" + species,
                }
                out.append(
                    rec(
                        "jma_season509",
                        mid,
                        d,
                        species + " " + event,
                        now,
                        digest,
                        SEASON,
                        extra={"observation_date": d.isoformat(), "season_year": y},
                        loc=loc,
                    )
                )
    if seen != set(BIO):
        raise ValueError("season table missing expected rows: " + repr(set(BIO) - seen))
    return out


# Traditional 1874 Japanese names, in solar-longitude order from Risshun (315 degrees).
KOU = "東風解凍 黄鶯睍睆 魚上氷 土脉潤起 霞始靆 草木萌動 蟄虫啓戸 桃始笑 菜虫化蝶 雀始巣 桜始開 雷乃発声 玄鳥至 鴻雁北 虹始見 葭始生 霜止出苗 牡丹華 蛙始鳴 蚯蚓出 竹笋生 蚕起食桑 紅花栄 麦秋至 螳螂生 腐草為蛍 梅子黄 乃東枯 菖蒲華 半夏生 温風至 蓮始開 鷹乃学習 桐始結花 土潤溽暑 大雨時行 涼風至 寒蝉鳴 蒙霧升降 綿柎開 天地始粛 禾乃登 草露白 鶺鴒鳴 玄鳥去 雷乃収声 蟄虫坏戸 水始涸 鴻雁来 菊花開 蟋蟀在戸 霜始降 霎時施 楓蔦黄 山茶始開 地始凍 金盞香 虹蔵不見 朔風払葉 橘始黄 閉塞成冬 熊蟄穴 鱖魚群 乃東生 麋角解 雪下出麦 芹乃栄 水泉動 雉始雊 款冬華 水沢腹堅 鶏始乳".split()


def kou(lon):
    if len(KOU) != 72 or not 0 <= lon < 360:
        raise ValueError("invalid solar longitude")
    return KOU[int(((lon - 315) % 360) // 5)]


def calendar(now, days, a, *, location=None, dates=None):
    import astro504 as astro

    today = now.astimezone(c.JST).date()
    out = []
    s = "astro_calendar509"
    location = LOC[s] if location is None else location
    if dates is None:
        dates = [today + dt.timedelta(days=i) for i in range(1 - days, 8)]
    for d in dates:
        start, end = c.span(d)
        t = astro.as_time(a, start)
        noon = astro.as_time(a, start + dt.timedelta(hours=12))
        obs = a.Observer(location["latitude"], location["longitude"], location.get("altitude", 0))
        lon = a.SunPosition(noon).elon % 360
        digest = c.sha([VERSION, d.isoformat(), location])
        out.append(
            rec(
                s,
                "AST.28",
                d,
                kou(lon),
                now,
                digest,
                CAL,
                "CALC",
                {"solar_longitude_deg": lon, "definition": "略本暦名・5度区分、12:00 JST"},
                loc=location,
            )
        )
        events = []
        detail = {}
        photometry = {}
        for label, di in [("朝", a.Direction.Rise), ("夕", a.Direction.Set)]:
            x = a.SearchAltitude(a.Body.Sun, obs, di, t, 1, -6)
            if not astro.in_day(x, start, end):
                raise ValueError("civil twilight unavailable")
            candidates = []
            detail[label] = {}
            photometry[label] = {}
            for name, body in [
                ("水星", a.Body.Mercury),
                ("金星", a.Body.Venus),
                ("火星", a.Body.Mars),
                ("木星", a.Body.Jupiter),
                ("土星", a.Body.Saturn),
            ]:
                eq = a.Equator(body, x, obs, True, True)
                h = a.Horizon(x, obs, eq.ra, eq.dec, a.Refraction.Normal)
                magnitude = a.Illumination(body, x).mag
                elongation = a.AngleFromSun(body, x)
                if not all(math.isfinite(v) for v in (h.altitude, magnitude, elongation)):
                    raise ValueError("non-finite planet geometry")
                if not 0 <= elongation <= 180:
                    raise ValueError("invalid solar elongation")
                detail[label][name] = round(h.altitude, 2)
                photometry[label][name] = {
                    "magnitude": round(magnitude, 2),
                    "solar_elongation_deg": round(elongation, 2),
                    "azimuth_deg": round(h.azimuth, 2),
                }
                if h.altitude >= 10:
                    candidates.append(f"{name}({magnitude:.1f}等・離角{elongation:.0f}°)")
            events.append(label + "（高度条件の候補）: " + ("・".join(candidates) or "候補なし"))
        out.append(
            rec(
                s,
                "AST.29",
                d,
                " / ".join(events),
                now,
                digest,
                CAL,
                "CALC",
                {
                    "altitudes_deg": detail,
                    "photometry": photometry,
                    "weather_evaluated": False,
                    "light_pollution_evaluated": False,
                    "threshold_deg": 10,
                    "sun_altitude_deg": -6,
                    "not_actual_visibility": True,
                },
                loc=location,
            )
        )
    return out


def volcano_counts(raw, now, days, digest):
    """Parse only explicitly labelled daily counts, never cumulative or explosion rows."""
    for encoding in ("utf-8-sig", "cp932"):
        try:
            decoded = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError("unknown volcano table encoding")
    visible = re.sub(r"\s+", "", re.sub(r"<[^>]+>", " ", decoded))
    if "桜島の日別地震回数表" not in visible:
        raise ValueError("wrong volcano table")
    published = re.findall(r"(20\d{2})年(\d{1,2})月(\d{1,2})日(\d{1,2})時作成", visible)
    if len(set(published)) != 1:
        raise ValueError("missing or ambiguous publication time")
    publication = dt.datetime(*(int(part) for part in published[0]), tzinfo=c.JST)
    if publication > now:
        raise ValueError("future publication")
    end = min(now.astimezone(c.JST).date(), publication.date()) - dt.timedelta(days=1)
    start = now.astimezone(c.JST).date() - dt.timedelta(days=days)
    tables = Tables()
    tables.feed(decoded)
    results = {}
    seen = set()
    for table in tables.tables:
        dates = {}
        for raw_row in grid(table):
            row = [re.sub(r"\s+", "", unicodedata.normalize("NFKC", cell)) for cell in raw_row]
            if "月/日" in row:
                dates = {}
                for index, cell in enumerate(row):
                    match = re.fullmatch(r"(\d{1,2})/(\d{1,2})", cell)
                    if not match:
                        continue
                    month, day = map(int, match.groups())
                    previous_year = (month, day) > (publication.month, publication.day)
                    year = publication.year - int(previous_year)
                    observed = dt.date(year, month, day)
                    if not 0 <= (publication.date() - observed).days <= 65:
                        raise ValueError("volcano date outside published window")
                    dates[index] = observed
                if not dates:
                    raise ValueError("volcano dates missing")
                first_date = min(dates.values())
                expected_dates = [
                    first_date + dt.timedelta(days=offset) for offset in range(len(dates))
                ]
                if list(dates.values()) != expected_dates:
                    raise ValueError("nonconsecutive volcano dates")
                continue
            if "地震回数" not in row:
                continue
            if not dates or max(dates) >= len(row):
                raise ValueError("daily volcano row without matching dates")
            for index, observed in dates.items():
                if observed in seen:
                    raise ValueError("duplicate volcano date")
                seen.add(observed)
                value = row[index]
                if value in ("", "-", "欠測", "×", "—"):
                    continue
                if not re.fullmatch(r"[0-9]+", value):
                    raise ValueError("invalid daily volcano count")
                if start <= observed <= end:
                    results[observed] = int(value)
    if not seen or max(seen) != publication.date():
        raise ValueError("volcano table coverage not established")
    return [
        rec(
            "jma_volcano509",
            "EQ.13",
            day,
            value,
            now,
            digest,
            VOLCANO,
            extra={"volcano_id": "506", "publication_time": c.iso(publication)},
            coverage={"complete_time_window": True},
        )
        for day, value in sorted(results.items())
    ]


def normalized_html(raw):
    for encoding in ("utf-8-sig", "cp932"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ValueError("unknown JMA page encoding")


def longperiod_history(raw, now, digest):
    tables = Tables()
    tables.feed(normalized_html(raw))
    buckets = defaultdict(list)
    seen = set()
    for table in tables.tables:
        columns = None
        for cells in grid(table):
            row = [re.sub(r"\s+", "", unicodedata.normalize("NFKC", v)) for v in cells]
            if "発生日時" in row and "長周期地震動階級" in row:
                columns = (row.index("発生日時"), row.index("長周期地震動階級"))
                continue
            if columns is None or not any(row):
                continue
            if max(columns) >= len(row):
                raise ValueError("short long-period row")
            when = re.fullmatch(
                r"(20\d{2})年(\d{1,2})月(\d{1,2})日(\d{1,2})時(\d{1,2})分",
                row[columns[0]],
            )
            grade = re.fullmatch(r"階級([1-4])", row[columns[1]])
            if not when or not grade:
                raise ValueError("invalid long-period archive row")
            origin = dt.datetime(*(int(part) for part in when.groups()), tzinfo=c.JST)
            if origin > now or origin in seen:
                raise ValueError("future or duplicate earthquake origin")
            seen.add(origin)
            buckets[origin.date()].append((origin, int(grade[1])))
    if not seen:
        raise ValueError("long-period archive schema missing")
    return [
        rec(
            "jma_longperiod509",
            "EQ.10",
            day,
            max(grade for _, grade in events),
            now,
            digest,
            LONG_PERIOD,
            "DERIVED",
            {
                "events": [{"origin": c.iso(origin), "class": grade} for origin, grade in events],
                "positive_class_archive_only": True,
            },
            {"complete_time_window": False, "published_events": len(events)},
        )
        for day, events in sorted(buckets.items())
    ]


def volcano_level(raw, now, digest):
    page = normalized_html(raw)
    page = re.sub(r"<(script|style)\b[^>]*>.*?</\1\s*>", " ", page, flags=re.I | re.S)
    visible = unicodedata.normalize("NFKC", unescape(re.sub(r"<[^>]+>", " ", page)))
    visible = re.sub(r"\s+", "", visible)
    start = "桜島の活動状況"
    stop = "最近1週間以内に発表した情報"
    if "火山活動の状況(桜島)" not in visible:
        raise ValueError("wrong volcano status page")
    if stop not in visible:
        raise ValueError("missing current volcano status boundary")
    before = visible.split(stop, 1)[0]
    if start not in before:
        raise ValueError("missing current Sakurajima heading")
    section = before.rsplit(start, 1)[1]
    matches = re.findall(r"噴火警戒レベル([1-5])(?![0-9])", section)
    if len(matches) != 1:
        raise ValueError("ambiguous current volcano level")
    result = rec(
        "jma_volcano_level509",
        "EQ.14",
        now.astimezone(c.JST).date(),
        int(matches[0]),
        now,
        digest,
        VOLCANO_LEVEL,
        "DERIVED",
        {"volcano_id": "506", "status_as_of": c.iso(now), "not_historical_backfill": True},
        {"complete_time_window": False},
    )
    result["quality_flag"] = "気象庁公表警戒状態の取得時点記録・実測ではない"
    return [result]


DISASTER_TYPES = {
    "VTSE41": ("EQ.11", "津波警報・注意報・予報"),
    "VTSE51": ("EQ.11", "津波情報"),
    "VTSE52": ("EQ.11", "沖合の津波観測に関する情報"),
    "VFVO52": ("EQ.12", "噴火に関する火山観測報"),
    "VFVO56": ("EQ.12", "噴火速報"),
}


def disaster_links(raw):
    root = xml(raw)
    if root.tag != "feed":
        raise ValueError("Atom feed missing")
    links = {}
    for entry in root.findall("entry"):
        for link in entry.findall("link"):
            url = link.get("href", "")
            parsed = urllib.parse.urlparse(url)
            if parsed.scheme != "https" or parsed.hostname != "www.data.jma.go.jp":
                continue
            if not parsed.path.startswith("/developer/xml/data/"):
                continue
            match = re.search(r"(VTSE41|VTSE51|VTSE52|VFVO52|VFVO56)[^/]*\.xml$", parsed.path)
            if match:
                links[url] = match[1]
    if len(links) > 200:
        raise ValueError("disaster feed exceeds polling limit")
    return links


def disaster_reports(items, now, days, digest):
    end = now.astimezone(c.JST).date()
    start = end - dt.timedelta(days=days - 1)
    groups = defaultdict(list)
    for url, code, raw in items:
        root = xml(raw)
        if root.tag != "Report" or text(root, "Control/Status") != "通常":
            continue
        metric, expected_title = DISASTER_TYPES[code]
        title = text(root, "Control/Title")
        if title not in (expected_title, expected_title + "a", expected_title + "b"):
            raise ValueError("unexpected disaster bulletin title")
        issue = stamp(text(root, "Head/ReportDateTime"))
        action = text(root, "Head/InfoType")
        if issue > now or action not in ("発表", "訂正", "取消"):
            raise ValueError("invalid disaster bulletin header")
        day = issue.astimezone(c.JST).date()
        if not start <= day <= end:
            continue
        headline = text(root, "Head/Headline/Text") or text(root, "Body/Comment/Text")
        if not headline and action != "取消" and root.find("Body") is None:
            raise ValueError("missing bulletin content")
        groups[metric, day].append(
            {
                "code": code,
                "title": title,
                "action": action,
                "issued_at": c.iso(issue),
                "event_id": text(root, "Head/EventID"),
                "headline": headline,
                "head_title": text(root, "Head/Title"),
                "raw_hash": hashlib.sha256(raw).hexdigest(),
                "source_url": url,
            }
        )
    out = []
    for (metric, day), reports in sorted(groups.items()):
        reports.sort(key=lambda item: (item["issued_at"], item["source_url"]))
        latest = reports[-1]
        value = latest["title"] + "（" + latest["action"] + "）"
        if latest["headline"]:
            value += "：" + latest["headline"][:240]
        elif latest["head_title"]:
            value += "：" + latest["head_title"][:240]
        result = rec(
            "jma_disaster509",
            metric,
            day,
            value,
            now,
            digest,
            latest["source_url"],
            "DERIVED",
            {"reports": reports, "not_current_warning_status": True, "date_basis": "issue JST"},
            {"complete_time_window": False, "published_reports": len(reports)},
        )
        result["issued_at"] = latest["issued_at"]
        result["quality_flag"] = "公開電文の発表履歴・観測値や現在の警報状態ではない"
        out.append(result)
    return out


def tsunami_archive(raw, now, digest):
    """An explicitly dated official historical announcement, never current status."""
    visible = unicodedata.normalize("NFKC", unescape(re.sub(r"<[^>]+>", " ", normalized_html(raw))))
    visible = re.sub(r"\s+", "", visible)
    title = "令和8年7月28日16時27分頃の熊本県熊本地方の地震について"
    heading = "津波警報等の発表状況(7月28日16時29分発表)"
    if title not in visible or heading not in visible:
        raise ValueError("unexpected tsunami archive document")
    section = visible.split(heading, 1)[1].split("防災上の留意事項", 1)[0]
    if "(津波注意報)有明・八代海" not in section:
        raise ValueError("missing tsunami advisory in historical document")
    issue = dt.datetime(2026, 7, 28, 16, 29, tzinfo=c.JST)
    if issue > now:
        return []
    row = rec(
        "jma_disaster509",
        "EQ.11",
        issue.date(),
        "津波注意報発表：有明・八代海（過去の報道発表資料）",
        now,
        digest,
        TSUNAMI_ARCHIVE,
        "DERIVED",
        {
            "archive_document": title,
            "not_current_warning_status": True,
            "date_basis": "historical announcement JST",
            "not_complete_archive": True,
        },
        {"complete_time_window": False},
        loc={
            "id": "jma-japan-tsunami-archive",
            "name": "日本・過去の津波報道発表",
            "kind": "region",
        },
    )
    row["issued_at"] = c.iso(issue)
    row["quality_flag"] = "過去の公式発表資料・現在の警報状態ではない"
    return [row]


def run(s, now, days):
    if s == "jma_longperiod509":
        raw, digest = fetch(LONG_PERIOD)
        return longperiod_history(raw, now, digest)
    if s == "jma_volcano_level509":
        raw, digest = fetch(VOLCANO_LEVEL)
        return volcano_level(raw, now, digest)
    if s == "jma_disaster509":
        raw, digest = fetch(FEED)
        items = []
        hashes = []
        for url, code in disaster_links(raw).items():
            bulletin, raw_hash = fetch(url)
            items.append((url, code, bulletin))
            hashes.append(raw_hash)
        rows = disaster_reports(items, now, days, c.sha([digest, hashes]))
        archive, archive_hash = fetch(TSUNAMI_ARCHIVE)
        rows.extend(tsunami_archive(archive, now, archive_hash))
        return rows
    if s == "jma_volcano509":
        raw, digest = fetch(VOLCANO)
        return volcano_counts(raw, now, days, digest)
    if s == "jma_season509":
        raw, d = fetch(SEASON)
        return season(raw, now, d)
    if s == "astro_calendar509":
        import astronomy as a

        return calendar(now, days, a)
    raw, d = fetch(FEED)
    links = quake_links(raw)
    raws = []
    hashes = []
    entry_dates = [
        stamp(text(x, "updated")) for x in xml(raw).findall("entry") if text(x, "updated")
    ]
    if links and not entry_dates:
        raise ValueError("feed coverage timestamp unavailable")
    earliest = min(entry_dates) if entry_dates else None
    print("jma_quake509 VXSE53 links", len(links), "earliest feed entry", earliest)
    for link in links:
        r, h = fetch(link)
        raws.append(r)
        hashes.append(h)
    return earthquake(raws, now, days, c.sha([d, hashes]), earliest_issue=earliest)


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=SOURCES, required=True)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_509_ENABLED") != "true":
        p.error("WORLD_509_ENABLED must be true for writes")
    now = dt.datetime.now(c.UTC)
    accepted = 0
    err = None
    try:
        rows = run(o.source, now, o.days)
        if not rows and o.source not in ("jma_quake509", "jma_disaster509"):
            raise ValueError("no valid records")
        print(
            o.source,
            "validated records",
            len(rows),
            "metrics",
            sorted({r["metric_id"] for r in rows}),
            "missing metrics",
            sorted(set(ROUTES[o.source]) - {r["metric_id"] for r in rows}),
        )
        for m in sorted({r["metric_id"] for r in rows}):
            r = max((r for r in rows if r["metric_id"] == m), key=lambda r: r["local_date"])
            print(
                m,
                r["local_date"],
                r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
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
                    "run_id": c.sha([o.source, c.iso(now), o.mode]),
                    "source_id": o.source,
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
