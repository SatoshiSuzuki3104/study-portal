"""Periodic official series: actual period boundaries, never substitute for daily data."""

import argparse, calendar, datetime as dt, hashlib, json, math, os, sys, urllib.parse, urllib.request
import collect as c
from sea_readback import audit_marine_rows

VERSION = "5.1.5"
GML = "https://gml.noaa.gov/webdata/ccgg/trends/"
GMLDOC = "https://gml.noaa.gov/ccgg/trends/gl_data.html"
CPC = "https://www.cpc.ncep.noaa.gov/data/indices/sstoi.indices"
CPCDOC = "https://www.cpc.ncep.noaa.gov/data/indices/index.shtml"
WB = "https://api.worldbank.org/v2/country/JPN/indicator/"
WBDOC = "https://datahelpdesk.worldbank.org/knowledgebase/articles/889392"
SOURCES = {}
ROUTES = {}
# metric descriptor: name, unit, variable, period, min/max, location, original source attribution, doc, save_allowed


def add(s, mid, name, unit, var, period, lo, hi, loc, attr, doc, allowed=True):
    ROUTES.setdefault(s, {})[mid] = {
        "name": name,
        "unit": unit,
        "variable": var,
        "period": period,
        "lo": lo,
        "hi": hi,
        "location": loc,
        "attr": attr,
        "doc": doc,
        "allowed": allowed,
    }


for i, (gas, label, unit, lo, hi, at) in enumerate(
    (
        (
            "co2",
            "二酸化炭素（CO₂）",
            "ppm",
            200,
            1000,
            "Lan, Tans & Thoning; NOAA GML; DOI 10.15138/9N0H-ZH07",
        ),
        (
            "ch4",
            "メタン（CH₄）",
            "ppb",
            500,
            5000,
            "Lan, Thoning & Dlugokencky; NOAA GML; DOI 10.15138/P8XG-AA10",
        ),
        (
            "n2o",
            "一酸化二窒素（N₂O）",
            "ppb",
            100,
            1000,
            "Lan, Thoning & Dlugokencky; NOAA GML; DOI 10.15138/P8XG-AA10",
        ),
        (
            "sf6",
            "六フッ化硫黄（SF₆）",
            "ppt",
            0,
            100,
            "Lan, Thoning & Dlugokencky; NOAA GML; DOI 10.15138/P8XG-AA10",
        ),
    ),
    1,
):
    for annual in (False, True):
        s = "gml_" + gas + ("_growth515" if annual else "_monthly515")
        SOURCES[s] = (
            GML + gas + "/" + gas + ("_gr_gl.txt" if annual else "_mm_gl.txt"),
            GMLDOC,
            "NOAA GML " + gas.upper(),
        )
        add(
            s,
            f"GHG.{i + 4 if annual else i:02}",
            "全球" + label + (" 年増加量" if annual else " 月平均濃度"),
            unit + ("/年" if annual else ""),
            "ann inc" if annual else "average",
            "year" if annual else "month",
            -100 if annual else lo,
            100 if annual else hi,
            "global-marine-boundary",
            at,
            GMLDOC,
        )
s = "cpc_nino515"
SOURCES[s] = (CPC, CPCDOC, "NOAA CPC / OISST v2.1")
for i, region in enumerate(("1+2", "3", "4", "3.4")):
    for anomaly in (False, True):
        add(
            s,
            f"SEA.{29 + 2 * i + int(anomaly)}",
            f"Niño {region} 海面水温" + (" 月平年差" if anomaly else " 月平均"),
            "℃",
            f"NINO{region}" + ("_ANOM" if anomaly else "_SST"),
            "month",
            -15 if anomaly else 0,
            15 if anomaly else 45,
            "nino-" + region,
            "NOAA CPC / OISST v2.1; 1991–2020 climatology",
            CPCDOC,
        )
