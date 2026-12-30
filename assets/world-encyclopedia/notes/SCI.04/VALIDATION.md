# SCI.04 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/IP.PAT.NRES?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/IP.PAT.NRES?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/IP.PAT.NRES

WIPO Patent Report: Statistics on Worldwide Patent Activity, World Intellectual Property Organization (WIPO), note: The International Bureau of WIPO assumes no responsibility with respect to the transformation of these data.

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('61124')), (2021, Decimal('66748')), (2022, Decimal('70717')), (2023, Decimal('71197')), (2024, Decimal('69686'))]

2024年と2020年の差は8,562 件。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。海外企業の出願を国内代理人が提出したら誰を確認するか？代理人でなく出願人の居住区分を確かめる。　独立した全文校閲、実機、保存値照合は未実施。
