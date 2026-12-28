# WAT.04 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SH.STA.SMSS.ZS?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SH.STA.SMSS.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SH.STA.SMSS.ZS

WHO/UNICEF Joint Monitoring Programme (JMP) for Water Supply, Sanitation and Hygiene, World Health Organization (WHO), uri: washdata.org, note: Aggregate data by groups are computed based on the groupings for the World Bank fiscal year in which the data was released by the WHO/UNICEF Joint Monitoring Programme (JMP) for Water Supply, Sanitation and Hygiene., publisher: WHO/UNICEF Joint Monitoring Programme (JMP) for Water Supply, Sanitation and Hygiene (washdata.org), date accessed: 2025-09-30, date published: 2025-08-25;
UN Children's Fund (UNICEF), uri: washdata.org, note: WHO/UNICEF Joint Monitoring Programme (JMP) for Water Supply, Sanitation and Hygiene

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('99.0211156142234')), (2021, Decimal('99.0730299325087')), (2022, Decimal('99.1234288364566')), (2023, Decimal('99.1723082683113')), (2024, Decimal('99.1857131221674'))]

2024年と2020年の差は0.1646 ポイント。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。現地で安全に処分する30人と搬出処理の50人が別集団。人口100人なら？合計80人で80%。処理先不明の人を上乗せしない。　独立した全文校閲、実機、保存値照合は未実施。
