"""Read-only comparison of Osaka 10-minute rainfall and hourly/daily totals."""

import argparse
import datetime as dt
import hashlib
import json
import re

import collect as c
import jma_osaka_common as common
import jma_osaka_daily as daily
import jma_osaka_hourly as hourly

ROOT = "https://www.data.jma.go.jp/stats/etrn/view/10min_s1.php"
SLOTS = tuple(range(10, 1441, 10))


def source_url(day):
    query = f"prec_no=62&block_no=47772&year={day.year}&month={day.month}&day={day.day}"
    return f"{ROOT}?{query}&view=a1"


def half_mm(value):
    """Integer half-millimetre ticks; reject quality flags, not zero-fill."""
    if value == "--":
        return 0
    if not re.fullmatch(r"\d+(?:\.[05])?", value):
        raise ValueError("missing, qualified or invalid rainfall")
    numeric = float(value)
    if not 0 <= numeric <= 500:
        raise ValueError("rainfall outside accepted range")
    return int(numeric * 2)


def parse(raw, day):
    table = common.DailyTable()
    table.feed(raw.decode("utf-8-sig"))
    title = daily.norm("".join(table.text))
    pattern = (
        rf"大阪\s*\(大阪府\)\s*{day.year}年\s*0?{day.month}月\s*0?{day.day}日"
        r"\s*\(10分ごとの値\)"
    )
    if not re.search(pattern, title):
        raise ValueError("10-minute station/date mismatch")
    required = ("時分", "気圧", "降水量", "気温", "相対湿度", "風向", "日照")
    if not any(all(k in "".join(row) for k in required) for row in table.rows):
        raise ValueError("10-minute header mismatch")
    sub = ("現地", "海面", "平均", "最大瞬間")
    if not any(all(k in row for k in sub) for row in table.rows):
        raise ValueError("10-minute subheader mismatch")
    found = {}
    for row in table.rows:
        if not row or not re.fullmatch(r"\d{1,2}:\d{2}", row[0]):
            continue
        hour, minute = map(int, row[0].split(":"))
        slot = hour * 60 + minute
        if len(row) != 11 or minute >= 60 or slot not in SLOTS or slot in found:
            raise ValueError("invalid or duplicate 10-minute row")
        found[slot] = row[3]
    if set(found) != set(SLOTS):
        raise ValueError("incomplete 144-slot JST day")
    return [found[slot] for slot in SLOTS]


def clock(slot):
    return f"{slot // 60:02}:{slot % 60:02}"


def max_window(ticks, width):
    sums = [sum(ticks[i : i + width]) for i in range(len(ticks) - width + 1)]
    peak = max(sums)
    return {
        "value_mm": peak / 2,
        "window_count": len(sums),
        "end_times_jst": [
            clock((i + width) * 10) for i, value in enumerate(sums) if value == peak
        ],
    }


def compare(ten_raw, hour_raw, day_raw, day, now):
    if day >= now.astimezone(c.JST).date():
        raise ValueError("only completed past JST days")
    original = parse(ten_raw, day)
    ticks = [half_mm(value) for value in original]
    samples = hourly.parse_samples(hour_raw, day)
    if "rain" not in samples:
        raise ValueError("missing hourly rainfall")
    hour_ticks = [half_mm(value) for value in samples["rain"][1]]
    reconstructed = [sum(ticks[i : i + 6]) for i in range(0, 144, 6)]
    if reconstructed != hour_ticks:
        raise ValueError("10-minute sums disagree with hourly rainfall")
    rows = daily.parse(day_raw, day, now, "main")
    totals = [row["value_numeric"] for row in rows if row["metric_id"] == "WX.19"]
    if totals != [sum(ticks) / 2]:
        raise ValueError("10-minute sum disagrees with published daily rainfall")
    result = {}
    for metric, width in (("WX.51", 18), ("WX.52", 36)):
        stat = max_window(ticks, width)
        stat["hourly_grid_mm"] = hourly.aggregate(metric, samples["rain"][0])
        stat["increase_mm"] = round(stat["value_mm"] - stat["hourly_grid_mm"], 4)
        result[metric] = stat
    result["WX.40"] = {
        "positive_10min_bins": sum(value > 0 for value in ticks),
        "trace_bins": original.count("0.0"),
        "no_phenomenon_bins": original.count("--"),
        "not_continuous_rain_duration": True,
    }
    return {
        "date": str(day),
        "write": False,
        "valid_samples": 144,
        "matching_hourly_totals": 24,
        "daily_total_mm": totals[0],
        "within_day_only": True,
        "source_urls": [source_url(day), hourly.source_url(day), daily.source_url(day, "main")],
        "raw_hashes": [hashlib.sha256(raw).hexdigest() for raw in (ten_raw, hour_raw, day_raw)],
        "metrics": result,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    day = args.date or today - dt.timedelta(days=1)
    if day >= today:
        parser.error("only completed past JST days")
    raw = daily.download(source_url(day))
    hourly_raw = daily.download(hourly.source_url(day))
    daily_raw = daily.download(daily.source_url(day, "main"))
    result = compare(raw, hourly_raw, daily_raw, day, now)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
