"""Derive daily statistics from complete JMA Osaka hourly observations."""

import datetime as dt
import hashlib
import re

import collect as c
import jma_osaka_common as daily

VERSION = "jma-osaka-hourly-1"
ROOT = "https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php"
COLUMNS = {
    "pressure": (2, 800, 1150),
    "rain": (3, 0, 500),
    "temperature": (4, -90, 65),
    "dew_point": (5, -100, 65),
    "humidity": (7, 0, 100),
    "wind": (8, 0, 150),
}
ROUTES = {
    "WX.40": ("rain", "h", "reported hourly precipitation >= 0.1 mm"),
    "WX.43": ("temperature", "h", "hourly samples below 0 C"),
    "WX.47": ("humidity", "h", "hourly samples >= 90%"),
    "WX.48": ("dew_point", "℃", "maximum of 24 hourly samples"),
    "WX.51": ("rain", "mm", "maximum within-day 3-hour sum"),
    "WX.52": ("rain", "mm", "maximum within-day 6-hour sum"),
    "WX.56": ("humidity", "%", "maximum of 24 hourly samples"),
    "WX.59": ("pressure", "hPa", "maximum of 24 hourly samples"),
    "WX.61": ("wind", "h", "hourly samples below 0.5 m/s"),
}


def source_url(day):
    query = f"prec_no=62&block_no=47772&year={day.year}&month={day.month}&day={day.day}&view="
    return f"{ROOT}?{query}"


def parse_samples(raw, day):
    table = daily.DailyTable()
    table.feed(raw.decode("utf-8-sig"))
    title = daily.norm("".join(table.text))
    if not re.search(
        rf"大阪\s*\(大阪府\)\s*{day.year}年\s*0?{day.month}月\s*0?{day.day}日\s*\(1時間ごとの値\)",
        title,
    ):
        raise ValueError("hourly station/date mismatch")
    required = ("気圧", "降水量", "気温", "露点", "蒸気圧", "湿度", "風向", "風速", "視程")
    if not any(all(key in "".join(row) for key in required) for row in table.rows):
        raise ValueError("hourly main header mismatch")
    sub = ("現地", "海面", "風速", "風向", "降雪", "積雪")
    if not any(all(key in row for key in sub) for row in table.rows):
        raise ValueError("hourly subheader mismatch")
    by_hour = {}
    for row in table.rows:
        if not row or not re.fullmatch(r"\d{1,2}", row[0]):
            continue
        hour = int(row[0])
        if len(row) != 17 or not 1 <= hour <= 24 or hour in by_hour:
            raise ValueError("hourly row length, hour or duplicate mismatch")
        by_hour[hour] = row
    if set(by_hour) != set(range(1, 25)):
        raise ValueError("incomplete 1–24 JST observation hours")
    samples = {}
    for field, (index, lower, upper) in COLUMNS.items():
        original = [by_hour[hour][index] for hour in range(1, 25)]
        values = []
        for value in original:
            if field == "rain" and value == "--":
                values.append(0.0)
                continue
            if not re.fullmatch(r"-?\d+(?:\.\d+)?", value):
                break
            numeric = float(value)
            if not c.number(numeric, lower, upper):
                break
            values.append(numeric)
        if len(values) == 24:
            samples[field] = (values, original)
    return samples


def aggregate(metric, values):
    if metric == "WX.40":
        return sum(value >= 0.1 for value in values)
    if metric == "WX.43":
        return sum(value < 0 for value in values)
    if metric == "WX.47":
        return sum(value >= 90 for value in values)
    if metric == "WX.61":
        return sum(value < 0.5 for value in values)
    if metric in ("WX.51", "WX.52"):
        window = 3 if metric == "WX.51" else 6
        return max(sum(values[i : i + window]) for i in range(25 - window))
    return max(values)


def parse(raw, day, now):
    if day >= now.astimezone(c.JST).date():
        raise ValueError("only completed past days")
    samples = parse_samples(raw, day)
    digest = hashlib.sha256(raw).hexdigest()
    records = []
    for metric, (field, unit, definition) in ROUTES.items():
        if field not in samples:
            continue
        values, original = samples[field]
        extra = {
            "station_number": "47772",
            "day_complete": True,
            "jma_quality": 8,
            "aggregation": definition,
            "sample_hours_jst": list(range(1, 25)),
            "source_column": COLUMNS[field][0],
            "source_values": original,
            "time_basis": "JST 01:00–24:00; rain is preceding one hour",
            "not_continuous_extreme_or_duration": True,
        }
        if field == "rain":
            extra["rain_resolution_mm"] = 0.5
            extra["rain_note"] = "公表値を使用。0.0は0.5mm未満、--は現象なし。"
        row = c.record(
            daily.SOURCE,
            metric,
            day,
            "DERIVED",
            round(aggregate(metric, values), 4),
            unit,
            now,
            digest,
            source_url(day),
            daily.LOC,
            "気象庁1時間ごとの正常値24個から算出・正時サンプル統計",
            coverage={"expected_samples": 24, "valid_samples": 24},
            extra=extra,
            raw=original,
        )
        row["adapter_version"] = VERSION
        records.append(row)
    if not records:
        raise ValueError("no complete hourly observation series")
    return records
