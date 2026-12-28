# SOC.24 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SH.MED.BEDS.ZS?format=json
- JPN 2018〜2022年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SH.MED.BEDS.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SH.MED.BEDS.ZS

WHO data, supplemented by country data, World Health Organization (WHO)

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2018, Decimal('12.93')), (2019, Decimal('12.79')), (2020, Decimal('12.62')), (2021, Decimal('12.6')), (2022, Decimal('12.59'))]

2022年と2018年の差は-0.34 床/千人。表示用に丸める前の値で計算した。2025、2024、2023年は欠測。ゼロで補わず図から除外した。

演習は仮定。病床300、入院200、住民3万なら？病床は千人当たり10床。空床は100床。　独立した全文校閲、実機、保存値照合は未実施。
