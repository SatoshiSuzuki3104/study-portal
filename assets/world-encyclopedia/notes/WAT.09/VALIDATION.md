# WAT.09 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/ER.GDP.FWTL.M3.KD?format=json
- JPN 2018〜2022年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/ER.GDP.FWTL.M3.KD?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD

AQUASTAT - FAO's Global Information System on Water and Agriculture, Food and Agriculture Organization of the United Nations (FAO), publisher: Food and Agriculture Organization of the United Nations (FAO);
World Bank GDP estimates, World Bank (WB), publisher: World Bank (WB);
OECD GDP estimates, Organisation for Economic Co-operation and Development (OECD), publisher: Organisation for Economic Co-operation and Development (OECD)

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2018, Decimal('59.156104604286')), (2019, Decimal('59.5001599307967')), (2020, Decimal('56.0226547404389')), (2021, Decimal('58.0194115758932')), (2022, Decimal('58.7920256234513'))]

2022年と2018年の差は-0.36408 2015 USD/m³。表示用に丸める前の値で計算した。2025、2024、2023年は欠測。ゼロで補わず図から除外した。

演習は仮定。実質GDPが2兆ドル、取水量が400億立方メートルなら？2兆÷400億＝50ドル毎立方メートル。水の販売単価にはならない。　独立した全文校閲、実機、保存値照合は未実施。
