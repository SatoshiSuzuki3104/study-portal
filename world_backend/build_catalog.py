"""Build per-ID implementation ledger; preserve original ID/name pairs."""

import csv, json, pathlib, sys
import collect as c, expanded as x

ROOT = pathlib.Path(__file__).resolve().parents[1]
p = ROOT / "world500_catalog.json"
old = json.loads(p.read_text())
metrics = [m for m in old["metrics"] if m["category"] != "GLB"]
assert len(metrics) == 255 and len({m["id"] for m in metrics}) == 255
names = [
    "全球日最高気温（観測網）",
    "全球日最低気温（観測網）",
    "全球日最高気温（モデル/解析）",
    "全球日最低気温（モデル/解析）",
    "全球平均気温（モデル/解析）",
    "世界主要地点の日最高気温",
    "世界主要地点の日最低気温",
    "世界主要地点の日平均気温",
]
metrics += [
    {"id": f"GLB.{i:02}", "name": n, "category": "GLB", "supported": False, "unit": "℃"}
    for i, n in enumerate(names, 1)
]
old["groups"]["GLB"] = "全球・世界主要地点"
maps = {}


def add(mid, source, variable, unit, kind, agg):
    maps.setdefault(mid, []).append(
        dict(source_id=source, variable=variable, unit=unit, data_kind=kind, aggregation=agg)
    )


for k, (mid, unit, *_) in c.FIELDS.items():
    for source, fields in [("om_forecast", c.FORECAST_FIELDS), ("om_archive", c.ARCHIVE_FIELDS)]:
        if k in fields:
            add(
                mid,
                source,
                k,
                unit,
                "CALC" if mid == "AST.07" else "FCST" if source == "om_forecast" else "ANALYSIS",
                "provider daily",
            )
for source in ["om_forecast", "om_archive"]:
    add(
        "WX.07",
        source,
        "temperature_2m_max-temperature_2m_min",
        "℃",
        "FCST" if source == "om_forecast" else "ANALYSIS",
        "difference",
    )
for mid, var in [("AST.01", "sunrise"), ("AST.02", "sunset")]:
    add(mid, "om_forecast", var, "JST", "CALC", "provider calculation")
add("SW.13", "noaa_swpc", "Kp", "Kp", "OBS", "max complete 3h intervals")
for mid, var, unit in [
    ("EQ.01", "count", "件"),
    ("EQ.05", "mag", "M"),
    ("EQ.08", "depth", "km"),
    ("EQ.09", "place", "地名"),
]:
    add(mid, "usgs", var, unit, "OBS", "JST catalog M>=4.5")
for source, (_, doc, fields, kind, *_) in x.DEFS.items():
    for k, v in fields.items():
        add(v[0], source, k, v[2], kind, v[-1] if len(v) == 6 else "provider daily")
