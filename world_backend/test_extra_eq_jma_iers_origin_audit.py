"""Independent origin verification regression fixtures."""

import datetime as dt
import hashlib
import unittest

from eq_jma_iers_origin_audit import (
    IDS,
    OriginUnavailableError,
    check_report_identity,
    level_value,
    lod_value,
    longperiod_value,
    matches,
    quake_values,
    volcano_value,
)

DAY = dt.date(2026, 12, 7)


def event(action="発表", issue="05", magnitude="5.2"):
    return (
        '<Report xmlns="urn:fixture"><Control><Status>通常</Status></Control>'
        f"<Head><EventID>a</EventID><InfoType>{action}</InfoType>"
        f"<ReportDateTime>2026-12-07T{issue}:00:00+09:00</ReportDateTime></Head>"
        "<Body><Earthquake><OriginTime>2026-12-07T04:00:00+09:00</OriginTime>"
        f"<Magnitude>{magnitude}</Magnitude></Earthquake>"
        "<Intensity><Observation><MaxInt>5-</MaxInt><Pref><Name>大阪府</Name>"
        "<MaxInt>1</MaxInt></Pref></Observation></Intensity></Body></Report>"
    ).encode()


class TestEqJmaIersOrigin(unittest.TestCase):
    def test_quake_correction_and_cancel(self):
        self.assertEqual(len(IDS), 10)
        values = quake_values([event(), event("訂正", "06", "4.8")], DAY, ["a"])
        self.assertEqual(values, {"EQ.03": 1, "EQ.04": 1, "EQ.06": 4.8, "EQ.07": "5-"})
        with self.assertRaises(OriginUnavailableError):
            quake_values([event(), event("取消", "07")], DAY, ["a"])

    def test_long_period(self):
        page = (
            "<table><tr><th>発生日時</th><th>長周期地震動階級</th></tr>"
            "<tr><td>2026年12月7日04時00分</td><td>階級2</td></tr>"
            "<tr><td>2026年12月7日05時00分</td><td>階級1</td></tr></table>"
        )
        self.assertEqual(longperiod_value(page.encode(), DAY), 2)

    def test_volcano_zero_and_publication(self):
        page = (
            "<h2>桜島の日別地震回数表</h2><p>2026年12月08日13時作成</p>"
            "<table><tr><th>月／日</th><th>12/7</th><th>12/8</th></tr>"
            "<tr><td>地震回数</td><td>0</td><td>9</td></tr></table>"
        )
        self.assertEqual(volcano_value(page.encode(), DAY), 0)
        with self.assertRaises(OriginUnavailableError):
            volcano_value(page.encode(), DAY + dt.timedelta(days=1))

    def test_level_section(self):
        page = (
            "火山活動の状況（桜島）桜島の活動状況 噴火警戒レベル3 "
            "最近1週間以内に発表した情報 噴火警戒レベル2"
        )
        self.assertEqual(level_value(page.encode()), 3)

    def test_report_identity(self):
        url = "https://www.data.jma.go.jp/developer/xml/data/a_VFVO52.xml"
        raw = (
            "<Report><Control><Title>噴火に関する火山観測報</Title></Control>"
            "<Head><EventID>abc</EventID><InfoType>発表</InfoType>"
            "<ReportDateTime>2026-12-07T04:00:00+09:00</ReportDateTime></Head></Report>"
        ).encode()
        report = {
            "source_url": url,
            "issued_at": "2026-12-06T19:00:00Z",
            "event_id": "abc",
            "action": "発表",
            "title": "噴火に関する火山観測報",
            "raw_hash": hashlib.sha256(raw).hexdigest(),
        }
        payload = {"issued_at": report["issued_at"], "extra": {"reports": [report]}}
        check_report_identity(raw, url, payload)
        with self.assertRaises(OriginUnavailableError):
            check_report_identity(raw + b"\n", url, payload)
        with self.assertRaises(OriginUnavailableError):
            check_report_identity(raw.replace(b"abc", b"def"), url, payload)
        payload["issued_at"] = "2026-12-06T20:00:00Z"
        with self.assertRaises(OriginUnavailableError):
            check_report_identity(raw, url, payload)

    def test_lod_observed_not_prediction(self):
        line = list(" " * 100)
        line[:6] = list("261207")
        line[7:15] = list(f"{(DAY - dt.date(1858, 11, 17)).days:8.2f}")
        line[57] = "I"
        line[79:86] = list(" 0.2500")
        self.assertEqual(lod_value("".join(line).encode(), DAY), 0.25)
        line[57] = "P"
        with self.assertRaises(OriginUnavailableError):
            lod_value("".join(line).encode(), DAY)
        self.assertFalse(matches(0, {"value_numeric": None}))


if __name__ == "__main__":
    unittest.main()
