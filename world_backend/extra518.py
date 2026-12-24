"""WDI annual population, labor, science, ICT, agriculture and economic indicators. No forecast or daily imputation."""

import datetime as dt
import collect as c
from nexus_adapters.world_bank import (
    annual_cli,
    annual_request_url,
    fetch_annual,
    parse_annual,
    run_annual,
)

VERSION = "5.1.8"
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
        "population",
        "SOC.27",
        "人口増加率",
        "SP.POP.GROW",
        "%",
        -100.0,
        100.0,
        "UN / national statistical offices / Eurostat",
        True,
    ),
    (
        "population",
        "SOC.28",
        "粗出生率（人口千人当たり）",
        "SP.DYN.CBRT.IN",
        "人/千人",
        0.0,
        100.0,
        "UN / national statistical offices / Eurostat",
        True,
    ),
    (
        "population",
        "SOC.29",
        "粗死亡率（人口千人当たり）",
        "SP.DYN.CDRT.IN",
        "人/千人",
        0.0,
        100.0,
        "UN / national statistical offices / Eurostat",
        True,
    ),
    (
        "population",
        "SOC.30",
        "純移民数（入国超過）",
        "SM.POP.NETM",
        "人",
        -100000000.0,
        100000000.0,
        "UN World Population Prospects",
        True,
    ),
    (
        "population",
        "SOC.31",
        "老年従属人口指数（15～64歳人口比）",
        "SP.POP.DPND.OL",
        "%",
        0.0,
        300.0,
        "UN World Population Prospects / World Bank",
        True,
    ),
    (
        "population",
        "SOC.32",
        "年少従属人口指数（15～64歳人口比）",
        "SP.POP.DPND.YG",
        "%",
        0.0,
        300.0,
        "UN World Population Prospects / World Bank",
        True,
    ),
    (
        "population",
        "SOC.33",
        "0～14歳人口割合",
        "SP.POP.0014.TO.ZS",
        "%",
        0.0,
        100.0,
        "UN World Population Prospects",
        True,
    ),
    (
        "labor",
        "LAB.01",
        "労働力率（15歳以上・ILO推計）",
        "SL.TLF.CACT.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.02",
        "女性労働力率（15歳以上・ILO推計）",
        "SL.TLF.CACT.FE.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.03",
        "男性労働力率（15歳以上・ILO推計）",
        "SL.TLF.CACT.MA.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.04",
        "若年失業率（15～24歳・ILO推計）",
        "SL.UEM.1524.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.05",
        "農林水産業就業者割合（ILO推計）",
        "SL.AGR.EMPL.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.06",
        "鉱工業等就業者割合（ILO推計）",
        "SL.IND.EMPL.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.07",
        "サービス業就業者割合（ILO推計）",
        "SL.SRV.EMPL.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "labor",
        "LAB.08",
        "就業率（15歳以上人口比・ILO推計）",
        "SL.EMP.TOTL.SP.ZS",
        "%",
        0.0,
        100.0,
        "ILO Modelled Estimates",
        True,
    ),
    (
        "education",
        "EDU.01",
        "初等教育総就学率",
        "SE.PRM.ENRR",
        "%",
        0.0,
        250.0,
        "UNESCO Institute for Statistics",
        True,
    ),
    (
        "education",
        "EDU.02",
        "中等教育総就学率",
        "SE.SEC.ENRR",
        "%",
        0.0,
        250.0,
        "UNESCO Institute for Statistics",
        True,
    ),
    (
        "education",
        "EDU.03",
        "高等教育総就学率",
        "SE.TER.ENRR",
        "%",
        0.0,
        250.0,
        "UNESCO Institute for Statistics",
        True,
    ),
    (
        "education",
        "EDU.04",
        "政府教育支出の対GDP比",
        "SE.XPD.TOTL.GD.ZS",
        "%",
        0.0,
        100.0,
        "UNESCO Institute for Statistics",
        True,
    ),
    (
        "science",
        "SCI.01",
        "人口百万人当たり研究者数（R&D）",
        "SP.POP.SCIE.RD.P6",
        "人/百万人",
        0.0,
        1000000.0,
        "UNESCO Institute for Statistics",
        True,
    ),
    (
        "science",
        "SCI.02",
        "人口百万人当たり研究開発技術者数",
        "SP.POP.TECH.RD.P6",
        "人/百万人",
        0.0,
        1000000.0,
        "UNESCO Institute for Statistics",
        True,
    ),
    (
        "science",
        "SCI.03",
        "居住者特許出願件数",
        "IP.PAT.RESD",
        "件",
        0.0,
        100000000.0,
        "WIPO Patent Report",
        True,
    ),
    (
        "science",
        "SCI.04",
        "非居住者特許出願件数",
        "IP.PAT.NRES",
        "件",
        0.0,
        100000000.0,
        "WIPO Patent Report",
        True,
    ),
    (
        "science",
        "SCI.05",
        "居住者意匠出願意匠数",
        "IP.IDS.RSCT",
        "意匠数",
        0.0,
        100000000.0,
        "WIPO Statistics Database",
        True,
    ),
    (
        "science",
        "SCI.06",
        "非居住者意匠出願意匠数",
        "IP.IDS.NRCT",
        "意匠数",
        0.0,
        100000000.0,
        "WIPO Statistics Database",
        True,
    ),
    (
        "science",
        "SCI.07",
        "科学技術雑誌論文数",
        "IP.JRN.ARTC.SC",
        "件",
        0.0,
        100000000.0,
        "NSF Science and Engineering Indicators",
        True,
    ),
    (
        "digital",
        "ICT.01",
        "人口百人当たり携帯電話契約数",
        "IT.CEL.SETS.P2",
        "契約/百人",
        0.0,
        1000.0,
        "ITU World Telecommunication/ICT Indicators",
        True,
    ),
    (
        "digital",
        "ICT.02",
        "人口百人当たり固定電話契約数",
        "IT.MLT.MAIN.P2",
        "契約/百人",
        0.0,
        1000.0,
        "ITU World Telecommunication/ICT Indicators",
        True,
    ),
    (
        "digital",
        "ICT.03",
        "人口百人当たり固定ブロードバンド契約数",
        "IT.NET.BBND.P2",
        "契約/百人",
        0.0,
        1000.0,
        "ITU World Telecommunication/ICT Indicators",
        True,
    ),
    (
        "digital",
        "ICT.04",
        "人口百万人当たり安全なインターネットサーバー数",
        "IT.NET.SECR.P6",
        "台/百万人",
        0.0,
        1000000000.0,
        "Netcraft / World Bank",
        False,
    ),
    (
        "agriculture",
        "AGR.07",
        "食料生産指数（2014～2016年=100）",
        "AG.PRD.FOOD.XD",
        "指数",
        0.0,
        100000.0,
        "FAO",
        True,
    ),
    (
        "agriculture",
        "AGR.08",
        "作物生産指数（2014～2016年=100）",
        "AG.PRD.CROP.XD",
        "指数",
        0.0,
        100000.0,
        "FAO",
        True,
    ),
    (
        "agriculture",
        "AGR.09",
        "畜産生産指数（2014～2016年=100）",
        "AG.PRD.LVSK.XD",
        "指数",
        0.0,
        100000.0,
        "FAO",
        True,
    ),
    ("agriculture", "AGR.10", "穀物生産量", "AG.PRD.CREL.MT", "t", 0.0, 10000000000.0, "FAO", True),
    (
        "agriculture",
        "AGR.11",
        "漁獲生産量（養殖を除く）",
        "ER.FSH.CAPT.MT",
        "t",
        0.0,
        10000000000.0,
        "FAO",
        True,
    ),
    (
        "agriculture",
        "AGR.12",
        "養殖生産量",
        "ER.FSH.AQUA.MT",
        "t",
        0.0,
        10000000000.0,
        "FAO",
        True,
    ),
    (
        "agriculture",
        "AGR.13",
        "穀物収穫面積",
        "AG.LND.CREL.HA",
        "ha",
        0.0,
        1000000000.0,
        "FAO",
        True,
    ),
    (
        "agriculture",
        "AGR.14",
        "永年作物栽培地の国土面積割合",
        "AG.LND.CROP.ZS",
        "%",
        0.0,
        100.0,
        "FAO",
        True,
    ),
    (
        "agriculture",
        "AGR.15",
        "肥料消費量の国内肥料生産量比",
        "AG.CON.FERT.PT.ZS",
        "%",
        0.0,
        10000000.0,
        "FAO",
        True,
    ),
    (
        "health",
        "SOC.34",
        "新生児死亡率（出生千人当たり）",
        "SH.DYN.NMRT",
        "人/千出生",
        0.0,
        1000.0,
        "UN IGME / UNICEF / WHO / World Bank",
        True,
    ),
    (
        "health",
        "SOC.35",
        "乳児死亡率（出生千人当たり）",
        "SP.DYN.IMRT.IN",
        "人/千出生",
        0.0,
        1000.0,
        "UN IGME / UNICEF / WHO / World Bank",
        True,
    ),
    (
        "health",
        "SOC.36",
        "DPT予防接種率（12～23か月児）",
        "SH.IMM.IDPT",
        "%",
        0.0,
        100.0,
        "WHO / UNICEF",
        True,
    ),
    (
        "health",
        "SOC.37",
        "麻疹予防接種率（12～23か月児）",
        "SH.IMM.MEAS",
        "%",
        0.0,
        100.0,
        "WHO / UNICEF",
        True,
    ),
    (
        "health",
        "SOC.38",
        "経常医療支出に占める自己負担割合",
        "SH.XPD.OOPC.CH.ZS",
        "%",
        0.0,
        100.0,
        "WHO Global Health Expenditure Database",
        True,
    ),
    (
        "energy",
        "PWR.34",
        "再エネ発電電力量割合（水力を含む・全国）",
        "EG.ELC.RNEW.ZS",
        "%",
        0.0,
        100.0,
        "IEA Energy Statistics Data Browser",
        True,
    ),
    (
        "energy",
        "PWR.35",
        "人口1人当たりエネルギー使用量（石油換算）",
        "EG.USE.PCAP.KG.OE",
        "kg石油換算/人",
        0.0,
        1000000.0,
        "IEA Energy Statistics Data Browser",
        True,
    ),
    (
        "economy",
        "FIN.37",
        "名目GDP総額（米ドル）",
        "NY.GDP.MKTP.CD",
        "USD",
        0.0,
        1e16,
        "National accounts / OECD / World Bank",
        True,
    ),
    (
        "economy",
        "FIN.38",
        "中央政府債務の対GDP比",
        "GC.DOD.TOTL.GD.ZS",
        "%",
        0.0,
        10000.0,
        "IMF Government Finance Statistics",
        True,
    ),
    (
        "economy",
        "FIN.39",
        "外貨準備等総額（金を含む）",
        "FI.RES.TOTL.CD",
        "USD",
        0.0,
        1e16,
        "IMF International Financial Statistics",
        True,
    ),
    (
        "economy",
        "FIN.40",
        "家計・対家計民間非営利団体の最終消費支出対GDP比",
        "NE.CON.PRVT.ZS",
        "%",
        0.0,
        300.0,
        "National accounts / OECD / World Bank",
        True,
    ),
]
ROUTES = {}
for group, mid, name, code, unit, lo, hi, attr, allowed in ROWS:
    s = f"wb_{group}518"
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
    return fetch_annual(c.OPENER, WB, ROUTES, VERSION, url)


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
    if m in ("LAB.03", "AGR.12"):
        extra["license_reviewed_on"] = "2026-12-09"
        extra["license_indicator_url"] = (
            "https://databank.worldbank.org/metadataglossary/world-development-indicators/series/"
            + r["variable"]
        )
        extra["license_provider_url"] = (
            "https://www.ilo.org/rights-and-permissions"
            if m == "LAB.03"
            else "https://www.fao.org/contact-us/terms/db-terms-of-use/en/"
        )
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
    if m == "AGR.12":
        accessed = now.strftime("%d %B %Y")
        out["attribution"] += (
            "; FAO. FishStat: Aquaculture production. "
            f"Accessed via WDI on {accessed}. "
            "https://www.fao.org/fishery/en/collection/aquaculture Licence: CC-BY-4.0."
        )
    return out


def parse(s, m, raw, digest, url, now, periods):
    return parse_annual(
        ROUTES[s][m],
        m,
        raw,
        now,
        periods,
        lambda year, value: record(s, m, year, value, now, digest, url),
    )


def run(s, now, periods):
    return run_annual(ROUTES, s, now, periods, request_url, fetch, parse, batch_base=WB)


def saveable(s, rows):
    return [r for r in rows if ROUTES[s][r["metric_id"]]["allowed"]]


def main():
    install()
    annual_cli(c, ROUTES, run, saveable, VERSION, "WORLD_518_ENABLED")


if __name__ == "__main__":
    c.run_public_cli(main)
