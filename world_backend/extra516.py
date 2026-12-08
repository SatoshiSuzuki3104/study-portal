"""WDI annual infrastructure, industry and environmental indicators. No forecast or daily imputation."""

import argparse, datetime as dt, hashlib, json, os, sys, urllib.parse, urllib.request
import collect as c

VERSION = "5.1.6"
WB = "https://api.worldbank.org/v2/country/JPN/indicator/"
DOC = "https://datahelpdesk.worldbank.org/knowledgebase/articles/889392"
TERMS = "https://data.worldbank.org/summary-terms-of-use"
JMP = "WHO/UNICEF Joint Monitoring Programme (JMP)"
FAO = "FAO AQUASTAT"
IEA = "IEA Energy Statistics Data Browser"
NA = "National statistical offices / central banks / World Bank national accounts"
OECD = NA + " / OECD National Accounts"
EDGAR = "European Commission JRC / IEA, EDGAR Community GHG Database"
# source group, id, Japanese definition, WDI indicator, unit, plausible bounds, original provider, verified display licence
# False = probe only, no DB rows. Source pages identify the unit (API unit may be blank).
ROWS = [
    (
        "water",
        "WAT.01",
        "基礎的飲料水サービス利用人口割合",
        "SH.H2O.BASW.ZS",
        "%",
        0,
        100,
        JMP,
        True,
    ),
    (
        "water",
        "WAT.02",
        "安全に管理された飲料水サービス利用人口割合",
        "SH.H2O.SMDW.ZS",
        "%",
        0,
        100,
        JMP,
        True,
    ),
    (
        "water",
        "WAT.03",
        "基礎的衛生設備サービス利用人口割合",
        "SH.STA.BASS.ZS",
        "%",
        0,
        100,
        JMP,
        True,
    ),
    (
        "water",
        "WAT.04",
        "安全に管理された衛生設備サービス利用人口割合",
        "SH.STA.SMSS.ZS",
        "%",
        0,
        100,
        JMP,
        True,
    ),
    ("water", "WAT.05", "農業用淡水取水割合", "ER.H2O.FWAG.ZS", "%", 0, 100, FAO, True),
    ("water", "WAT.06", "生活用淡水取水割合", "ER.H2O.FWDM.ZS", "%", 0, 100, FAO, True),
    ("water", "WAT.07", "工業用淡水取水割合", "ER.H2O.FWIN.ZS", "%", 0, 100, FAO, True),
    (
        "water",
        "WAT.08",
        "水ストレス（利用可能淡水資源に対する取水）",
        "ER.H2O.FWST.ZS",
        "%",
        0,
        10000,
        FAO,
        True,
    ),
    (
        "water",
        "WAT.09",
        "淡水取水量当たり実質GDP（2015年米ドル）",
        "ER.GDP.FWTL.M3.KD",
        "2015 USD/m³",
        0,
        1e6,
        "World Bank WDI / AQUASTAT and GDP series",
        True,
    ),
    (
        "water",
        "WAT.10",
        "人口1人当たり国内再生可能淡水資源量",
        "ER.H2O.INTR.PC",
        "m³/人",
        0,
        1e7,
        FAO,
        True,
    ),
    (
        "energy",
        "PWR.22",
        "電力アクセス人口割合",
        "EG.ELC.ACCS.ZS",
        "%",
        0,
        100,
        "World Bank / ESMAP SDG 7.1.1",
        True,
    ),
    ("energy", "PWR.23", "石炭火力発電電力量割合", "EG.ELC.COAL.ZS", "%", 0, 100, IEA, True),
    ("energy", "PWR.24", "天然ガス火力発電電力量割合", "EG.ELC.NGAS.ZS", "%", 0, 100, IEA, True),
    ("energy", "PWR.25", "原子力発電電力量割合", "EG.ELC.NUCL.ZS", "%", 0, 100, IEA, True),
    ("energy", "PWR.26", "水力発電電力量割合", "EG.ELC.HYRO.ZS", "%", 0, 100, IEA, True),
    (
        "energy",
        "PWR.27",
        "水力を除く再エネ発電電力量割合",
        "EG.ELC.RNWX.ZS",
        "%",
        0,
        100,
        IEA,
        True,
    ),
    ("energy", "PWR.28", "送配電損失率（発電電力量比）", "EG.ELC.LOSS.ZS", "%", 0, 100, IEA, True),
    (
        "energy",
        "PWR.29",
        "人口1人当たり電力消費量",
        "EG.USE.ELEC.KH.PC",
        "kWh/人",
        0,
        1e6,
        IEA,
        True,
    ),
    (
        "energy",
        "PWR.30",
        "一次エネルギー原単位（2021年PPP GDP）",
        "EG.EGY.PRIM.PP.KD",
        "MJ/2021 PPP USD",
        0,
        1e4,
        "Tracking SDG 7 / IEA, IRENA, UN, World Bank, WHO",
        False,
    ),
    ("energy", "PWR.31", "化石燃料エネルギー消費割合", "EG.USE.COMM.FO.ZS", "%", 0, 100, IEA, True),
    ("energy", "PWR.32", "エネルギー純輸入依存率", "EG.IMP.CONS.ZS", "%", -10000, 10000, IEA, True),
    (
        "energy",
        "PWR.33",
        "クリーンな調理用燃料・技術へのアクセス人口割合",
        "EG.CFT.ACCS.ZS",
        "%",
        0,
        100,
        "Tracking SDG 7 / IEA, IRENA, UN, World Bank, WHO",
        False,
    ),
    ("economy", "FIN.27", "実質GDP成長率", "NY.GDP.MKTP.KD.ZG", "%", -100, 1000, OECD, True),
    (
        "economy",
        "FIN.28",
        "消費者物価上昇率",
        "FP.CPI.TOTL.ZG",
        "%",
        -100,
        10000,
        "IMF International Financial Statistics",
        True,
    ),
    ("economy", "FIN.29", "GDPデフレーター上昇率", "NY.GDP.DEFL.KD.ZG", "%", -100, 10000, NA, True),
    ("economy", "FIN.30", "総固定資本形成の対GDP比", "NE.GDI.FTOT.ZS", "%", -100, 300, OECD, True),
    ("economy", "FIN.31", "国内総貯蓄の対GDP比", "NY.GDS.TOTL.ZS", "%", -300, 300, OECD, True),
    ("economy", "FIN.32", "財・サービス輸出の対GDP比", "NE.EXP.GNFS.ZS", "%", 0, 1000, NA, True),
    ("economy", "FIN.33", "財・サービス輸入の対GDP比", "NE.IMP.GNFS.ZS", "%", 0, 1000, NA, True),
    (
        "economy",
        "FIN.34",
        "経常収支の対GDP比",
        "BN.CAB.XOKA.GD.ZS",
        "%",
        -1000,
        1000,
        "IMF Balance of Payments / World Bank WDI / OECD",
        True,
    ),
    (
        "economy",
        "FIN.35",
        "対内直接投資純流入の対GDP比",
        "BX.KLT.DINV.WD.GD.ZS",
        "%",
        -1000,
        1000,
        "IMF IFS and Balance of Payments / World Bank IDS and GDP / OECD",
        True,
    ),
    (
        "economy",
        "FIN.36",
        "研究開発支出の対GDP比",
        "GB.XPD.RSDV.GD.ZS",
        "%",
        0,
        100,
        "UNESCO Institute for Statistics",
        True,
    ),
    ("industry", "IND.01", "製造業付加価値の対GDP比", "NV.IND.MANF.ZS", "%", -100, 100, NA, True),
    (
        "industry",
        "IND.02",
        "鉱工業・建設業等付加価値の対GDP比",
        "NV.IND.TOTL.ZS",
        "%",
        -100,
        100,
        NA,
        True,
    ),
    (
        "industry",
        "IND.03",
        "サービス業付加価値の対GDP比",
        "NV.SRV.TOTL.ZS",
        "%",
        -100,
        100,
        NA,
        True,
    ),
    (
        "industry",
        "IND.04",
        "農林水産業付加価値の対GDP比",
        "NV.AGR.TOTL.ZS",
        "%",
        -100,
        100,
        OECD,
        True,
    ),
    (
        "industry",
        "IND.05",
        "製造品輸出に占めるハイテク製品割合",
        "TX.VAL.TECH.MF.ZS",
        "%",
        0,
        100,
        "UN Comtrade / World Bank WITS",
        True,
    ),
    (
        "industry",
        "IND.06",
        "登録航空会社の航空旅客輸送人数",
        "IS.AIR.PSGR",
        "人",
        0,
        1e10,
        "ICAO Civil Aviation Statistics / staff estimates",
        True,
    ),
    (
        "industry",
        "IND.07",
        "登録航空会社の航空貨物輸送量",
        "IS.AIR.GOOD.MT.K1",
        "百万t·km",
        0,
        1e8,
        "ICAO Civil Aviation Statistics / staff estimates",
        True,
    ),
    ("industry", "IND.08", "港湾コンテナ取扱量", "IS.SHP.GOOD.TU", "TEU", 0, 1e10, "UNCTAD", True),
    (
        "environment",
        "ENV.01",
        "人口加重PM2.5年平均曝露濃度",
        "EN.ATM.PM25.MC.M3",
        "μg/m³",
        0,
        1000,
        "IHME Global Burden of Disease Air Pollution Exposure Estimates",
        False,
    ),
    (
        "environment",
        "ENV.02",
        "陸域保護地域割合",
        "ER.LND.PTLD.ZS",
        "%",
        0,
        100,
        "UNEP-WCMC / IUCN Protected Planet",
        False,
    ),
    (
        "environment",
        "ENV.03",
        "領海に占める海洋保護地域割合",
        "ER.MRN.PTMR.ZS",
        "%",
        0,
        100,
        "UNEP-WCMC / IUCN Protected Planet",
        False,
    ),
    (
        "environment",
        "ENV.04",
        "人口1人当たりCO₂排出量（土地利用・林業除外）",
        "EN.GHG.CO2.PC.CE.AR5",
        "t CO₂e/人",
        0,
        1000,
        EDGAR,
        True,
    ),
    (
        "environment",
        "ENV.05",
        "CH₄排出量（土地利用・林業除外）",
        "EN.GHG.CH4.MT.CE.AR5",
        "Mt CO₂e",
        0,
        1e6,
        EDGAR,
        False,
    ),
    (
        "environment",
        "ENV.06",
        "N₂O排出量（土地利用・林業除外）",
        "EN.GHG.N2O.MT.CE.AR5",
        "Mt CO₂e",
        0,
        1e6,
        EDGAR,
        True,
    ),
    (
        "health",
        "SOC.23",
        "人口千人当たり医師数",
        "SH.MED.PHYS.ZS",
        "人/千人",
        0,
        100,
        "WHO Global Health Workforce / OECD / country data",
        True,
    ),
    (
        "health",
        "SOC.24",
        "人口千人当たり病床数",
        "SH.MED.BEDS.ZS",
        "床/千人",
        0,
        100,
        "WHO / country data",
        True,
    ),
    (
        "health",
        "SOC.25",
        "経常医療支出の対GDP比",
        "SH.XPD.CHEX.GD.ZS",
        "%",
        0,
        100,
        "WHO Global Health Expenditure Database",
        True,
    ),
    (
        "health",
        "SOC.26",
        "インターネット利用人口割合",
        "IT.NET.USER.ZS",
        "%",
        0,
        100,
        "ITU World Telecommunication/ICT Indicators Database",
        True,
    ),
]
ROUTES = {}
for group, mid, name, code, unit, lo, hi, attr, allowed in ROWS:
    s = f"wb_{group}516"
    ROUTES.setdefault(s, {})[mid] = {
        "name": "日本 " + name + "（年次）",
        "variable": code,
        "unit": unit,
        "lo": lo,
        "hi": hi,
        "attr": attr,
        "allowed": allowed,
        "doc": "https://data.worldbank.org/indicator/" + code,
    }
