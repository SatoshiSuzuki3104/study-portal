"""Read-only audit of published 10-minute Osaka station extrema."""

import argparse
import datetime as dt
import json
import re

import collect as c
import jma_osaka_daily as daily
import jma_osaka_hourly as hourly

ROOT = "https://www.data.jma.go.jp/stats/etrn/view/10min_s1.php"
FIELDS = {"WX.56": (5, "humidity", 0, 100), "WX.59": (2, "pressure", 800, 1150)}


def source_url(day):
    query = f"prec_no=62&block_no=47772&year={day.year}&month={day.month}&day={day.day}"
    return f"{ROOT}?{query}&view=a1"


def parse(raw, day):
    table = daily.DailyTable()
    table.feed(raw.decode("utf-8-sig"))
    title = daily.norm("".join(table.text))
    if not re.search(
        rf"大阪\s*\(大阪府\)\s*{day.year}年\s*0?{day.month}月\s*0?{day.day}日\s*\(10分ごとの値\)",
        title,
    ):
        raise ValueError("10-minute station/date mismatch")
    required = ("時分", "気圧", "降水量", "気温", "相対湿度", "風向", "日照")
    if not any(all(k in "".join(row) for k in required) for row in table.rows):
        raise ValueError("10-minute main header mismatch")
    sub = ("現地", "海面", "平均", "最大瞬間")
    if not any(all(k in row for k in sub) for row in table.rows):
        raise ValueError("10-minute subheader mismatch")
    by_minute = {}
    for row in table.rows:
        if not row or not re.fullmatch(r"\d{1,2}:\d{2}", row[0]):
            continue
        hour, minute = map(int, row[0].split(":"))
        slot = hour * 60 + minute
        if (
            len(row) != 11
            or not 0 <= minute < 60
            or not 10 <= slot <= 1440
            or slot % 10
            or slot in by_minute
        ):
            raise ValueError("10-minute row shape, clock or duplicate mismatch")
        by_minute[slot] = row
    if set(by_minute) != set(range(10, 1441, 10)):
        raise ValueError("incomplete 144-slot JST day")
    result = {}
    for metric, (index, _, lower, upper) in FIELDS.items():
        values = []
        for slot in range(10, 1441, 10):
            raw_value = by_minute[slot][index]
            if not re.fullmatch(r"-?\d+(?:\.\d+)?", raw_value):
                raise ValueError(f"{metric}: qualified or missing 10-minute observation")
            value = float(raw_value)
            if not c.number(value, lower, upper):
                raise ValueError(f"{metric}: observation outside valid range")
            values.append(value)
        result[metric] = values
    return result


def compare(ten_minute_raw, hourly_raw, day):
    finer = parse(ten_minute_raw, day)
    coarse = hourly.parse_samples(hourly_raw, day)
    result = {}
    for metric, (_, field, _, _) in FIELDS.items():
        if field not in coarse:
            raise ValueError(f"{metric}: incomplete hourly reference")
        ten = finer[metric]
        hour = coarse[field][0]
        if ten[5::6] != hour:
            raise ValueError(f"{metric}: overlapping hourly/10-minute samples disagree")
        maximum = max(ten)
        result[metric] = {
            "hourly_max": max(hour),
            "ten_minute_max": maximum,
            "increase": round(maximum - max(hour), 4),
            "peak_times_jst": [
                f"{slot // 60:02}:{slot % 60:02}"
                for slot, value in zip(range(10, 1441, 10), ten)
                if value == maximum
            ],
            "valid_samples": 144,
            "matching_hourly_samples": 24,
            "source_url": source_url(day),
            "not_continuous_extreme": True,
        }
    result["WX.48"] = {
        "status": "hourly_only",
        "reason": "10-minute public table does not publish dew point",
    }
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    today = dt.datetime.now(c.UTC).astimezone(c.JST).date()
    day = args.date or today - dt.timedelta(days=1)
    if day >= today:
        parser.error("only completed past JST days")
    ten_minute_raw = daily.download(source_url(day))
    hourly_raw = daily.download(hourly.source_url(day))
    result = compare(ten_minute_raw, hourly_raw, day)
    print(json.dumps({"date": str(day), "write": False, "metrics": result}, ensure_ascii=False))


if __name__ == "__main__":
    main()
