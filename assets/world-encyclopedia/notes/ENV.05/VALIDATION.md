# ENV.05 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/EN.GHG.CH4.MT.CE.AR5?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/EN.GHG.CH4.MT.CE.AR5?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/EN.GHG.CH4.MT.CE.AR5

EDGAR (Emissions Database for Global Atmospheric Research) Community GHG Database, Joint Research Centre (JRC) - European Commission, uri: https://edgar.jrc.ec.europa.eu/dataset_ghg2024, publisher: JRC European Commission, date published: 2024;
International Energy Agency (IEA), uri: https://edgar.jrc.ec.europa.eu/dataset_ghg2024, publisher: JRC European Commission, date published: 2024

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('51.6049')), (2021, Decimal('51.9601')), (2022, Decimal('51.6423')), (2023, Decimal('51.3546')), (2024, Decimal('50.8685'))]

2024年と2020年の差は-0.7364 Mt CO₂e。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。換算済みの値が230万t CO₂eなら表示値は？2.3 Mt CO₂e。換算係数を再度掛ける必要はない。　独立した全文校閲、実機、保存値照合は未実施。
