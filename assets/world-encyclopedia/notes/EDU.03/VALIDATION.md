# EDU.03 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SE.TER.ENRR?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SE.TER.ENRR?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SE.TER.ENRR

Data API, UN Educational, Scientific and Cultural Organization (UNESCO), uri: https://databrowser.uis.unesco.org/resources, note: The data are obtained through the UIS API.  Detailed documentation is available at: https://api.uis.unesco.org/api/public/documentation/, publisher: UNESCO Institute for Statistics (UIS), type: Bulk file (csv), date accessed: 2026-11-19, date published: 2026-11

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('62.1358413696289')), (2021, Decimal('63.1702690124512')), (2022, Decimal('64.6288299560547')), (2023, Decimal('64.8912200927734')), (2024, Decimal('65.2245864868164'))]

2024年と2020年の差は3.08875 ポイント。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。対象人口2,000人のまま成人学生が100人増えたら？ほかが一定なら5ポイント上昇する。　独立した全文校閲、実機、保存値照合は未実施。