# Per-indicator attribution; explicit hold for pages whose license could not be verified.
WB_ROWS = [
    (
        "SOC.16",
        "日本 総人口",
        "人",
        "SP.POP.TOTL",
        1,
        2e8,
        "UN Population Division / national statistical offices / Eurostat",
        True,
    ),
    (
        "SOC.17",
        "日本 65歳以上人口割合",
        "%",
        "SP.POP.65UP.TO.ZS",
        0,
        100,
        "UN Population Division",
        True,
    ),
    (
        "SOC.18",
        "日本 合計特殊出生率",
        "人/女性",
        "SP.DYN.TFRT.IN",
        0,
        10,
        "UN Population Division / national statistical offices / Eurostat",
        True,
    ),
    (
        "SOC.19",
        "日本 出生時平均余命",
        "年",
        "SP.DYN.LE00.IN",
        0,
        120,
        "UN Population Division / national statistical offices / Eurostat",
        True,
    ),
    (
        "SOC.20",
        "日本 都市人口割合（国内定義）",
        "%",
        "SP.URB.TOTL.IN.ZS",
        0,
        100,
        "UN Population Division, World Urbanization Prospects",
        True,
    ),
    (
        "SOC.21",
        "日本 5歳未満死亡率",
        "件/出生千人",
        "SH.DYN.MORT",
        0,
        1000,
        "UN IGME (UNICEF, WHO, World Bank, UN Population Division)",
        True,
    ),
    (
        "FIN.26",
        "日本 1人当たり名目GDP（米ドル）",
        "USD/人",
        "NY.GDP.PCAP.CD",
        0,
        1e6,
        "national statistical offices / central banks / OECD / World Bank",
        True,
    ),
    (
        "SOC.22",
        "日本 失業率（ILOモデル推計）",
        "%",
        "SL.UEM.TOTL.ZS",
        0,
        100,
        "ILOSTAT, ILO Modelled Estimates",
        True,
    ),
    ("AGR.01", "日本 森林面積割合", "%", "AG.LND.FRST.ZS", 0, 100, "FAOSTAT", True),
    ("AGR.02", "日本 農用地面積割合", "%", "AG.LND.AGRI.ZS", 0, 100, "FAOSTAT", True),
    ("AGR.03", "日本 耕地面積割合", "%", "AG.LND.ARBL.ZS", 0, 100, "FAOSTAT", True),
    ("AGR.04", "日本 穀物単収", "kg/ha", "AG.YLD.CREL.KG", 0, 1e5, "FAOSTAT", True),
    (
        "AGR.05",
        "日本 農用地に占める灌漑農地割合",
        "%",
        "AG.LND.IRIG.AG.ZS",
        0,
        100,
        "FAOSTAT",
        True,
    ),
    ("AGR.06", "日本 耕地面積当たり肥料消費", "kg/ha", "AG.CON.FERT.ZS", 0, 1e5, "FAOSTAT", True),
    (
        "RIV.16",
        "日本 年間淡水取水量（全国）",
        "十億m³",
        "ER.H2O.FWTL.K3",
        0,
        1e5,
        "FAO AQUASTAT",
        True,
    ),
    (
        "PWR.21",
        "日本 最終エネルギー消費の再エネ割合",
        "%",
        "EG.FEC.RNEW.ZS",
        0,
        100,
        "World Bank WDI / original source: see indicator page",
        False,
    ),
]
for i, (mid, name, unit, var, lo, hi, at, allowed) in enumerate(WB_ROWS):
    s = "wb_soc515" if i < 8 else "wb_resource515"
    SOURCES[s] = (WB, WBDOC, "World Bank / World Development Indicators (Japan)")
    add(
        s,
        mid,
        name + "（年次）",
        unit,
        var,
        "year",
        lo,
        hi,
        "japan",
        f"World Bank: World Development Indicators: {at}",
        f"https://data.worldbank.org/indicator/{var}?locations=JP",
        allowed,
    )


def install():
    c.register_source_metadata(SOURCES)


def fetch(url):
    # Callers construct only fixed source URLs and fixed parameter sets.
    if not (
        url in {v[0] for v in SOURCES.values()}
        or any(url.startswith(WB + r[3] + "?") for r in WB_ROWS)
    ):
        raise ValueError("source allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.1.5 noncommercial", "Accept": "*/*"}
        ),
        timeout=25,
    ) as response:
        raw = response.read(2_000_001)
        if response.status != 200 or not raw or len(raw) > 2_000_000:
            raise ValueError("invalid HTTP response")
    return raw, hashlib.sha256(raw).hexdigest()


def bounds(y, m=None):
    if m is None:
        return dt.date(y, 1, 1), dt.date(y + 1, 1, 1)
    a = dt.date(y, m, 1)
    return a, a + dt.timedelta(days=calendar.monthrange(y, m)[1])


