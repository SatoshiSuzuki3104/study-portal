# WAT.06 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/ER.H2O.FWDM.ZS?format=json
- JPN 2018〜2022年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/ER.H2O.FWDM.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/ER.H2O.FWDM.ZS

AQUASTAT - FAO's Global Information System on Water and Agriculture, Food and Agriculture Organization of the United Nations (FAO), uri: https://data.apps.fao.org/aquastat/, publisher: Food and Agriculture Organization of the United Nations (FAO), date accessed: 20240529

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2018, Decimal('18.96333755')), (2019, Decimal('18.87755102')), (2020, Decimal('16.93851945')), (2021, Decimal('16.98113208')), (2022, Decimal('16.98113208'))]

2022年と2018年の差は-1.98221 ポイント。表示用に丸める前の値で計算した。2025、2024、2023年は欠測。ゼロで補わず図から除外した。

演習は仮定。取水100のうち生活用20、家庭の検針量18なら？取水を基準にするので20%。18%は異なる境界を使っている。　独立した全文校閲、実機、保存値照合は未実施。
