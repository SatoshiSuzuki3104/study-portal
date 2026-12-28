# WAT.07 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/ER.H2O.FWIN.ZS?format=json
- JPN 2018〜2022年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/ER.H2O.FWIN.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/ER.H2O.FWIN.ZS

AQUASTAT - FAO's Global Information System on Water and Agriculture, Food and Agriculture Organization of the United Nations (FAO), uri: https://data.apps.fao.org/aquastat/, publisher: Food and Agriculture Organization of the United Nations (FAO), date accessed: 20240529

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2018, Decimal('13.40075853')), (2019, Decimal('13.1377551')), (2020, Decimal('16.31116688')), (2021, Decimal('16.35220126')), (2022, Decimal('16.35220126'))]

2022年と2018年の差は2.95144 ポイント。表示用に丸める前の値で計算した。2025、2024、2023年は欠測。ゼロで補わず図から除外した。

演習は仮定。工業の新規取水10、内部循環90、全取水50の場合は？10÷50で20%。循環分は外から入る水量に含めない。　独立した全文校閲、実機、保存値照合は未実施。