SOURCES = {s: (WB, DOC, "World Bank / World Development Indicators (Japan)") for s in ROUTES}


def install():
    for s, (_, doc, attr) in SOURCES.items():
        c.DOC[s] = doc
        c.ATTR[s] = attr


def request_url(r, now):
    return (
        WB
        + r["variable"]
        + "?"
        + urllib.parse.urlencode(
            {
                "format": "json",
                "source": 2,
                "date": f"{now.year - 15}:{now.year - 1}",
                "per_page": 50,
            }
        )
    )


def fetch(url):
    base = url.split("?")[0]
    if base not in {WB + r["variable"] for rs in ROUTES.values() for r in rs.values()}:
        raise ValueError("source allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url,
            headers={
                "User-Agent": "StudyPortal-WorldLog/5.1.6 noncommercial",
                "Accept": "application/json",
            },
        ),
        timeout=25,
    ) as response:
        raw = response.read(1_000_001)
        if response.status != 200 or not raw or len(raw) > 1_000_000:
            raise ValueError("invalid HTTP response")
    return raw, hashlib.sha256(raw).hexdigest()


def record(s, m, y, v, now, digest, url):
    r = ROUTES[s][m]
    a = dt.date(y, 1, 1)
    b = dt.date(y + 1, 1, 1)
    end = b - dt.timedelta(days=1)
    extra = {
        "period_type": "year",
        "period_label": str(y),
        "period_start": str(a),
        "period_end_exclusive": str(b),
        "date_basis": "原典の対象年（終了日で検索、日次値ではない）",
        "formula": "WDI 原典公表値 " + r["variable"],
        "source_variable": r["variable"],
        "publication_time_unknown": True,
        "reference_only": True,
        "license_url": TERMS,
        "license_status": "WDI CC BY 4.0 表示確認" if r["allowed"] else "probe only",
    }
    out = c.record(
        s,
        m,
        end,
        "DERIVED",
        v,
        r["unit"],
        now,
        digest,
        url,
        {"id": "japan", "name": "日本全国", "kind": "region"},
        "原典の年次統計・改訂あり。日次観測ではない。",
        extra=extra,
    )
    out.update(
        valid_from=c.iso(dt.datetime.combine(a, dt.time(), c.UTC)),
        valid_to=c.iso(dt.datetime.combine(b, dt.time(), c.UTC)),
        adapter_version=VERSION,
        docs_url=r["doc"],
        attribution="The World Bank: World Development Indicators: " + r["attr"],
    )
    return out


