"""WDI annual resources, trade, health, urban and economic indicators. No forecast or daily imputation."""

import argparse, datetime as dt, hashlib, json, os, sys, urllib.parse, urllib.request
import collect as c
from nexus_adapters.world_bank import annual_request_url

VERSION = "5.1.9"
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
        "resources",
        "RES.01",
        "天然資源レント総額の対GDP比",
        "NY.GDP.TOTL.RT.ZS",
        "%",
        0.0,
        100.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "resources",
        "RES.02",
        "石油レントの対GDP比",
        "NY.GDP.PETR.RT.ZS",
        "%",
        0.0,
        100.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "resources",
        "RES.03",
        "天然ガスレントの対GDP比",
        "NY.GDP.NGAS.RT.ZS",
        "%",
        0.0,
        100.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "resources",
        "RES.04",
        "石炭レントの対GDP比",
        "NY.GDP.COAL.RT.ZS",
        "%",
        0.0,
        100.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "resources",
        "RES.05",
        "鉱物レントの対GDP比",
        "NY.GDP.MINR.RT.ZS",
        "%",
        0.0,
        100.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "resources",
        "RES.06",
        "森林レントの対GDP比",
        "NY.GDP.FRST.RT.ZS",
        "%",
        0.0,
        100.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "economy",
        "FIN.41",
        "名目国民総所得 GNI",
        "NY.GNP.MKTP.CD",
        "USD",
        0.0,
        1e16,
        "National accounts / OECD / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.42",
        "1人当たりGNI（Atlas方式）",
        "NY.GNP.PCAP.CD",
        "USD/人",
        0.0,
        10000000.0,
        "National accounts / OECD / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.43",
        "1人当たり実質GDP成長率",
        "NY.GDP.PCAP.KD.ZG",
        "%",
        -100.0,
        1000.0,
        "National accounts / OECD / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.44",
        "一般政府最終消費支出対GDP比",
        "NE.CON.GOVT.ZS",
        "%",
        0.0,
        300.0,
        "National accounts / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.45",
        "民間部門向け国内信用対GDP比",
        "FS.AST.PRVT.GD.ZS",
        "%",
        0.0,
        1000.0,
        "IMF IFS / OECD / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.46",
        "国内上場企業時価総額対GDP比",
        "CM.MKT.LCAP.GD.ZS",
        "%",
        0.0,
        10000.0,
        "World Federation of Exchanges",
        False,
    ),
    (
        "economy",
        "FIN.47",
        "政府税収対GDP比",
        "GC.TAX.TOTL.GD.ZS",
        "%",
        0.0,
        300.0,
        "IMF Government Finance Statistics",
        False,
    ),
    (
        "economy",
        "FIN.48",
        "政府歳入（交付金除外）対GDP比",
        "GC.REV.XGRT.GD.ZS",
        "%",
        0.0,
        300.0,
        "IMF Government Finance Statistics",
        False,
    ),
    (
        "economy",
        "FIN.49",
        "財・サービス純輸出の対GDP比",
        "NE.RSB.GNFS.ZS",
        "%",
        -1000.0,
        1000.0,
        "National accounts / OECD / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.50",
        "対外直接投資純流出対GDP比",
        "BM.KLT.DINV.WD.GD.ZS",
        "%",
        -1000.0,
        1000.0,
        "IMF BOP / UNCTAD / national sources",
        True,
    ),
    ("trade", "TRD.01", "商品輸出総額", "TX.VAL.MRCH.CD.WT", "USD", 0.0, 1e16, "WTO", True),
    ("trade", "TRD.02", "商品輸入総額", "TM.VAL.MRCH.CD.WT", "USD", 0.0, 1e16, "WTO", True),
    (
        "trade",
        "TRD.03",
        "サービス貿易総額対GDP比",
        "BG.GSR.NFSV.GD.ZS",
        "%",
        0.0,
        1000.0,
        "World Bank WDI / IMF balance of payments",
        True,
    ),
    (
        "trade",
        "TRD.04",
        "商品交易条件指数（2015年=100）",
        "TT.PRI.MRCH.XD.WD",
        "指数",
        0.0,
        100000.0,
        "UNCTAD",
        True,
    ),
    (
        "trade",
        "TRD.05",
        "商品輸出に占める食料品割合",
        "TX.VAL.FOOD.ZS.UN",
        "%",
        0.0,
        100.0,
        "UN Comtrade / WITS / World Bank",
        False,
    ),
    (
        "trade",
        "TRD.06",
        "商品輸入に占める食料品割合",
        "TM.VAL.FOOD.ZS.UN",
        "%",
        0.0,
        100.0,
        "UN Comtrade / WITS / World Bank",
        False,
    ),
    (
        "trade",
        "TRD.07",
        "商品輸出に占める燃料割合",
        "TX.VAL.FUEL.ZS.UN",
        "%",
        0.0,
        100.0,
        "UN Comtrade / WITS / World Bank",
        True,
    ),
    (
        "trade",
        "TRD.08",
        "商品輸入に占める燃料割合",
        "TM.VAL.FUEL.ZS.UN",
        "%",
        0.0,
        100.0,
        "UN Comtrade / WITS / World Bank",
        False,
    ),
    (
        "trade",
        "TRD.09",
        "商品輸出に占める製造品割合",
        "TX.VAL.MANF.ZS.UN",
        "%",
        0.0,
        100.0,
        "UN Comtrade / WITS / World Bank",
        True,
    ),
    (
        "urban",
        "URB.01",
        "陸地面積当たり人口密度",
        "EN.POP.DNST",
        "人/km²",
        0.0,
        1000000.0,
        "FAO / World Bank",
        True,
    ),
    (
        "urban",
        "URB.02",
        "都市人口増加率",
        "SP.URB.GROW",
        "%",
        -100.0,
        1000.0,
        "UN World Urbanization Prospects / World Bank",
        True,
    ),
    (
        "urban",
        "URB.03",
        "最大都市人口の都市人口比",
        "EN.URB.LCTY.UR.ZS",
        "%",
        0.0,
        100.0,
        "UN World Urbanization Prospects 2018",
        True,
    ),
    (
        "transport",
        "IND.09",
        "鉄道路線総延長",
        "IS.RRS.TOTL.KM",
        "km",
        0.0,
        10000000.0,
        "UIC Railisa",
        True,
    ),
    (
        "transport",
        "IND.10",
        "鉄道旅客輸送人キロ",
        "IS.RRS.PASG.KM",
        "百万人km",
        0.0,
        1000000000.0,
        "UIC Railisa / OECD",
        True,
    ),
    (
        "transport",
        "IND.11",
        "鉄道貨物輸送トンキロ",
        "IS.RRS.GOOD.MT.K6",
        "百万tkm",
        0.0,
        1000000000.0,
        "UIC Railisa / OECD",
        True,
    ),
    (
        "transport",
        "IND.12",
        "登録航空会社の出発便数",
        "IS.AIR.DPRT",
        "便",
        0.0,
        1000000000.0,
        "ICAO",
        True,
    ),
    (
        "health",
        "SOC.39",
        "結核罹患率（人口10万人当たり）",
        "SH.TBS.INCD",
        "人/10万人",
        0.0,
        100000.0,
        "WHO Global Tuberculosis Report",
        True,
    ),
    (
        "health",
        "SOC.40",
        "妊産婦死亡比（出生10万当たり・モデル推計）",
        "SH.STA.MMRT",
        "人/10万出生",
        0.0,
        100000.0,
        "WHO / UNICEF / UNFPA / World Bank",
        True,
    ),
    (
        "health",
        "SOC.41",
        "人口千人当たり看護師・助産師数",
        "SH.MED.NUMW.P3",
        "人/千人",
        0.0,
        1000.0,
        "WHO / OECD / country data",
        True,
    ),
    (
        "health",
        "SOC.42",
        "1人当たり経常医療支出",
        "SH.XPD.CHEX.PC.CD",
        "USD/人",
        0.0,
        1000000.0,
        "WHO Global Health Expenditure Database",
        True,
    ),
    (
        "health",
        "SOC.43",
        "経常医療支出に占める国内一般政府支出割合",
        "SH.XPD.GHED.CH.ZS",
        "%",
        0.0,
        100.0,
        "WHO Global Health Expenditure Database",
        True,
    ),
    (
        "health",
        "SOC.44",
        "15歳以上1人当たり純アルコール消費量（推計）",
        "SH.ALC.PCAP.LI",
        "L/人",
        0.0,
        1000.0,
        "WHO Global Health Observatory",
        True,
    ),
    (
        "health",
        "SOC.45",
        "成人の現在たばこ使用率",
        "SH.PRV.SMOK",
        "%",
        0.0,
        100.0,
        "WHO Global Health Observatory",
        True,
    ),
    (
        "health",
        "SOC.46",
        "自殺死亡率（人口10万人当たり）",
        "SH.STA.SUIC.P5",
        "人/10万人",
        0.0,
        100000.0,
        "WHO Global Health Observatory",
        True,
    ),
    (
        "health",
        "SOC.47",
        "30～70歳の主要4非感染性疾患による死亡確率",
        "SH.DYN.NCOM.ZS",
        "%",
        0.0,
        100.0,
        "WHO Global Health Observatory",
        True,
    ),
    (
        "biodiversity",
        "ENV.07",
        "絶滅危惧鳥類種数",
        "EN.BIR.THRD.NO",
        "種",
        0.0,
        1000000.0,
        "IUCN / UNEP-WCMC",
        False,
    ),
    (
        "biodiversity",
        "ENV.08",
        "絶滅危惧哺乳類種数",
        "EN.MAM.THRD.NO",
        "種",
        0.0,
        1000000.0,
        "IUCN / UNEP-WCMC",
        False,
    ),
    (
        "biodiversity",
        "ENV.09",
        "絶滅危惧魚類種数",
        "EN.FSH.THRD.NO",
        "種",
        0.0,
        1000000.0,
        "FishBase",
        False,
    ),
    (
        "water",
        "WAT.11",
        "国内再生可能淡水資源総量",
        "ER.H2O.INTR.K3",
        "十億m³",
        0.0,
        10000000.0,
        "FAO AQUASTAT",
        True,
    ),
    (
        "water",
        "WAT.12",
        "国内淡水資源に対する年間淡水取水割合",
        "ER.H2O.FWTL.ZS",
        "%",
        0.0,
        1000000.0,
        "FAO AQUASTAT",
        True,
    ),
    (
        "urban",
        "URB.04",
        "標高5m未満の陸地面積割合",
        "AG.LND.EL5M.ZS",
        "%",
        0.0,
        100.0,
        "NASA SEDAC / CIESIN",
        False,
    ),
    (
        "biodiversity",
        "ENV.10",
        "WHO指針超過PM2.5曝露人口割合（原典旧基準）",
        "EN.ATM.PM25.MC.ZS",
        "%",
        0.0,
        100.0,
        "IHME GBD 2017",
        False,
    ),
    (
        "wealth",
        "RES.07",
        "天然資源枯渇費用の対GNI比",
        "NY.ADJ.DRES.GN.ZS",
        "%",
        0.0,
        1000.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "wealth",
        "RES.08",
        "エネルギー資源枯渇費用の対GNI比",
        "NY.ADJ.DNGY.GN.ZS",
        "%",
        0.0,
        1000.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "wealth",
        "RES.09",
        "純森林資源枯渇費用の対GNI比",
        "NY.ADJ.DFOR.GN.ZS",
        "%",
        0.0,
        1000.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "wealth",
        "RES.10",
        "調整純貯蓄の対GNI比（粒子状物質被害含む）",
        "NY.ADJ.SVNG.GN.ZS",
        "%",
        -1000.0,
        1000.0,
        "World Bank Changing Wealth of Nations",
        True,
    ),
    (
        "education",
        "EDU.05",
        "初等教育教員数",
        "SE.PRM.TCHR",
        "人",
        0.0,
        100000000.0,
        "UNESCO UIS",
        True,
    ),
    (
        "education",
        "EDU.06",
        "初等教育教員1人当たり児童数",
        "SE.PRM.ENRL.TC.ZS",
        "人/教員",
        0.0,
        1000.0,
        "UNESCO UIS",
        True,
    ),
    (
        "labor",
        "LAB.09",
        "就業者1人当たり実質GDP（2021年PPP）",
        "SL.GDP.PCAP.EM.KD",
        "2021国際ドル/人",
        0.0,
        100000000.0,
        "World Bank estimates / ILO / UN / OECD",
        True,
    ),
    (
        "labor",
        "LAB.10",
        "脆弱な雇用の就業者割合（ILO推計）",
        "SL.EMP.VULN.ZS",
        "%",
        0.0,
        100.0,
        "ILO modelled estimates / World Bank",
        True,
    ),
]
ROUTES = {}
for group, mid, name, code, unit, lo, hi, attr, allowed in ROWS:
    s = f"wb_{group}519"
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
    c.register_source_metadata(SOURCES)


def request_url(r, now):
    return annual_request_url(WB, r["variable"], now)


def fetch(url):
    base = url.split("?")[0]
    if base not in {WB + r["variable"] for rs in ROUTES.values() for r in rs.values()}:
        raise ValueError("source allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url,
            headers={
                "User-Agent": "StudyPortal-WorldLog/5.1.9 noncommercial",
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
    if m == "TRD.04":
        extra["license_reviewed_on"] = "2026-12-09"
        extra["license_indicator_url"] = (
            "https://databank.worldbank.org/metadataglossary/world-development-indicators/series/"
            + r["variable"]
        )
        extra["license_provider_url"] = "https://unctadstat.unctad.org/EN/About.html"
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
    if m == "TRD.04":
        out["attribution"] += "; United Nations Trade and Development Data Hub (UNCTADstat)"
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
    if o.mode == "collect" and os.getenv("WORLD_519_ENABLED") != "true":
        p.error("WORLD_519_ENABLED must be true")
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
