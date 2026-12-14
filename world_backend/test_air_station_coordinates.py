import csv
import io
import unittest

from air_station_coordinates import match_catalog, parse_station_file


def fixture():
    row = [""] * 36
    row[0], row[1], row[3], row[5] = "2024", "27101001", "107", "国設大阪"
    row[9:15] = ["34", "40", "30.5", "135", "30", "12.25"]
    row[16], row[20], row[22], row[26] = "27", "大阪市中央区", "大手前", "1"
    stream = io.StringIO()
    csv.writer(stream).writerow(row)
    return stream.getvalue().encode("cp932")


def official_header_fixture():
    # Observed NIES 2024 layout. Unused columns are omitted or blank.
    header = (
        "年度,国環研局番,国環研局番_以前,自治体局番_1,自治体局番_2,測定局名,８文字名,"
        "自治体名,測定局名_ローマ字 ,緯度_度,緯度_分,緯度_秒,経度_度,経度_分,経度_秒,"
        "標高(m),都道府県コード,都道府県名,,,市区町村名,,住所,,,,測定局区分,,,継続状況,,,,"
        "廃止_年,廃止_月,廃止_日\r\n"
    )
    return header.encode("cp932")


class StationTest(unittest.TestCase):
    def test_only_one_matching_header_can_precede_station_records(self):
        header = official_header_fixture()
        raw = fixture()
        self.assertEqual(
            parse_station_file(b"\r\n" + header + raw, 2024), parse_station_file(raw, 2024)
        )
        for invalid in (
            header + header + raw,
            raw + header,
            header.replace("緯度_度".encode("cp932"), "経度_度".encode("cp932")) + raw,
            header,
        ):
            with self.assertRaises(ValueError):
                parse_station_file(invalid, 2024)

    def test_decimal_seconds_and_candidate_only(self):
        rows = parse_station_file(fixture(), 2024)
        self.assertAlmostEqual(rows["27101001"]["latitude"], 34 + 40 / 60 + 30.5 / 3600)
        result = match_catalog(
            {
                "stations": [
                    {"code": "107", "name": "国設大阪", "type": "一般", "address": "大手前"}
                ]
            },
            rows,
        )[0]
        self.assertEqual(result["status"], "candidate")
        self.assertFalse(result["approved_for_evaluation"])

    def test_reject_wrong_year_and_duplicates(self):
        with self.assertRaises(ValueError):
            parse_station_file(fixture(), 2025)
        with self.assertRaises(ValueError):
            parse_station_file(fixture() * 2, 2024)

    def test_wrong_type_cannot_match(self):
        result = match_catalog(
            {
                "stations": [
                    {"code": "107", "name": "国設大阪", "type": "自排", "address": "大手前"}
                ]
            },
            parse_station_file(fixture(), 2024),
        )[0]
        self.assertEqual(result["status"], "unmatched")


if __name__ == "__main__":
    unittest.main()
