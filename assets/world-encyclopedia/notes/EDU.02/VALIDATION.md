# EDU.02 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SE.SEC.ENRR?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SE.SEC.ENRR?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SE.SEC.ENRR

Data API, UN Educational, Scientific and Cultural Organization (UNESCO), uri: https://databrowser.uis.unesco.org/resources, note: The data are obtained through the UIS API.  Detailed documentation is available at: https://api.uis.unesco.org/api/public/documentation/, publisher: UNESCO Institute for Statistics (UIS), type: Bulk file (csv), date accessed: 2026-11-19, date published: 2026-11

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('102.8448')), (2021, Decimal('102.15538')), (2022, Decimal('102.33797')), (2023, Decimal('102.34444')), (2024, Decimal('102.10914'))]

2024年と2020年の差は-0.73566 ポイント。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。在籍者990人、標準年齢人口1,000人。新入生180人という情報は式に必要か。不要。総就学率は99%。新入生だけでは在籍者全体を表せない。　独立した全文校閲、実機、保存値照合は未実施。
