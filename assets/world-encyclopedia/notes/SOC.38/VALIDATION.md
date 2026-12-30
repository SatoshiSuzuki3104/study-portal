# SOC.38 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SH.XPD.OOPC.CH.ZS?format=json
- JPN 2019〜2023年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SH.XPD.OOPC.CH.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SH.XPD.OOPC.CH.ZS

Global Health Expenditure Database, updated December 12th, 2025, World Health Organization (WHO), uri: http://apps.who.int/nha/database

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2019, Decimal('12.9017725')), (2020, Decimal('11.5586462')), (2021, Decimal('10.81970024')), (2022, Decimal('11.1480875')), (2023, Decimal('12.23568153'))]

2023年と2019年の差は-0.66609 ポイント。表示用に丸める前の値で計算した。2025、2024年は欠測。ゼロで補わず図から除外した。

演習は仮定。家計直接支払12、経常支出80なら？15%。保険料を直接支払に足さない。　独立した全文校閲、実機、保存値照合は未実施。
