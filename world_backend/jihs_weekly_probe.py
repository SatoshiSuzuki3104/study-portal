"""Read-only JIHS weekly CSV evidence probe; never writes observation records."""

import argparse
from collections import Counter
import csv
import datetime as dt
import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request

MAX_BYTES = 16 * 1024 * 1024
ROOT = "https://id-info.jihs.go.jp/surveillance/idwr/provisional"
TERMS = "https://id-info.jihs.go.jp/usage-contract.html"
TITLE = "報告数・定点当り報告数、疾病・都道府県別"
DISEASES = {"SOC.01": "インフルエンザ", "SOC.02": "COVID-19", "SOC.03": "感染性胃腸炎"}
PREFECTURES = frozenset(
    "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 "
    "東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 "
    "滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 "
    "徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県".split()
)


def source_url(year, week):
    dt.date.fromisocalendar(year, week, 1)
    return f"{ROOT}/{year}/{week:02d}/{year}-{week:02d}-teiten.csv"


def inspect(raw, *, year=None, week=None):
    if not raw or len(raw) > MAX_BYTES:
        raise ValueError("empty or oversized response")
    if raw.lstrip().startswith(b"<"):
        raise ValueError("HTML/XML instead of CSV")
    for encoding in ("utf-8-sig", "cp932"):
        try:
            decoded = raw.decode(encoding, errors="strict")
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError("unsupported encoding")
    if "\x00" in decoded or decoded.lstrip().startswith("<"):
        raise ValueError("unexpected content")
    rows = list(csv.reader(io.StringIO(decoded, newline=""), strict=True))
    # Keep CSV record positions even when empty records are skipped for validation.
    positions = [i for i, row in enumerate(rows, 1) if any(cell.strip() for cell in row)]
    nonempty = [rows[i - 1] for i in positions]
    if len(nonempty) < 2 or max(map(len, nonempty)) < 2:
        raise ValueError("not a tabular CSV")
    evidence = {
        "sha256": hashlib.sha256(raw).hexdigest(),
        "bytes": len(raw),
        "encoding": encoding,
        "row_count": len(rows),
        "column_histogram": dict(sorted(Counter(map(len, rows)).items())),
        "first_rows": rows[:12],
        "semantic_validation": "not_performed",
    }
    if year is not None or week is not None:
        if year is None or week is None:
            raise ValueError("year and week are both required")
        evidence.update(validate_sentinels(nonempty, year, week, positions))
    return evidence


def parse_pair(count, rate):
    """Keep published zero and absent tokens distinct; never compute a missing value."""
    if count not in {"", "-"} and not re.fullmatch(r"[0-9]+", count):
        raise ValueError("invalid report count")
    if rate not in {"", "-"} and not re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", rate):
        raise ValueError("invalid reports per sentinel")
    result = {
        "report_count": None if count in {"", "-"} else int(count),
        # Keep the provider's decimal precision rather than recomputing the rate.
        "reports_per_sentinel": None if rate in {"", "-"} else rate,
        "missing_tokens": {
            key: value
            for key, value in (("report_count", count), ("reports_per_sentinel", rate))
            if value in {"", "-"}
        },
    }
    if result["report_count"] == 0 and rate not in {"", "-"} and rate.strip("0."):
        raise ValueError("nonzero rate with zero reports")
    return result


