# EDU.01 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SE.PRM.ENRR?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SE.PRM.ENRR?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SE.PRM.ENRR

Data API, UN Educational, Scientific and Cultural Organization (UNESCO), uri: https://databrowser.uis.unesco.org/resources, note: The data are obtained through the UIS API.  Detailed documentation is available at: https://api.uis.unesco.org/api/public/documentation/, publisher: UNESCO Institute for Statistics (UIS), type: Bulk file (csv), date accessed: 2026-11-19, date published: 2026-11

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('102.73683')), (2021, Decimal('102.21832')), (2022, Decimal('102.15871')), (2023, Decimal('102.49642')), (2024, Decimal('102.85917'))]

2024年と2020年の差は0.12234 ポイント。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。対象人口500人、同年齢の在籍495人、年齢外15人なら？総就学率102%。対象年齢の5人がこの段階に在籍していない事実と両立する。　独立した全文校閲、実機、保存値照合は未実施。