def record(s, mid, a, b, val, now, digest, url, unc=None):
    r = ROUTES[s][mid]
    end = b - dt.timedelta(days=1)
    kind = "DERIVED" if s.startswith(("gml_", "wb_")) else "ANALYSIS"
    loc = r["location"]
    name = {"global-marine-boundary": "全球海洋境界層（観測網の集計）", "japan": "日本全国"}.get(
        loc, loc.replace("nino-", "Niño ")
    )
    q = "原典の期間統計・改訂あり。日次観測値ではない。"
    e = {
        "period_type": r["period"],
        "period_label": a.strftime("%Y-%m" if r["period"] == "month" else "%Y"),
        "period_start": str(a),
        "period_end_exclusive": str(b),
        "date_basis": "原典の対象期間（終了日を検索キーとする。日次値ではない）",
        "formula": "原典公表値 " + r["variable"],
        "source_variable": r["variable"],
        "publication_time_unknown": True,
        "reference_only": True,
    }
    if mid == "SOC.21":
        e["license_url"] = "https://data.worldbank.org/summary-terms-of-use"
        e["license_status"] = "WDI CC BY 4.0 表示確認"
        e["license_metadata_url"] = (
            "https://databank.worldbank.org/metadataglossary/"
            "world-development-indicators/series/SH.DYN.MORT"
        )
    if unc is not None:
        e["reported_uncertainty"] = unc
    out = c.record(
        s,
        mid,
        end,
        kind,
        val,
        r["unit"],
        now,
        digest,
        url,
        {"id": loc, "name": name, "kind": "region"},
        q,
        extra=e,
    )
    out.update(
        valid_from=c.iso(dt.datetime.combine(a, dt.time(), c.UTC)),
        valid_to=c.iso(dt.datetime.combine(b, dt.time(), c.UTC)),
        adapter_version=VERSION,
        docs_url=r["doc"],
        attribution=r["attr"],
    )
    return out


def closed(a, b, now):
    return b <= now.astimezone(c.UTC).date()


def valid_number(v, lo, hi):
    return c.number(v, lo, hi)


def parse_gml(s, raw, digest, url, now, periods):
    mid, r = next(iter(ROUTES[s].items()))
    monthly = r["period"] == "month"
    text = raw.decode("utf-8-sig")
    lines = text.splitlines()
    header = (
        "year month decimal average average_unc trend trend_unc" if monthly else "year ann inc unc"
    )
    if not any(
        " ".join(x.lstrip("# ").split()).lower() == header for x in lines if x.startswith("#")
    ):
        raise ValueError("GML column header mismatch")
    unit = r["unit"].split("/")[0]
    if not any(("abbreviated as " + unit) in x.lower() for x in lines if x.startswith("#")):
        raise ValueError("GML unit mismatch")
    out = {}
    for line in lines:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        p = line.split()
        if len(p) != (7 if monthly else 3):
            raise ValueError("GML row shape mismatch")
        a, b = bounds(int(p[0]), int(p[1]) if monthly else None)
        v = float(p[3] if monthly else p[1])
        u = float(p[4] if monthly else p[2])
        if a in out:
            raise ValueError("duplicate GML period")
        if (
            closed(a, b, now)
            and valid_number(v, r["lo"], r["hi"])
            and v not in (-9.9, -99.9, -999.9)
        ):
            out[a] = record(
                s, mid, a, b, v, now, digest, url, u if math.isfinite(u) and u >= 0 else None
            )
    return [out[k] for k in sorted(out)[-min(periods, 5) if not monthly else -periods :]]


def parse_nino(raw, digest, url, now, periods):
    s = "cpc_nino515"
    lines = [x.split() for x in raw.decode("ascii").splitlines() if x.strip()]
    expected = "YR MON NINO1+2 ANOM NINO3 ANOM NINO4 ANOM NINO3.4 ANOM".split()
    if not lines or lines[0] != expected:
        raise ValueError("CPC header mismatch")
    seen = set()
    out = {m: [] for m in ROUTES[s]}
    for p in lines[1:]:
        if len(p) != 10:
            raise ValueError("CPC row shape mismatch")
        a, b = bounds(int(p[0]), int(p[1]))
        if a in seen:
            raise ValueError("duplicate CPC period")
        seen.add(a)
        if not closed(a, b, now):
            continue
        for i, (m, r) in enumerate(ROUTES[s].items()):
            v = float(p[i + 2])
            if valid_number(v, r["lo"], r["hi"]) and v not in (-9.99, -99.99, -999.9):
                out[m].append(record(s, m, a, b, v, now, digest, url))
    return [
        x for rows in out.values() for x in sorted(rows, key=lambda z: z["local_date"])[-periods:]
    ]


