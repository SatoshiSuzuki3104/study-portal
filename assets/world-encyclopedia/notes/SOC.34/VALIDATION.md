# SOC.34 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SH.DYN.NMRT?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SH.DYN.NMRT?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SH.DYN.NMRT

UN Inter-agency Group for Child Mortality Estimation, UN Children's Fund (UNICEF), uri: www.childmortality.org;
World Health Organization (WHO), uri: www.childmortality.org, note: UN Inter-agency Group for Child Mortality Estimation;
World Bank (WB), uri: www.childmortality.org, note: UN Inter-agency Group for Child Mortality Estimation;
United Nations (UN), uri: www.childmortality.org, note: UN Inter-agency Group for Child Mortality Estimation, publisher: UN Population Division

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('0.8')), (2021, Decimal('0.8')), (2022, Decimal('0.8')), (2023, Decimal('0.8')), (2024, Decimal('0.9'))]

2024年と2020年の差は0.1 人/千出生。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。生後30日の死亡は含むか？28日未満の範囲外になる。　独立した全文校閲、実機、保存値照合は未実施。
