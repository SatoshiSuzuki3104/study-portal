"""Read-only verification of Osaka station daily temperature departures from JMA normals."""

import argparse
import datetime as dt
import hashlib
import re

import collect as c
import jma_osaka_common as daily
import jma_temperature_live as extrema

VERSION = "jma-osaka-normal-departure-1"
ROOT = "https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_d.php"
BASELINE = "1991–2020"


def normals_url(day):
    return f"{ROOT}?prec_no=62&block_no=47772&year=&month={day.month}&day=&view="


def parse_normals(raw, day):
    table = daily.DailyTable()
    table.feed(raw.decode("utf-8-sig"))
    title = extrema.norm("".join(table.text))
    pattern = rf"大阪\s*\(大阪府\)\s*0?{day.month}月\s*平年値\s*\(日ごとの値\)"
    if not re.search(pattern, title):
        raise ValueError("normal station/month mismatch")
    headers = []
    for row in table.rows:
        if len(row) != 10:
            continue
        if "平均気温" in row[2] and "最高気温" in row[3] and "最低気温" in row[4]:
            headers.append(row)
    if len(headers) != 1 or not all("°C" in headers[0][i] for i in (2, 3, 4)):
        raise ValueError("normal temperature header mismatch")
    periods = [row for row in table.rows if len(row) == 10 and row[0] == "統計期間"]
    if len(periods) != 1:
        raise ValueError("normal baseline mismatch")
    period_values = [re.sub(r"\s+", "", periods[0][i]) for i in (3, 4)]
    if period_values != ["1991~2020", "1991~2020"]:
        raise ValueError("normal baseline mismatch")
    years = [row for row in table.rows if len(row) == 10 and row[0] == "資料年数"]
    if len(years) != 1 or any(years[0][i] != "30" for i in (3, 4)):
        raise ValueError("normal sample years mismatch")
    matches = [row for row in table.rows if len(row) == 10 and row[0] == f"{day.day}日"]
    if len(matches) != 1:
        raise ValueError("normal day missing or ambiguous")
    values = []
    for index in (3, 4):
        spec = daily.FIELDS["main"]["WX.03"]
        value = daily.normal_value(matches[0][index], "WX.03", spec)
        if value is None:
            raise ValueError("normal missing or qualified")
        values.append(value)
    if values[0] < values[1]:
        raise ValueError("normal extrema reversed")
    return values


def departures(observation_raw, normal_raw, day, now):
    normal = parse_normals(normal_raw, day)
    url = daily.source_url(day, "main")
    observations = [
        extrema.parse_history(observation_raw, "WX.01", day, now, url),
        extrema.parse_history(observation_raw, "WX.02", day, now, url),
    ]
    valid_quality = all(row["extra"]["jma_quality"] == 8 for row in observations)
    complete_days = all(row["extra"]["day_complete"] for row in observations)
    if not valid_quality or not complete_days:
        raise ValueError("observed extrema not complete and normal quality")
    if observations[0]["value_numeric"] < observations[1]["value_numeric"]:
        raise ValueError("observed extrema reversed")
    rows = []
    for metric, observed, baseline in zip(("WX.05", "WX.06"), observations, normal):
        value = round(observed["value_numeric"] - baseline, 1)
        row = c.record(
            daily.SOURCE,
            metric,
            day,
            "DERIVED",
            value,
            "℃",
            now,
            observed["raw_hash"],
            url,
            daily.LOC,
            "同一気象庁観測所の実測値と日別平年値から算出",
            extra={
                "station_number": "47772",
                "day_complete": True,
                "jma_quality": 8,
                "baseline": BASELINE,
                "normal_value": baseline,
                "observed_value": observed["value_numeric"],
                "observed_metric_id": observed["metric_id"],
                "normal_source_url": normals_url(day),
                "normal_raw_hash": hashlib.sha256(normal_raw).hexdigest(),
                "formula": "observed - normal",
                "not_era5_grid_normal": True,
            },
        )
        row["adapter_version"] = VERSION
        rows.append(row)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    day = args.date or today - dt.timedelta(days=1)
    if day >= today:
        parser.error("only completed past days")
    rows = departures(
        extrema.download(daily.source_url(day, "main")),
        extrema.download(normals_url(day)),
        day,
        now,
    )
    for row in rows:
        print(
            row["local_date"],
            row["metric_id"],
            "observed",
            row["extra"]["observed_value"],
            "normal",
            row["extra"]["normal_value"],
            "departure",
            row["value_numeric"],
            row["data_type"],
        )


if __name__ == "__main__":
    main()