def parse_wb(s, m, raw, digest, url, now, periods):
    r = ROUTES[s][m]
    data = json.loads(raw)
    if (
        not isinstance(data, list)
        or len(data) != 2
        or not isinstance(data[0], dict)
        or str(data[0].get("pages")) != "1"
        or not isinstance(data[1], list)
    ):
        raise ValueError("WDI response schema/pagination mismatch")
    out = {}
    seen = set()
    for p in data[1]:
        if p.get("countryiso3code") != "JPN" or p.get("indicator", {}).get("id") != r["variable"]:
            raise ValueError("WDI country/indicator mismatch")
        a, b = bounds(int(p["date"]))
        v = p.get("value")
        if a in seen:
            raise ValueError("duplicate WDI year")
        seen.add(a)
        if closed(a, b, now) and valid_number(v, r["lo"], r["hi"]):
            out[a] = record(s, m, a, b, v, now, digest, url)
    return [out[k] for k in sorted(out)[-min(periods, 5) :]]


def run(s, now, periods):
    base = SOURCES[s][0]
    rows = []
    warnings = []
    if s.startswith("wb_"):
        for m, r in ROUTES[s].items():
            url = (
                base
                + r["variable"]
                + "?"
                + urllib.parse.urlencode(
                    {
                        "format": "json",
                        "source": 2,
                        "date": f"{now.year - 12}:{now.year - 1}",
                        "per_page": 50,
                    }
                )
            )
            try:
                raw, digest = fetch(url)
                rows.extend(parse_wb(s, m, raw, digest, url, now, periods))
            except Exception as e:
                warnings.append(m + " " + type(e).__name__ + " " + str(e)[:180])
    else:
        raw, digest = fetch(base)
        rows = (
            parse_nino(raw, digest, base, now, periods)
            if s == "cpc_nino515"
            else parse_gml(s, raw, digest, base, now, periods)
        )
    return rows, warnings


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True, choices=SOURCES)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--periods", type=int, default=12)
    o = p.parse_args()
    if not 1 <= o.periods <= 24:
        p.error("periods must be 1..24 (annual max 5)")
    if o.mode == "collect" and os.getenv("WORLD_515_ENABLED") != "true":
        p.error("WORLD_515_ENABLED must be true")
    s = o.source
    now = dt.datetime.now(c.UTC)
    error = None
    warnings = []
    accepted = 0
    try:
        rows, warnings = run(s, now, o.periods)
        seen = {r["metric_id"] for r in rows}
        missing = set(ROUTES[s]) - seen
        if missing:
            warnings.append("missing metrics " + ",".join(sorted(missing)))
        for m in sorted(seen):
            rs = [r for r in rows if r["metric_id"] == m]
            last = max(rs, key=lambda x: x["local_date"])
            print(
                m,
                len(rs),
                "periods; latest",
                last["extra"]["period_label"],
                last["value_numeric"],
                last["canonical_unit"],
                "SAVE" if ROUTES[s][m]["allowed"] else "PROBE ONLY",
            )
        if not rows:
            raise ValueError("no valid periods")
        if o.mode == "collect":
            save = [r for r in rows if ROUTES[s][r["metric_id"]]["allowed"]]
            held = seen - {r["metric_id"] for r in save}
            if held:
                warnings.append("license verification pending; not saved " + ",".join(sorted(held)))
            for i in range(0, len(save), 100):
                batch = save[i : i + 100]
                response = c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += int(response) if s == "cpc_nino515" else len(batch)
            audit_marine_rows(save)
        for w in warnings:
            print("::warning::" + w)
    except Exception as e:
        error = type(e).__name__ + ": " + str(e)[:400]
        print(error, file=sys.stderr)
    if o.mode == "collect":
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": c.sha([s, c.iso(now), o.mode]),
                    "source_id": s,
                    "start_at": c.iso(now),
                    "end_at": c.iso(dt.datetime.now(c.UTC)),
                    "status": "failed" if error else "partial" if warnings else "success",
                    "accepted": accepted,
                    "error": error or ("; ".join(warnings)[:500] if warnings else None),
                    "adapter_version": VERSION,
                }
            },
        )
    if error:
        sys.exit(1)


if __name__ == "__main__":
    main()
