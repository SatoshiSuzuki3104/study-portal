# ENV.01 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/EN.ATM.PM25.MC.M3?format=json
- JPN 2019〜2023年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/EN.ATM.PM25.MC.M3?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3

Global Burden of Disease Study 2023 (GBD 2023) Air Pollution Exposure Estimates and Risk Curves 1990-2023, GBD Collaborator Network, uri: https://ghdx.healthdata.org/record/ihme-data/gbd-2023-air-pollution-exposure-estimates-1990-2023, note: Need to create account to retrieve data., publisher: Institute for Health Metrics and Evaluation (IHME), date accessed: 2026-04-03, date published: 2026-01-23

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2019, Decimal('11.9970236725114')), (2020, Decimal('11.2359883823418')), (2021, Decimal('11.541008097897')), (2022, Decimal('12.4368126972419')), (2023, Decimal('11.4519383176575'))]

2023年と2019年の差は-0.54509 μg/m³。表示用に丸める前の値で計算した。2025、2024年は欠測。ゼロで補わず図から除外した。

演習は仮定。人口比が9対1で濃度が順に12と4なら？0.9×12＋0.1×4＝11.2 μg/m³。単純平均8より高い。　独立した全文校閲、実機、保存値照合は未実施。
