"""Apply conservative text edits to a local checkout; fail before writing on mismatch."""

from pathlib import Path
import argparse, re, shutil

p = argparse.ArgumentParser()
p.add_argument("repo", type=Path)
a = p.parse_args()
root = a.repo.resolve()
here = Path(__file__).resolve().parent
changes = {}


def load(name):
    return (root / name).read_text(encoding="utf-8")


def replace(s, old, new):
    if s.count(old) != 1:
        raise SystemExit("Anchor mismatch: " + old[:120] + " — no changes written")
    return s.replace(old, new, 1)


# All-series selector installed dynamically to avoid overwriting the main HTML or concurrent encyclopedia work.
s = load("world500.js")
s = replace(
    s,
    "const periodicIds=new Set(",
    "sources.jma_osaka_temp_live=['気象庁 大阪観測所・最高最低気温速報','https://www.data.jma.go.jp/stats/data/mdrr/docs/csv_dl_readme_new.html'];\nconst periodicIds=new Set(",
)
s = replace(
    s,
    "data_type:'eq.'+kind,local_date:'gte.'+start",
    "...(kind==='ALL'?{}:{data_type:'eq.'+kind}),local_date:'gte.'+start",
)
s = replace(
    s,
    "let k=[r.source_id,r.location_id,r.payload.canonical_unit].join('|');",
    "let k=[r.data_type,r.source_id,r.location_id,r.payload.canonical_unit].join('|');",
)
s = replace(
    s,
    "let values=new Map(rows.sort((a,b)=>a.payload.fetched_at.localeCompare(b.payload.fetched_at)).map(r=>[r.local_date,r.payload.value_numeric])),a=[...values.values()]",
    "if(rows[0].data_type==='FCST'){let latest=rows.reduce((a,b)=>a.payload.fetched_at>=b.payload.fetched_at?a:b), snap=latest.payload.snapshot_id;rows=rows.filter(r=>snap?r.payload.snapshot_id===snap:r.payload.fetched_at===latest.payload.fetched_at)}let byDate=new Map(rows.sort((a,b)=>a.payload.fetched_at.localeCompare(b.payload.fetched_at)).map(r=>[r.local_date,r])),values=new Map([...byDate].map(([d,r])=>[d,r.payload.value_numeric])),a=[...values.values()]",
)
s = replace(
    s,
    "box.append(el('strong',k),el('p',",
    "let last=[...byDate.keys()].sort().at(-1),first=[...byDate.keys()].sort()[0],lastRow=byDate.get(last);box.append(el('strong',types[lastRow.data_type]+' ｜ '+sources[lastRow.source_id][0]+' ｜ '+(lastRow.payload.location?.name||lastRow.location_id)+' ｜ '+lastRow.payload.canonical_unit),el('p',`保存対象日 ${first} ～ ${last} ｜ 最終取得 ${fmt(lastRow.payload.fetched_at)} ｜ ${lastRow.payload.quality_flag||''}`),el('p',`選択日 ${end}：${byDate.has(end)?'値あり（品質欄参照）':lastRow.source_id==='om_archive'&&end>shift(today(),-5)?'再解析の通常公開待ち（約5日以上）':'この系列の保存値なし（取得ログ・公開時期を確認）'}`),el('p',",
)
s = replace(
    s,
    "$('world500ChartGo').onclick=chart;",
    "let series=$('world500Series');series.replaceChildren(new Option('全系列（別グラフ）','ALL'),new Option('実測・観測速報','OBS'),new Option('予報','FCST'),new Option('再解析（実測ではない）','ANALYSIS'),new Option('集計・派生値','DERIVED'),new Option('計算','CALC'));series.value='ALL';series.onchange=chart;$('world500Metric').onchange=chart;$('world500Period').onchange=chart;$('world500ChartGo').onclick=chart;",
)
changes["world500.js"] = s
s = load("world_backend/collect.py")
# Separate the daily forecast from other potentially expensive hourly snapshot sources.
s = replace(
    s,
    "('om_forecast','om_hourly','om_air','om_marine','om_cities')",
    "('om_hourly','om_air','om_marine','om_cities')",
)
# 30-day daily archive each run; keep expensive expanded historical sources unchanged.
s = replace(
    s,
    "else weather(s,now,args.days if args.mode in ('probe','backfill') else 7)",
    "else weather(s,now,args.days if args.mode in ('probe','backfill') else 30 if s=='om_archive' else 7)",
)
changes["world_backend/collect.py"] = s
s = load("sw.js")
s2, n = re.subn(r"const CACHE='([^']+)';", r"const CACHE='\1-live529';", s, count=1)
if n != 1 or "-live529" in s:
    raise SystemExit("Cache anchor mismatch or already applied")
changes["sw.js"] = s2
log = load("CHANGELOG.md")
changes["CHANGELOG.md"] = (
    log
    + "\n\n## NEXUS live529（修正候補）\n- 観測統計を全系列初期表示、予報選択、保存範囲と取得時刻表示へ変更。予報は同一スナップショットのみ。\n- om_archive の通常取得を30日に拡張、om_forecast は毎時試行。気象庁大阪の最高・最低気温速報用の独立収集を追加（要probe、有効化）。\n- DB変更なし。実通信・本番保存は未検証。\n"
)
for rel in ("world_backend/jma_temperature_live.py", ".github/workflows/world529-live.yml"):
    if (root / rel).exists():
        raise SystemExit("New file already exists: " + rel)
for rel, content in changes.items():
    (root / rel).write_text(content, encoding="utf-8")
for rel in ("world_backend/jma_temperature_live.py", ".github/workflows/world529-live.yml"):
    shutil.copy2(here / rel, root / rel)
print("Applied:", ", ".join(changes), "and 2 new files")
