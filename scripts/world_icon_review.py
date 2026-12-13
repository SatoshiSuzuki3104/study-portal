"""Build an offline visual review sheet and editable, revision-bound CSV ledger."""

import argparse
import base64
import csv
import hashlib
from html import escape
import json
from pathlib import Path

from check_world_icons import ROOT, audit

FIELDS = (
    "id",
    "category",
    "name",
    "unit",
    "sha256",
    "bytes",
    "semantic",
    "design",
    "notes",
)
STATES = {"pending", "pass", "revise"}
IDENTITY = ("id", "category", "name", "unit", "sha256")
LABELS = {"pending": "未確認", "pass": "確認済み", "revise": "要修正"}

STYLE = """
:root { color-scheme: light; --bg:#fff; --ink:#182b3c; --line:#b8c8d3; }
body { margin:0; font:15px system-ui,sans-serif; background:var(--bg); color:var(--ink); }
body[data-theme=dark] { color-scheme:dark; --bg:#17202b; --ink:#e7eef6; --line:#536477; }
body[data-theme=green] { --bg:#edf6e9; --ink:#263f31; --line:#b3cbb5; }
body[data-theme=sepia] { --bg:#f5ecd8; --ink:#4a3825; --line:#cbb898; }
header { padding:1rem; border-bottom:1px solid var(--line); }
.controls { display:flex; flex-wrap:wrap; gap:.8rem; align-items:center; }
input,select { font:inherit; padding:.4rem; max-width:100%; }
main { padding:1rem; }
.grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:12px; }
article { border:1px solid var(--line); border-radius:10px; padding:10px; min-width:0; }
article img { display:block; margin:auto; width:80px; height:80px; object-fit:contain; }
article p { margin:.4rem 0; overflow-wrap:anywhere; }
small { display:block; opacity:.85; }
[hidden] { display:none !important; }
"""

FILTER = """
const cards = [...document.querySelectorAll('article')];
const query = document.getElementById('query');
const category = document.getElementById('category');
const status = document.getElementById('status');
function filterCards() {
  const needle = query.value.trim().toLowerCase();
  let visible = 0;
  for (const card of cards) {
    const matches = card.textContent.toLowerCase().includes(needle)
      && (!category.value || card.dataset.category === category.value)
      && (!status.value || card.dataset.semantic === status.value
          || card.dataset.design === status.value);
    card.hidden = !matches;
    if (matches) visible++;
  }
  document.getElementById('visible').textContent = String(visible);
}
for (const control of [query, category, status]) {
  control.addEventListener('input', filterCards);
  control.addEventListener('change', filterCards);
}
document.getElementById('theme').addEventListener('change', event => {
  document.body.dataset.theme = event.target.value;
});
filterCards();
"""


def read_prior(path):
    if path is None:
        return {}
    result = {}
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames is None or not set(FIELDS).issubset(reader.fieldnames):
            raise ValueError("Invalid review CSV columns")
        for row in reader:
            metric_id = row["id"]
            if metric_id in result:
                raise ValueError(f"Duplicate review ID: {metric_id}")
            if any(row[key] not in STATES for key in ("semantic", "design")):
                raise ValueError(f"Invalid review state: {metric_id}")
            result[metric_id] = row
    return result


def build_rows(catalog, icon_dir, prior):
    rows = []
    for metric in catalog["metrics"]:
        metric_id = metric["id"]
        data = (icon_dir / f"{metric_id}.png").read_bytes()
        row = {
            "id": metric_id,
            "category": metric["category"],
            "name": metric["name"],
            "unit": metric["unit"],
            "sha256": hashlib.sha256(data).hexdigest(),
            "bytes": len(data),
            "semantic": "pending",
            "design": "pending",
            "notes": "",
        }
        old = prior.get(metric_id, {})
        if all(str(row[key]) == old.get(key) for key in IDENTITY):
            for key in ("semantic", "design", "notes"):
                row[key] = old[key]
        rows.append(row)
    return rows


def render_html(rows, groups, icon_dir):
    options = ['<option value="">全分野</option>']
    for code, name in groups.items():
        options.append(f'<option value="{escape(code)}">{escape(name)}</option>')
    cards = []
    for row in rows:
        metric_id = row["id"]
        data = (icon_dir / f"{metric_id}.png").read_bytes()
        encoded = base64.b64encode(data).decode("ascii")
        semantic = row["semantic"]
        design = row["design"]
        cards.append(
            f'<article data-category="{escape(row["category"])}" '
            f'data-semantic="{semantic}" data-design="{design}">'
            f'<img loading="lazy" width="80" height="80" alt="" '
            f'src="data:image/png;base64,{encoded}">'
            f"<p><strong>{escape(metric_id)}</strong> {escape(row['name'])}</p>"
            f"<small>単位：{escape(row['unit']) or 'なし'}</small>"
            f"<small>内容：{LABELS[semantic]} / デザイン：{LABELS[design]}</small>"
            f"<small>{escape(row['notes'])}</small>"
            "</article>"
        )
    count = len(rows)
    semantic_count = sum(row["semantic"] == "pass" for row in rows)
    design_count = sum(row["design"] == "pass" for row in rows)
    return (
        '<!doctype html><html lang="ja"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        "<title>NEXUS アイコン品質管理台帳</title>"
        f"<style>{STYLE}</style><body><header>"
        "<h1>NEXUS アイコン品質管理台帳</h1>"
        f"<p>全 {count} 枚 ｜ 内容確認 {semantic_count}/{count} ｜ "
        f"デザイン確認 {design_count}/{count}</p>"
        "<p>構造検査済み。内容・デザインは別途目視確認が必要です。"
        "判定の更新はCSVで行います。</p>"
        '<div class="controls"><label>検索 <input id="query" type="search"></label>'
        f'<label>分野 <select id="category">{"".join(options)}</select></label>'
        '<label>判定 <select id="status"><option value="">すべて</option>'
        '<option value="pending">未確認あり</option><option value="revise">要修正あり</option>'
        '<option value="pass">確認済みあり</option></select></label>'
        '<label>背景 <select id="theme"><option value="light">ホワイト</option>'
        '<option value="dark">ダーク</option><option value="green">薄緑</option>'
        '<option value="sepia">セピア</option></select></label>'
        f'<span><span id="visible">{count}</span> 枚表示</span></div></header>'
        f'<main><div class="grid">{"".join(cards)}</div></main>'
        f"<script>{FILTER}</script></body></html>"
    )


def write_report(catalog, icon_dir, output_dir, prior=None):
    report = audit(catalog, icon_dir)
    if report["errors"]:
        raise ValueError("Icon integrity failed: " + "; ".join(report["errors"]))
    rows = build_rows(catalog, icon_dir, read_prior(prior))
    output_dir.mkdir(parents=True, exist_ok=True)
    csv_path = output_dir / "world-icon-review.csv"
    with csv_path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    (output_dir / "world-icon-review.html").write_text(
        render_html(rows, catalog["groups"], icon_dir), encoding="utf-8"
    )
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--prior-csv", type=Path)
    args = parser.parse_args()
    catalog = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))
    rows = write_report(catalog, ROOT / "assets" / "world-icons", args.output_dir, args.prior_csv)
    print(f"World icon review ledger: {len(rows)} rows in {args.output_dir}")


if __name__ == "__main__":
    main()