def parse(s, m, raw, digest, url, now, periods):
    r = ROUTES[s][m]
    data = json.loads(raw)
    if (
        not isinstance(data, list)
        or len(data) != 2
        or not isinstance(data[0], dict)
        or str(data[0].get("pages")) != "1"
        or not isinstance(data[1], list)
    ):
        raise ValueError("WDI schema/pagination mismatch")
    if data[0].get("sourceid") is not None and str(data[0]["sourceid"]) != "2":
        raise ValueError("WDI source mismatch")
    seen = set()
    out = []
    warnings = []
    for p in data[1]:
        if p.get("countryiso3code") != "JPN" or p.get("indicator", {}).get("id") != r["variable"]:
            raise ValueError("WDI country/indicator mismatch")
        y = int(p["date"])
        v = p.get("value")
        if y in seen:
            raise ValueError("duplicate WDI year")
        seen.add(y)
        if not now.year - 15 <= y < now.year or v is None:
            continue
        if not c.number(v, r["lo"], r["hi"]):
            warnings.append(f"{m} {y} invalid numeric value")
            continue
        out.append(record(s, m, y, v, now, digest, url))
    return sorted(out, key=lambda x: x["local_date"])[-min(periods, 5) :], warnings


def run(s, now, periods):
    rows = []
    warnings = []
    for m, r in ROUTES[s].items():
        url = request_url(r, now)
        try:
            raw, digest = fetch(url)
            rs, ws = parse(s, m, raw, digest, url, now, periods)
            rows.extend(rs)
            warnings.extend(ws)
            if not rs:
                warnings.append(m + " no valid annual values")
        except Exception as e:
            warnings.append(m + " " + type(e).__name__ + " " + str(e)[:180])
    return rows, warnings