refs = {
    "WX": (
        "jma_obs",
        "https://www.data.jma.go.jp/developer/index.html",
        "気象庁の局・列・品質・利用条件を確認。モデルと実測を分離",
    ),
    "UP": (
        "jma_products",
        "https://www.jma.go.jp/jma/menu/arcdata.html",
        "鉛直モデル・格子・気圧面・必要入力の確認",
    ),
    "AST": ("nao", "https://eco.mtk.nao.ac.jp/koyomi/", "暦表または計算ライブラリと精度照合"),
    "SW": (
        "noaa_json",
        "https://services.swpc.noaa.gov/json/",
        "指数別正式製品・UTC区間・品質を確認",
    ),
    "AIR": (
        "osaka_air",
        "https://www.city.osaka.lg.jp/kankyo/page/0000600433.html",
        "代表局ID・公開機械取得経路・品質・利用許諾の確認",
    ),
    "SEA": (
        "jma_tide",
        "https://www.data.jma.go.jp/kaiyou/db/tide/sea_lev_var/format_download.html",
        "潮位局/海上点・基準面・観測/推算・公表周期を確認",
    ),
    "RIV": (
        "mlit_river",
        "https://www1.river.go.jp/",
        "局ID・基準面・許可された機械取得・水質公表周期を確認",
    ),
    "EQ": (
        "jma_quake",
        "https://www.jma.go.jp/jma/menu/arcdata.html",
        "国内カタログ・震度・火山・地球自転の正式提供元を項目別に確認",
    ),
    "PWR": (
        "kansai_grid",
        "https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html",
        "CSV列・30分区間・電力量算出・利用条件を確認",
    ),
    "FIN": ("finance", None, "ライセンスを満たす正式市場API・休場・市場日を選定"),
    "BIO": ("biology", "https://www.jma.go.jp/", "公式観測・季節性・本人観察の区別"),
    "SOC": (
        "social",
        "https://www.mhlw.go.jp/",
        "各公表機関の機械可読資料、対象期間、公表日を確認",
    ),
    "GLB": (
        "global_hourly",
        "https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/",
        "全球観測網または全球解析の取得・日界・欠測・面積重みを確認",
    ),
}
x.install()
ledger = []
for m in metrics:
    mid = m["id"]
    source, url, block = refs[m["category"]]
    routes = maps.get(mid, [])
    m["supported"] = bool(routes)
    m["unit"] = routes[0]["unit"] if routes else m.get("unit", "未設定")
    m["stage"] = "adapter_unverified" if routes else "not_implemented"
    m["blocker"] = "実通信・利用条件・保存・端末・継続試験未完了。" + block if routes else block
    m["candidate_source"] = source
    m["candidate_url"] = url
    if mid == "RIV.01":
        m["candidate_url"] = "https://www1.river.go.jp/cgi-bin/SiteInfo.exe?ID=306041286606130"
        m["blocker"] = (
            "本川毛馬（候補局、ID 306041286606130）確認。基準面・機械取得許諾・実値未検証。塚本の代表局として未確定。"
        )
    if mid == "AIR.01":
        m["blocker"] = (
            "モデル濃度取得コードのみ。野中小学校等の実測局候補の局ID・データ取得条件・日平均品質確認が必要。"
        )
    if mid.startswith("GLB.0") and mid[-1] in "678":
        m["blocker"] = (
            "13都市モデル格子のJST日集計コードのみ。南極代表局、実測、現地日付、地点編集は未完了。"
        )
    if mid in ("GLB.03", "GLB.04", "GLB.05"):
        m["blocker"] = (
            "全球格子製品・陸海範囲・時間解像度・面積加重・実データを未確定。主要都市の極値を代用しない。"
        )
    ledger.append(
        dict(
            metric_id=mid,
            name=m["name"],
            category=m["category"],
            implementation_state=m["stage"],
            source_id=source,
            source_url=m["candidate_url"],
            license="要確認（運用有効化前）",
            routes=[
                {**r, "source_url": c.DOC[r["source_id"]], "parser_version": c.VERSION}
                for r in routes
            ],
            adapter="collect.py / expanded.py" if routes else None,
            variable=[r["variable"] for r in routes],
            parser_version=c.VERSION if routes else None,
            location_id=None,
            geometry="モデル格子/全球は系列メタデータ" if routes else "未確定",
            datum=None,
            data_kind=[r["data_kind"] for r in routes],
            unit=m["unit"],
            resolution="日次・一部時別サンプル" if routes else "未確定",
            publication_rule="提供元別・未実証",
            schedule="GitHub Actions候補、明示許可後" if routes else "未設定",
            aggregation=[r["aggregation"] for r in routes],
            formula=None,
            inputs=None,
            history_range="提供元による・未検証",
            backfill_policy="再解析/USGSのみ期間指定・他は未実装",
            required_fields="日時・座標・単位・列・数値範囲" if routes else None,
            validation="合成試験のみ、一部未試験",
            blocker=m["blocker"],
            evidence="公式文書候補とソースコード。実通信なし",
            last_success=None,
            next_retry=None,
            connected=False,
            saved=False,
            display_verified=False,
            operational=False,
        )
    )
old["metrics"] = metrics
p.write_text(json.dumps(old, ensure_ascii=False, indent=2) + "\n")
(ROOT / "world500-catalog.js").write_text(
    "const WORLD500_GROUPS="
    + json.dumps(old["groups"], ensure_ascii=False)
    + ";\nconst WORLD500_CATALOG="
    + json.dumps(metrics, ensure_ascii=False)
    + ";\n"
)
(ROOT / "world502_ledger.json").write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + "\n")
with (ROOT / "world502_ledger.csv").open("w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(ledger[0]))
    w.writeheader()
    w.writerows(
        {
            k: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v
            for k, v in r.items()
        }
        for r in ledger
    )
print("IDs", len(metrics), "adapter IDs", sum(bool(m["supported"]) for m in metrics))