def validate_sentinels(rows, year, week, positions=None):
    """Verify source period, disease/column semantics and all 47 prefectures."""
    start = dt.date.fromisocalendar(year, week, 1)
    end = dt.date.fromisocalendar(year, week, 7)
    if len(rows) != 52 or len({len(row) for row in rows}) != 1:
        raise ValueError("unexpected sentinel table shape")
    title, dates, labels, kinds, *region_rows = rows
    width = len(title)
    if width < 7 or width % 2 != 1 or title[0] != TITLE or any(title[1:]):
        raise ValueError("not weekly sentinel report table")
    period = re.fullmatch(
        r"([0-9]{4})年([0-9]{1,2})週\(([0-9]{1,2})月([0-9]{1,2})日～([0-9]{1,2})月([0-9]{1,2})日\)",
        dates[0],
    )
    created = re.fullmatch(r"([0-9]{4})年([0-9]{1,2})月([0-9]{1,2})日作成", dates[1])
    expected_period = (year, week, start.month, start.day, end.month, end.day)
    if (
        not period
        or tuple(map(int, period.groups())) != expected_period
        or not created
        or any(dates[2:])
    ):
        raise ValueError("unexpected sentinel reporting period")
    created_date = dt.date(*map(int, created.groups()))
    if created_date < end:
        raise ValueError("document created before period ended")
    if labels[0] or kinds[0]:
        raise ValueError("unexpected region column")
    columns = {}
    for index in range(1, width, 2):
        label = labels[index]
        if (
            not label
            or label in columns
            or labels[index + 1]
            or kinds[index : index + 2] != ["報告", "定当"]
        ):
            raise ValueError("unexpected disease or report/rate column")
        columns[label] = index
    if not set(DISEASES.values()).issubset(columns):
        raise ValueError("required disease column absent")
    # Check note markers in unused columns without retaining their contents.
    flags = []
    for name, j in columns.items():
        if name in DISEASES.values():
            continue
        if re.search(r"※|[＊*†‡]|[（(]注|利用条件|転載|[\r\n]", name):
            flags.append((3, j + 1))
        for i, row in enumerate(region_rows, 5):
            for k, pattern in ((j, r"[0-9]+"), (j + 1, r"[0-9]+(?:[.][0-9]+)?")):
                if row[k] not in ("", "-") and not re.fullmatch(pattern, row[k]):
                    flags.append((i, k + 1))
    if flags:
        i, j = min(flags)
        if positions is not None:
            i = positions[i - 1]
        raise ValueError(f"注記候補{len(flags)}件・先頭R{i}C{j}・出力0")
    regions = {row[0]: row for row in region_rows}
    if len(regions) != len(region_rows) or set(regions) != PREFECTURES | {"総数"}:
        raise ValueError("missing, duplicate or unknown prefecture")

    metrics = {}
    missing = False
    for metric, disease in DISEASES.items():
        index = columns[disease]
        national = parse_pair(*regions["総数"][index : index + 2])
        pairs = {pref: parse_pair(*regions[pref][index : index + 2]) for pref in PREFECTURES}
        counts = [pair["report_count"] for pair in pairs.values()]
        complete = sum(not pair["missing_tokens"] for pair in pairs.values())
        reconciled = national["report_count"] is not None and all(n is not None for n in counts)
        if reconciled and sum(counts) != national["report_count"]:
            raise ValueError("prefecture report counts do not reconcile to national total")
        missing |= bool(national["missing_tokens"]) or complete != len(PREFECTURES)
        metrics[metric] = {
            "source_disease": disease,
            "national": national,
            "osaka": pairs["大阪府"],
            "prefecture_count": len(PREFECTURES),
            "complete_prefecture_pairs": complete,
            "national_report_count_check": "matches" if reconciled else "not_verifiable",
        }
    return {
        "semantic_validation": "validated_with_missing_values" if missing else "validated",
        "period_start": start.isoformat(),
        "period_end": end.isoformat(),
        "document_created_date": created_date.isoformat(),
        "data_status": "provisional",
        "source_page": f"{ROOT}/{year}/{week:02d}/index.html",
        "source_attribution": "国立健康危機管理研究機構 感染症情報提供サイト",
        "source_terms": TERMS,
        "processing_note": "NEXUS extracts and validates published weekly report/count pairs; no imputation",
        "report_count_unit": "件",
        "reports_per_sentinel_unit": "件/定点",
        "metrics": metrics,
    }


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS research CSV probe"})
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("unexpected response or redirect")
        return response.read(MAX_BYTES + 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--week", type=int, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    url = source_url(args.year, args.week)
    evidence = inspect(fetch(url), year=args.year, week=args.week)
    # Keep the diagnostic sample in memory only, out of shared CLI artifacts.
    del evidence["first_rows"]
    evidence.update(
        source_url=url,
        requested_year=args.year,
        requested_week=args.week,
        fetched_at=dt.datetime.now(dt.timezone.utc).isoformat(),
    )
    args.output.write_text(json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf-8")
    print("CSV structural and sentinel semantic evidence written; no database operation")


if __name__ == "__main__":
    main()