def saveable(s, rows):
    return [r for r in rows if ROUTES[s][r["metric_id"]]["allowed"]]


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True, choices=ROUTES)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--periods", type=int, default=5)
    o = p.parse_args()
    if not 1 <= o.periods <= 5:
        p.error("periods must be 1..5")
    if o.mode == "collect" and os.getenv("WORLD_516_ENABLED") != "true":
        p.error("WORLD_516_ENABLED must be true")
    s = o.source
    now = dt.datetime.now(c.UTC)
    error = None
    warnings = []
    accepted = 0
    try:
        rows, warnings = run(s, now, o.periods)
        seen = {r["metric_id"] for r in rows}
        for m in sorted(seen):
            rs = [r for r in rows if r["metric_id"] == m]
            last = max(rs, key=lambda x: x["local_date"])
            print(
                m,
                len(rs),
                "years; latest",
                last["extra"]["period_label"],
                last["value_numeric"],
                last["canonical_unit"],
                "SAVE" if ROUTES[s][m]["allowed"] else "PROBE ONLY",
            )
        if not rows:
            raise ValueError("no valid annual records; " + "; ".join(warnings)[:400])
        if o.mode == "collect":
            save = saveable(s, rows)
            held = seen - {r["metric_id"] for r in save}
            if held:
                warnings.append("license hold; not saved " + ",".join(sorted(held)))
            for i in range(0, len(save), 100):
                batch = save[i : i + 100]
                c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += len(batch)
        for w in warnings:
            print("::warning::" + w)
    except Exception as e:
        error = type(e).__name__ + ": " + str(e)[:500]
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
