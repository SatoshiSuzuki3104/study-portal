"""NAOJ almanac reference points, separate from actual weather stations or grid cells."""

REFERENCE = "https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics2011_1.html"
# Prefecture number, stable ID, prefecture/city label, latitude D/M, longitude D/M.
# NAOJ Table 3, with Tokyo's separate Japanese geodetic origin (Table 2).
PREFECTURES = (
    (1, "hokkaido", "北海道・札幌", 43, 4, 141, 21),
    (2, "aomori", "青森県・青森", 40, 49, 140, 44),
    (3, "iwate", "岩手県・盛岡", 39, 42, 141, 9),
    (4, "miyagi", "宮城県・仙台", 38, 16, 140, 52),
    (5, "akita", "秋田県・秋田", 39, 43, 140, 7),
    (6, "yamagata", "山形県・山形", 38, 15, 140, 21),
    (7, "fukushima", "福島県・福島", 37, 45, 140, 28),
    (8, "ibaraki", "茨城県・水戸", 36, 22, 140, 29),
    (9, "tochigi", "栃木県・宇都宮", 36, 34, 139, 53),
    (10, "gunma", "群馬県・前橋", 36, 23, 139, 4),
    (11, "saitama", "埼玉県・さいたま", 35, 51, 139, 39),
    (12, "chiba", "千葉県・千葉", 35, 36, 140, 7),
    (13, "tokyo", "東京都・東京", 35, 39, 139, 44),
    (14, "kanagawa", "神奈川県・横浜", 35, 27, 139, 39),
    (15, "niigata", "新潟県・新潟", 37, 55, 139, 2),
    (16, "toyama", "富山県・富山", 36, 41, 137, 13),
    (17, "ishikawa", "石川県・金沢", 36, 34, 136, 39),
    (18, "fukui", "福井県・福井", 36, 4, 136, 13),
    (19, "yamanashi", "山梨県・甲府", 35, 40, 138, 34),
    (20, "nagano", "長野県・長野", 36, 39, 138, 11),
    (21, "gifu", "岐阜県・岐阜", 35, 25, 136, 46),
    (22, "shizuoka", "静岡県・静岡", 34, 58, 138, 23),
    (23, "aichi", "愛知県・名古屋", 35, 10, 136, 55),
    (24, "mie", "三重県・津", 34, 44, 136, 31),
    (25, "shiga", "滋賀県・大津", 35, 0, 135, 52),
    (26, "kyoto", "京都府・京都", 35, 1, 135, 45),
    (27, "osaka", "大阪府・大阪", 34, 41, 135, 29),
    (28, "hyogo", "兵庫県・神戸", 34, 41, 135, 11),
    (29, "nara", "奈良県・奈良", 34, 41, 135, 50),
    (30, "wakayama", "和歌山県・和歌山", 34, 14, 135, 10),
    (31, "tottori", "鳥取県・鳥取", 35, 30, 134, 14),
    (32, "shimane", "島根県・松江", 35, 28, 133, 3),
    (33, "okayama", "岡山県・岡山", 34, 40, 133, 56),
    (34, "hiroshima", "広島県・広島", 34, 23, 132, 27),
    (35, "yamaguchi", "山口県・山口", 34, 11, 131, 28),
    (36, "tokushima", "徳島県・徳島", 34, 4, 134, 33),
    (37, "kagawa", "香川県・高松", 34, 21, 134, 3),
    (38, "ehime", "愛媛県・松山", 33, 50, 132, 46),
    (39, "kochi", "高知県・高知", 33, 33, 133, 32),
    (40, "fukuoka", "福岡県・福岡", 33, 35, 130, 24),
    (41, "saga", "佐賀県・佐賀", 33, 15, 130, 18),
    (42, "nagasaki", "長崎県・長崎", 32, 45, 129, 52),
    (43, "kumamoto", "熊本県・熊本", 32, 48, 130, 43),
    (44, "oita", "大分県・大分", 33, 14, 131, 37),
    (45, "miyazaki", "宮崎県・宮崎", 31, 54, 131, 25),
    (46, "kagoshima", "鹿児島県・鹿児島", 31, 36, 130, 33),
    (47, "okinawa", "沖縄県・那覇", 26, 13, 127, 40),
)
KINKI_IDS = ("osaka", "kyoto", "hyogo", "nara", "shiga", "wakayama")
POINTS = {row[1]: row[2:] for row in PREFECTURES}
EXTRA_POINTS = {
    "nemuro": ("北海道・根室", 43, 20, 145, 35),
    "ogasawara": ("東京都・小笠原", 27, 5, 142, 11),
}


def reference_location(region):
    name, lat_deg, lat_min, lon_deg, lon_min = (POINTS | EXTRA_POINTS)[region]
    lat = lat_deg + lat_min / 60
    lon = lon_deg + lon_min / 60
    if region == "tokyo":
        lat += 29.1572 / 3600
        lon += 28.8869 / 3600
    return {
        "id": "naoj-astro:" + region,
        "name": name + "・国立天文台基準座標（標高0m）",
        "kind": "calculation_point",
        "latitude": lat,
        "longitude": lon,
        "altitude": 0,
        "timezone": "Asia/Tokyo",
        "coordinate_source_url": REFERENCE,
    }
