# EDU.04 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SE.XPD.TOTL.GD.ZS?format=json
- JPN 2019〜2023年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SE.XPD.TOTL.GD.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS

Data API, UN Educational, Scientific and Cultural Organization (UNESCO), uri: https://databrowser.uis.unesco.org/resources, note: The data are obtained through the UIS API.  Detailed documentation is available at: https://api.uis.unesco.org/api/public/documentation/, publisher: UNESCO Institute for Statistics (UIS), date accessed: 2026-11-19, date published: 2026-11

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2019, Decimal('3.0859100818634')), (2020, Decimal('3.22576999664307')), (2021, Decimal('3.24975991249085')), (2022, Decimal('3.15127992630005')), (2023, Decimal('3.02419996261597'))]

2023年と2019年の差は-0.06171 ポイント。表示用に丸める前の値で計算した。2025、2024年は欠測。ゼロで補わず図から除外した。

演習は仮定。経常20、資本6、移転4、GDP1,000なら？合計30で3%。資本を除くと0.6ポイント小さくなる。　独立した全文校閲、実機、保存値照合は未実施。
