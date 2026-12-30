# ENV.06 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/EN.GHG.N2O.MT.CE.AR5?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/EN.GHG.N2O.MT.CE.AR5?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/EN.GHG.N2O.MT.CE.AR5

EDGAR (Emissions Database for Global Atmospheric Research) Community GHG Database, Joint Research Centre (JRC) - European Commission, uri: https://edgar.jrc.ec.europa.eu/dataset_ghg2024, publisher: JRC European Commission, date published: 2024;
International Energy Agency (IEA), uri: https://edgar.jrc.ec.europa.eu/dataset_ghg2024, publisher: JRC European Commission, date published: 2024

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('17.0029')), (2021, Decimal('17.4164')), (2022, Decimal('17.2221')), (2023, Decimal('16.9349')), (2024, Decimal('16.5268'))]

2024年と2020年の差は-0.4761 Mt CO₂e。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。N₂Oに含まれる窒素が28 kgならN₂Oの質量は？約44 kg。CO₂換算にはさらに温暖化係数が必要。　独立した全文校閲、実機、保存値照合は未実施。
