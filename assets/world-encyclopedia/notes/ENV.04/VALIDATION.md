# ENV.04 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/EN.GHG.CO2.PC.CE.AR5?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/EN.GHG.CO2.PC.CE.AR5?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5

EDGAR (Emissions Database for Global Atmospheric Research) Community GHG Database, Joint Research Centre (JRC) - European Commission, uri: https://edgar.jrc.ec.europa.eu/dataset_ghg2024, publisher: JRC European Commission, date published: 2024;
International Energy Agency (IEA), uri: https://edgar.jrc.ec.europa.eu/dataset_ghg2024, publisher: JRC European Commission, date published: 2024

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('8.39710520271501')), (2021, Decimal('8.5947828493867')), (2022, Decimal('8.3956307081074')), (2023, Decimal('8.05063579850566')), (2024, Decimal('7.84242057238933'))]

2024年と2020年の差は-0.55468 t CO₂e/人。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。対象排出が800 tで人口100人、別に森林吸収50 tなら？この系列では8 t CO₂e/人。森林吸収を差し引かない。　独立した全文校閲、実機、保存値照合は未実施。
